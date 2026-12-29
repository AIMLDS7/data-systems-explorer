// lab.js
// Data Lab UI: file input (drag/drop + browse + samples), off-thread
// analysis via worker.js (with main-thread fallback), and rendering of
// the quality score, insights, recommended charts, column profiles,
// and exportable reports. ES module; loaded with <script type="module">.

import { analyze } from "./engine/analyze.js";
import { SAMPLE_CSV, SAMPLE_JSON } from "./engine/sample.js";
import { renderChart } from "./charts.js";

const MAX_FILE_BYTES = 50 * 1024 * 1024; // 50 MB guardrail

// ---------------------------------------------------------------------------
// Worker plumbing (with graceful fallback to the main thread).
// ---------------------------------------------------------------------------
let worker = null;
let workerSeq = 0;
const pending = new Map();

function getWorker() {
  if (worker) return worker;
  try {
    if (typeof Worker === "undefined") return null;
    worker = new Worker("worker.js", { type: "module" });
    worker.onmessage = (event) => {
      const { id, ok, result, error } = event.data || {};
      const resolve = pending.get(id);
      if (!resolve) return;
      pending.delete(id);
      resolve(ok ? result : { ok: false, error: error || "Worker failed." });
    };
    worker.onerror = () => {
      worker = null;
      for (const resolve of pending.values()) resolve({ ok: false, error: "Worker error." });
      pending.clear();
    };
  } catch {
    worker = null;
  }
  return worker;
}

function runAnalysis(text, format, name) {
  const w = getWorker();
  if (!w) {
    try {
      return Promise.resolve(analyze({ text, format, name }));
    } catch (err) {
      return Promise.resolve({ ok: false, error: err.message || String(err) });
    }
  }
  const id = ++workerSeq;
  return new Promise((resolve) => {
    pending.set(id, resolve);
    w.postMessage({ id, text, format, name });
  });
}

// ---------------------------------------------------------------------------
// DOM helpers (guarded, mirroring app.js).
// ---------------------------------------------------------------------------
function byId(id) {
  return document.getElementById(id);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function fmt(n) {
  if (n == null || Number.isNaN(n)) return "?";
  if (Number.isInteger(n)) return n.toLocaleString();
  return Number(n.toFixed(2)).toLocaleString();
}

// ---------------------------------------------------------------------------
// Rendering.
// ---------------------------------------------------------------------------
function renderScoreboard(container, result) {
  const q = result.quality;
  const board = el("div", "scoreboard");
  const score = el("div", "score-main");
  score.appendChild(el("small", null, "DATA QUALITY SCORE"));
  const big = el("b", "score-num", String(q.score));
  big.appendChild(el("span", null, "/100"));
  score.appendChild(big);
  score.appendChild(el("span", "score-grade", `Grade ${q.grade}`));
  board.appendChild(score);

  const meta = el("div", "score-meta");
  meta.appendChild(el("span", null, `${result.rowCount.toLocaleString()} rows`));
  meta.appendChild(el("span", null, `${result.columnCount} columns`));
  meta.appendChild(el("span", null, `${q.duplicateRows} duplicate rows`));
  board.appendChild(meta);

  const comps = el("div", "score-components");
  const labels = {
    completeness: "Completeness",
    validity: "Validity",
    uniqueness: "Uniqueness",
    consistency: "Consistency",
    coverage: "Coverage",
  };
  for (const [key, label] of Object.entries(labels)) {
    if (q.components[key] == null) continue;
    const row = el("div", "component");
    row.appendChild(el("span", "component-label", label));
    const bar = el("span", "component-bar");
    const fill = el("span", "component-fill");
    fill.style.width = `${q.components[key]}%`;
    bar.appendChild(fill);
    row.appendChild(bar);
    row.appendChild(el("span", "component-value", String(q.components[key])));
    comps.appendChild(row);
  }
  board.appendChild(comps);
  container.appendChild(board);
}

function renderInsights(container, insights) {
  const wrap = el("div", "insights");
  wrap.appendChild(el("h3", null, "What the engine found"));
  const list = el("ul", "insight-list");
  for (const insight of insights) {
    const li = el("li", `insight insight-${insight.severity}`);
    li.appendChild(el("span", "insight-dot"));
    li.appendChild(el("span", null, insight.text));
    list.appendChild(li);
  }
  wrap.appendChild(list);
  container.appendChild(wrap);
}

function chartCard(rec, analysis) {
  const card = el("figure", "chart-card");
  const box = el("div", "chart-box");
  renderChart(box, rec, analysis);
  card.appendChild(box);
  const cap = el("figcaption", "chart-cap");
  cap.appendChild(el("b", null, rec.title));
  cap.appendChild(el("span", null, rec.reason));
  card.appendChild(cap);
  return card;
}

function renderCharts(container, result) {
  const wrap = el("div", "charts");
  wrap.appendChild(el("h3", null, "Recommended visualizations"));

  const cross = el("div", "chart-grid");
  for (const rec of result.recommendations || []) {
    cross.appendChild(chartCard(rec, result));
  }
  wrap.appendChild(cross);

  for (const col of result.columns || []) {
    if (!col.recommendations || col.recommendations.length === 0) continue;
    wrap.appendChild(el("h4", "chart-group", col.column));
    const grid = el("div", "chart-grid");
    for (const rec of col.recommendations) {
      grid.appendChild(chartCard(rec, result));
    }
    wrap.appendChild(grid);
  }
  container.appendChild(wrap);
}

function profileDetail(p) {
  const s = p.stats;
  if (!s) return "—";
  if (p.type === "integer" || p.type === "number") return `${fmt(s.min)} – ${fmt(s.max)} · median ${fmt(s.median)}`;
  if (p.type === "date" || p.type === "datetime") return `${String(s.min).slice(0, 10)} → ${String(s.max).slice(0, 10)}`;
  if (p.type === "boolean") return `${s.trueCount} true / ${s.falseCount} false`;
  if (s.topValues && s.topValues.length) {
    const top = s.topValues[0];
    return `top: "${String(top.value).slice(0, 20)}" ×${top.count}`;
  }
  return "—";
}

function renderProfiles(container, result) {
  const wrap = el("div", "profiles");
  wrap.appendChild(el("h3", null, "Column profiles"));
  const table = el("table", "profile-table");
  const thead = el("thead");
  const headRow = el("tr");
  for (const h of ["Column", "Inferred type", "Distinct", "Missing", "Detail"]) {
    headRow.appendChild(el("th", null, h));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);
  const tbody = el("tbody");
  for (const p of result.profiles) {
    const tr = el("tr");
    tr.appendChild(el("td", "col-name", p.name));
    const typeCell = el("td");
    typeCell.appendChild(el("span", `type-badge type-${p.type}`, p.typeLabel || p.type));
    tr.appendChild(typeCell);
    tr.appendChild(el("td", null, String(p.distinct)));
    tr.appendChild(el("td", null, `${p.missing} (${p.missingPct.toFixed(1)}%)`));
    tr.appendChild(el("td", "col-detail", profileDetail(p)));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  wrap.appendChild(table);
  container.appendChild(wrap);
}

function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function renderExport(container, result) {
  const wrap = el("div", "export-row");
  const jsonBtn = el("button", "export-btn", "Download profile (JSON)");
  jsonBtn.type = "button";
  jsonBtn.addEventListener("click", () => {
    const report = {
      name: result.name,
      rowCount: result.rowCount,
      columnCount: result.columnCount,
      quality: result.quality,
      insights: result.insights,
      profiles: result.profiles.map(({ parsed, ...rest }) => rest),
    };
    download(`${result.name || "dataset"}-profile.json`, JSON.stringify(report, null, 2), "application/json");
  });
  const csvBtn = el("button", "export-btn", "Download profiles (CSV)");
  csvBtn.type = "button";
  csvBtn.addEventListener("click", () => {
    const header = "column,type,distinct,missing,missing_pct,valid_fraction,detail";
    const lines = result.profiles.map((p) =>
      [p.name, p.type, p.distinct, p.missing, p.missingPct.toFixed(1), p.validFraction.toFixed(3), `"${profileDetail(p).replace(/"/g, '""')}"`].join(",")
    );
    download(`${result.name || "dataset"}-profiles.csv`, [header, ...lines].join("\n"), "text/csv");
  });
  wrap.appendChild(jsonBtn);
  wrap.appendChild(csvBtn);
  container.appendChild(wrap);
}

function renderResults(result) {
  const results = byId("lab-results");
  const status = byId("lab-status");
  if (!results) return;
  results.textContent = "";
  results.hidden = false;

  renderScoreboard(results, result);
  renderInsights(results, result.insights);
  renderCharts(results, result);
  renderProfiles(results, result);
  renderExport(results, result);

  if (status) status.textContent = `Analyzed ${result.rowCount.toLocaleString()} rows × ${result.columnCount} columns.`;
}

// ---------------------------------------------------------------------------
// Input handling.
// ---------------------------------------------------------------------------
function setStatus(message) {
  const status = byId("lab-status");
  if (status) status.textContent = message;
}

async function analyzeText(text, format, name) {
  setStatus("Parsing and profiling…");
  const result = await runAnalysis(text, format, name);
  if (!result || !result.ok) {
    setStatus(`Could not analyze: ${(result && result.error) || "unknown error"}`);
    const results = byId("lab-results");
    if (results) results.hidden = true;
    return;
  }
  renderResults(result);
}

function formatForFile(file) {
  const name = (file && file.name) || "";
  if (/\.json$/i.test(name)) return "json";
  if (/\.tsv$/i.test(name)) return "tsv";
  return "csv";
}

async function handleFile(file) {
  if (!file) return;
  if (file.size > MAX_FILE_BYTES) {
    setStatus(`File is ${(file.size / 1024 / 1024).toFixed(1)} MB — the Lab accepts up to 50 MB.`);
    return;
  }
  setStatus(`Reading ${file.name}…`);
  const text = await file.text();
  analyzeText(text, formatForFile(file), file.name.replace(/\.[^.]+$/, "") || "dataset");
}

function initLab() {
  const dropzone = byId("lab-dropzone");
  const input = byId("lab-file");
  if (!dropzone || !input) return;

  input.addEventListener("change", () => {
    if (input.files && input.files[0]) handleFile(input.files[0]);
    input.value = "";
  });

  dropzone.addEventListener("click", (event) => {
    if (event.target === dropzone) input.click();
  });
  dropzone.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      input.click();
    }
  });
  dropzone.addEventListener("dragover", (event) => {
    event.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag-over"));
  dropzone.addEventListener("drop", (event) => {
    event.preventDefault();
    dropzone.classList.remove("drag-over");
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (file) handleFile(file);
  });

  const csvBtn = byId("lab-sample-csv");
  if (csvBtn) csvBtn.addEventListener("click", () => analyzeText(SAMPLE_CSV, "csv", "energy-sample"));
  const jsonBtn = byId("lab-sample-json");
  if (jsonBtn) jsonBtn.addEventListener("click", () => analyzeText(SAMPLE_JSON, "json", "nested-sample"));
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLab);
  } else {
    initLab();
  }
}

// Exported for tests.
export { runAnalysis, renderResults, formatForFile, MAX_FILE_BYTES };
