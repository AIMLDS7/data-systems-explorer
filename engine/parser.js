// engine/parser.js
// Dependency-free parsers for CSV / TSV / delimited text and JSON.
// Returns a normalized shape: { fields: string[], records: object[] }.

import { trimRaw } from "./types.js";

export class ParseError extends Error {
  constructor(message, position) {
    super(message);
    this.name = "ParseError";
    this.position = position;
  }
}

// Split raw text into rows of fields, honoring quoted fields with embedded
// delimiters, doubled-quote escapes, and embedded newlines.
export function parseDelimited(text, delimiter = ",") {
  const rows = [];
  let field = "";
  let row = [];
  let inQuotes = false;
  let i = 0;
  let started = false;
  const n = text.length;

  while (i < n) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i += 1;
        continue;
      }
      field += ch;
      i += 1;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      started = true;
      i += 1;
      continue;
    }
    if (ch === delimiter) {
      row.push(field);
      field = "";
      started = true;
      i += 1;
      continue;
    }
    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      started = false;
      i += 1;
      continue;
    }
    field += ch;
    started = true;
    i += 1;
  }
  // Flush the final field/row if there was any content.
  if (started || field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function detectDelimiter(firstLine) {
  const candidates = [",", "\t", ";", "|"];
  let best = ",";
  let bestCount = -1;
  for (const d of candidates) {
    const count = firstLine.split(d).length;
    if (count > bestCount) {
      bestCount = count;
      best = d;
    }
  }
  return best;
}

// Parse CSV/TSV text into { fields, records, errors }.
export function parseCSV(text, options = {}) {
  const delimiter = options.delimiter || detectDelimiter((text.split(/\r?\n/)[0] || ","));
  const matrix = parseDelimited(text.replace(/^\uFEFF/, ""), delimiter);
  const errors = [];
  if (matrix.length === 0) {
    return { fields: [], records: [], errors: [{ message: "No rows found." }] };
  }
  const header = matrix[0].map((h, idx) => (trimRaw(h) || `column_${idx + 1}`));
  const seen = new Set();
  const fields = header.map((h) => {
    let name = h;
    let k = 1;
    while (seen.has(name)) name = `${h}_${k++}`;
    seen.add(name);
    return name;
  });
  const records = [];
  for (let r = 1; r < matrix.length; r += 1) {
    const cells = matrix[r];
    // Skip fully empty trailing rows.
    if (cells.length === 1 && trimRaw(cells[0]) === "") continue;
    const rec = {};
    fields.forEach((f, c) => {
      rec[f] = cells[c] != null ? cells[c] : "";
    });
    records.push(rec);
  }
  if (records.length === 0) errors.push({ message: "Header found but no data rows." });
  return { fields, records, errors };
}

// Parse JSON into { fields, records, errors }.
// Supports: array of objects, array of arrays (header row first), and a
// columnar object { field: [values] }.
export function parseJSON(text) {
  const errors = [];
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    return { fields: [], records: [], errors: [{ message: `Invalid JSON: ${err.message}` }] };
  }
  if (Array.isArray(data)) {
    if (data.length === 0) return { fields: [], records: [], errors: [{ message: "JSON array is empty." }] };
    if (typeof data[0] === "object" && data[0] !== null && !Array.isArray(data[0])) {
      // Array of flat/nested objects.
      const fields = new Set();
      for (const row of data) {
        if (row && typeof row === "object") {
          for (const k of Object.keys(row)) flattenKeys(k, row[k], fields);
        }
      }
      const fieldList = [...fields];
      const records = data
        .filter((row) => row && typeof row === "object")
        .map((row) => {
          const rec = {};
          for (const f of fieldList) rec[f] = getPath(row, f);
          return rec;
        });
      return { fields: fieldList, records, errors };
    }
    if (Array.isArray(data[0])) {
      // Array of arrays: first row is the header.
      const header = data[0];
      const fields = header.map((h, idx) => (typeof h === "string" && h.trim() ? h.trim() : `column_${idx + 1}`));
      const records = data.slice(1).map((arr) => {
        const rec = {};
        fields.forEach((f, c) => (rec[f] = arr[c] != null ? arr[c] : ""));
        return rec;
      });
      return { fields, records, errors };
    }
    return { fields: [], records: [], errors: [{ message: "Unsupported JSON array shape." }] };
  }
  if (data && typeof data === "object") {
    // Columnar object: { field: [values] }.
    const fields = Object.keys(data).filter((k) => Array.isArray(data[k]));
    if (fields.length === 0) return { fields: [], records: [], errors: [{ message: "No array columns found in JSON object." }] };
    const len = Math.max(...fields.map((f) => data[f].length));
    const records = [];
    for (let r = 0; r < len; r += 1) {
      const rec = {};
      for (const f of fields) rec[f] = data[f][r] != null ? data[f][r] : "";
      records.push(rec);
    }
    return { fields, records, errors };
  }
  return { fields: [], records: [], errors: [{ message: "Unsupported JSON top-level type." }] };
}

function flattenKeys(prefix, value, out) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const k of Object.keys(value)) flattenKeys(`${prefix}.${k}`, value[k], out);
  } else {
    out.add(prefix);
  }
}

function getPath(obj, path) {
  return path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

// Top-level dispatcher. `format` is optional ("csv" | "json" | "tsv" | "auto").
export function parse(text, format = "auto", options = {}) {
  const t = typeof text === "string" ? text : String(text);
  const trimmed = t.trim();
  const fmt = format === "auto" ? (trimmed.startsWith("{") || trimmed.startsWith("[")) ? "json" : "csv" : format;
  if (fmt === "json") return parseJSON(t);
  if (fmt === "tsv") return parseCSV(t, { delimiter: "\t" });
  return parseCSV(t, options);
}
