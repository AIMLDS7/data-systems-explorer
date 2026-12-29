// tests/engine.test.mjs
// Pure-Node test suite for the data engine. No dependencies, no DOM.
// Run with: node tests/engine.test.mjs

import assert from "node:assert/strict";
import { parse, parseCSV, parseJSON } from "../engine/parser.js";
import { parseNumber, parseDateTime, parseBoolean, inferColumn, TYPES, coerce } from "../engine/types.js";
import { profileDataset } from "../engine/profile.js";
import { scoreQuality, detectDuplicateRows } from "../engine/quality.js";
import { histogram, recommendForColumn, recommendCrossColumn } from "../engine/recommend.js";
import { analyze } from "../engine/analyze.js";
import { SAMPLE_CSV, SAMPLE_JSON } from "../engine/sample.js";

let passed = 0;
function check(label, fn) {
  fn();
  passed += 1;
  console.log("PASS " + label);
}

// ---- parsing ----
check("parseCSV reads fields and rows", () => {
  const r = parseCSV(SAMPLE_CSV);
  assert.equal(r.fields.length, 8);
  assert.equal(r.records.length, 19);
  assert.ok(r.fields.includes("timestamp"));
  assert.equal(r.records[0].asset, "turbine-01");
});

check("parseCSV quotes and embedded delimiters", () => {
  const r = parseCSV('a,b,c\n"x, y","line1\nline2",3');
  assert.equal(r.records.length, 1);
  assert.equal(r.records[0].a, "x, y");
  assert.equal(r.records[0].b, "line1\nline2");
  assert.equal(r.records[0].c, "3");
});

check("parseJSON flattens nested objects", () => {
  const r = parseJSON(SAMPLE_JSON);
  assert.equal(r.records.length, 4);
  assert.ok(r.fields.includes("sensor.kind"));
  assert.equal(r.records[0]["sensor.kind"], "wind");
  assert.equal(r.records[0].reading, 1240.5);
});

check("parse() auto-detects JSON vs CSV", () => {
  assert.equal(parse(SAMPLE_CSV).records.length, 19);
  assert.equal(parse(SAMPLE_JSON).records.length, 4);
});

// ---- type coercion ----
check("parseNumber handles separators, percent, invalid", () => {
  assert.equal(parseNumber("1,234.5"), 1234.5);
  assert.equal(parseNumber("1.234,5"), 1234.5);
  assert.equal(parseNumber("50%"), 50);
  assert.equal(parseNumber("   -3.2e1 "), -32);
  assert.equal(parseNumber("abc"), null);
  assert.equal(parseNumber(""), null);
});

check("parseDateTime handles ISO and slash dates", () => {
  assert.ok(parseDateTime("2024-01-01T00:00:00Z"));
  assert.ok(parseDateTime("2024-01-01"));
  assert.ok(parseDateTime("01/02/2024"));
  assert.equal(parseDateTime("not-a-date"), null);
});

check("parseBoolean maps common truthy/falsy words", () => {
  assert.equal(parseBoolean("Yes"), true);
  assert.equal(parseBoolean("FALSE"), false);
  assert.equal(parseBoolean("maybe"), null);
});

check("inferColumn detects numeric with one bad value", () => {
  const col = inferColumn(["1", "2", "3", "bad", ""], "x");
  assert.equal(col.type, TYPES.NUMBER);
  assert.ok(col.validFraction < 1 && col.validFraction > 0.7);
  assert.equal(col.parsed[3], null);
});

check("inferColumn detects datetime", () => {
  const col = inferColumn(["2024-01-01T00:00:00Z", "2024-01-01T01:00:00Z"], "ts");
  assert.equal(col.type, TYPES.DATETIME);
});

check("inferColumn detects low-cardinality category", () => {
  const col = inferColumn(["ok", "ok", "warning", "ok", "fault"], "status");
  assert.equal(col.type, TYPES.CATEGORY);
});

check("inferColumn detects high-cardinality text", () => {
  const col = inferColumn(["the quick brown fox", "a entirely different sentence here", "yet another long piece of text to parse"], "notes");
  assert.equal(col.type, TYPES.TEXT);
});

check("coerce validates against inferred type", () => {
  assert.equal(coerce(TYPES.INTEGER, "42"), 42);
  assert.equal(coerce(TYPES.INTEGER, "3.5"), null);
  assert.equal(coerce(TYPES.NUMBER, "3.5"), 3.5);
  assert.equal(coerce(TYPES.BOOLEAN, "yes"), true);
});

// ---- profiling ----
check("profileDataset computes numeric stats", () => {
  const fields = ["v"];
  const records = [{ v: "1" }, { v: "2" }, { v: "3" }, { v: "4" }, { v: "100" }];
  const profiles = profileDataset(fields, records);
  const p = profiles[0];
  assert.equal(p.type, TYPES.INTEGER);
  assert.equal(p.stats.min, 1);
  assert.equal(p.stats.max, 100);
  assert.ok(p.stats.outlierCount >= 1);
  assert.ok(Math.abs(p.stats.median - 3) < 1e-9);
});

check("profileDataset reports missingness", () => {
  const profiles = profileDataset(["v"], [{ v: "1" }, { v: "" }, { v: "3" }]);
  assert.equal(profiles[0].missing, 1);
  assert.ok(Math.abs(profiles[0].missingPct - 33.333) < 0.01);
});

// ---- quality ----
check("detectDuplicateRows finds exact duplicates", () => {
  const recs = [{ a: "1" }, { a: "1" }, { a: "2" }];
  assert.equal(detectDuplicateRows(recs), 1);
});

check("scoreQuality returns a 0-100 grade", () => {
  const profiles = profileDataset(["v"], [{ v: "1" }, { v: "2" }, { v: "3" }]);
  const q = scoreQuality(profiles, [{ v: "1" }, { v: "2" }, { v: "3" }]);
  assert.ok(q.score >= 0 && q.score <= 100);
  assert.ok("ABCD".includes(q.grade));
});

// ---- recommendation ----
check("histogram bins all values", () => {
  const bins = histogram([1, 2, 3, 4, 5, 1, 2, 3]);
  const total = bins.reduce((s, b) => s + b.count, 0);
  assert.equal(total, 8);
});

check("recommendForColumn picks histogram+boxplot for numerics", () => {
  const p = profileDataset(["v"], [{ v: "1" }, { v: "2" }, { v: "3" }])[0];
  const recs = recommendForColumn(p).map((r) => r.chart);
  assert.ok(recs.includes("histogram"));
  assert.ok(recs.includes("boxplot"));
});

check("recommendForColumn picks barchart for categories", () => {
  const p = profileDataset(["v"], [{ v: "a" }, { v: "b" }, { v: "a" }])[0];
  const recs = recommendForColumn(p).map((r) => r.chart);
  assert.ok(recs.includes("barchart"));
});

check("recommendCrossColumn builds timeseries + scatter", () => {
  const profiles = profileDataset(
    ["ts", "x", "y"],
    [
      { ts: "2024-01-01T00:00:00Z", x: "1", y: "2" },
      { ts: "2024-01-01T01:00:00Z", x: "2", y: "4" },
    ]
  );
  const recs = recommendCrossColumn(profiles);
  assert.ok(recs.some((r) => r.chart === "timeseries"));
  const scatter = recs.find((r) => r.chart === "scatter");
  assert.ok(scatter);
});

// ---- end-to-end analyze ----
check("analyze(SAMPLE_CSV) produces a full report", () => {
  const out = analyze({ text: SAMPLE_CSV, name: "sample" });
  assert.equal(out.ok, true);
  assert.equal(out.rowCount, 19);
  assert.ok(out.quality.score >= 0 && out.quality.score <= 100);
  assert.ok(out.insights.length > 0);
  assert.ok(out.recommendations.some((r) => r.chart === "timeseries"));
  assert.ok(out.quality.duplicateRows >= 1);
  const power = out.profiles.find((p) => p.name === "power_kw");
  assert.equal(power.type, TYPES.NUMBER);
  assert.ok(power.validFraction < 1, "power_kw should flag the 'bad' value");
});

check("analyze(JSON) works end to end", () => {
  const out = analyze({ text: SAMPLE_JSON, format: "json" });
  assert.equal(out.ok, true);
  assert.equal(out.rowCount, 4);
  assert.ok(out.fields.includes("sensor.kind"));
});

check("analyze rejects empty input", () => {
  const out = analyze({ text: "" });
  assert.equal(out.ok, false);
  assert.ok(out.error);
});

console.log(`\n${passed} engine checks passed.`);
