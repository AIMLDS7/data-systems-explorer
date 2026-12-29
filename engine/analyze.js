// engine/analyze.js
// Orchestrates parse -> infer -> profile -> quality -> recommend -> insights.
// This is the single entry point the UI (and tests) call.

import { parse } from "./parser.js";
import { profileDataset } from "./profile.js";
import { scoreQuality } from "./quality.js";
import { recommendForColumn, recommendCrossColumn, enrichCorrelations } from "./recommend.js";
import { generateInsights } from "./insights.js";

export function analyze(input) {
  const text = input.text != null ? input.text : "";
  const format = input.format || "auto";
  const name = input.name || "dataset";

  if (!text.trim()) {
    return { ok: false, error: "No data provided.", columns: [], reports: [], quality: null, insights: [], recommendations: [] };
  }

  const parsed = parse(text, format, input.options || {});
  if (!parsed.fields.length || !parsed.records.length) {
    return {
      ok: false,
      error: (parsed.errors && parsed.errors[0] && parsed.errors[0].message) || "Could not parse any rows.",
      columns: [],
      reports: [],
      quality: null,
      insights: [],
      recommendations: [],
    };
  }

  const profiles = profileDataset(parsed.fields, parsed.records);
  const quality = scoreQuality(profiles, parsed.records);

  const columnRecs = profiles.map((p) => ({ column: p.name, recommendations: recommendForColumn(p) }));
  const cross = enrichCorrelations(recommendCrossColumn(profiles), profiles, parsed.records);

  const insights = generateInsights(profiles, quality, [...columnRecs, ...cross]);

  return {
    ok: true,
    name,
    format: format === "auto" ? (text.trim().startsWith("{") || text.trim().startsWith("[")) ? "json" : "csv" : format,
    rowCount: parsed.records.length,
    columnCount: parsed.fields.length,
    fields: parsed.fields,
    records: parsed.records,
    profiles,
    quality,
    columns: columnRecs,
    recommendations: cross,
    insights,
    errors: parsed.errors,
  };
}
