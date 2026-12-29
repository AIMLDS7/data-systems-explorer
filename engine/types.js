// engine/types.js
// Pure, framework-agnostic column type inference and coercion.
// No DOM, no dependencies. Runs in the browser and in Node (ESM).
//
// Why this exists: a "detects numbers, dates, categories automatically" claim
// is meaningless without a *defined, testable* model. This module is that model.

export const TYPES = Object.freeze({
  INTEGER: "integer",
  NUMBER: "number",
  BOOLEAN: "boolean",
  DATE: "date",
  DATETIME: "datetime",
  TIME: "time",
  CATEGORY: "category",
  ID: "id",
  TEXT: "text",
  UNKNOWN: "unknown",
  EMPTY: "empty",
});

const BOOLEAN_TRUE = new Set(["true", "t", "yes", "y", "1"]);
const BOOLEAN_FALSE = new Set(["false", "f", "no", "n", "0"]);
const BOOLEAN_WORDS = new Set([
  ...BOOLEAN_TRUE,
  ...BOOLEAN_FALSE,
]);

const INTEGER_RE = /^[+-]?\d+$/;
const NUMBER_RE = /^[+-]?(\d+(\.\d+)?|\.\d+)([eE][+-]?\d+)?%?$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_RE = /^[0-9a-f]{8,}$/i;
const TIME_RE = /^(\d{1,2}):(\d{2})(:(\d{2}))?(\.\d+)?$/;
const ISO_RE = /^\d{4}-\d{2}-\d{2}([T\s]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/;

export function trimRaw(value) {
  if (value == null) return "";
  return String(value).trim();
}

export function isEmpty(value) {
  return value == null || String(value).trim() === "";
}

// Strip thousands separators and a trailing percent/currency noise.
function cleanNumeric(raw) {
  let s = String(raw).trim();
  if (s === "") return null;
  // Remove a single leading + and any spaces around sign.
  s = s.replace(/^(\+|\s)+/, "").replace(/\s+$/, "");
  // Drop a trailing percent or degree symbol.
  s = s.replace(/[%°\s]+$/, "");
  // Remove thousands separators (1,000.50 or 1.000,50 -> keep the last sep rule).
  const comma = s.lastIndexOf(",");
  const dot = s.lastIndexOf(".");
  if (comma > -1 && dot > -1) {
    // Both present: the rightmost is the decimal separator.
    if (comma > dot) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
  } else if (comma > -1) {
    // Only commas: treat as decimal if 3 digits follow and value looks like
    // a decimal (e.g. "1,5"), otherwise treat as thousands separator.
    const after = s.slice(comma + 1);
    s = after.length === 3 && /^\d{3}$/.test(after) && !/[.,]/.test(s.slice(0, comma))
      ? s.replace(",", ".")
      : s.replace(/,/g, "");
  }
  return s;
}

export function parseNumber(raw) {
  if (raw == null) return null;
  const s = cleanNumeric(raw);
  if (s == null || !NUMBER_RE.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseBoolean(raw) {
  if (raw == null) return null;
  const s = String(raw).trim().toLowerCase();
  if (BOOLEAN_TRUE.has(s)) return true;
  if (BOOLEAN_FALSE.has(s)) return false;
  return null;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

// Parse a date/datetime/time string into { ms, iso }. Returns null on failure.
export function parseDateTime(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (s === "") return null;

  // ISO 8601 (the only unambiguous format).
  if (ISO_RE.test(s)) {
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) {
      return { ms: d.getTime(), iso: d.toISOString() };
    }
  }

  // Pure time-of-day.
  const t = TIME_RE.exec(s);
  if (t) {
    const h = Number(t[1]);
    const m = Number(t[2]);
    const sec = t[4] ? Number(t[4]) : 0;
    if (h <= 23 && m <= 59 && sec <= 59) {
      const ms = ((h * 60 + m) * 60 + sec) * 1000;
      return { ms, iso: `${pad2(h)}:${pad2(m)}:${pad2(sec)}` };
    }
    return null;
  }

  // Slash / dot / dash separated dates. Re-split into clean segments.
  const segs = s.split(/[\/\.\-]/).map((p) => p.trim());
  if (segs.length === 3 && segs.every((p) => /^\d{1,4}$/.test(p))) {
    const [a, b, c] = segs.map(Number);
    const candidates = [];
    // Assume the largest segment is the year when it is > 31.
    const has4 = segs.findIndex((p) => p.length === 4);
    if (has4 > -1) {
      const year = Number(segs[has4]);
      const others = segs.filter((_, i) => i !== has4).map(Number);
      candidates.push([year, others[0], others[1]]); // Y-M-D
      candidates.push([year, others[1], others[0]]); // Y-D-M
    } else {
      candidates.push([a > 31 ? a : 2000 + (a < 100 ? a : 0), b, c]); // M-D-Y-ish
      candidates.push([c > 31 ? c : 2000 + (c < 100 ? c : 0), a, b]); // M-D-Y
      candidates.push([2000 + (c < 100 ? c : 0), a, b]); // D-M-Y
    }
    for (const [y, mo, d] of candidates) {
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y > 0 && y < 10000) {
        const dt = new Date(Date.UTC(y, mo - 1, d));
        if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
          return { ms: dt.getTime(), iso: `${y}-${pad2(mo)}-${pad2(d)}` };
        }
      }
    }
  }
  return null;
}

// Coerce a raw string into a typed value for the given type, or null if invalid.
export function coerce(type, raw) {
  if (isEmpty(raw)) return null;
  switch (type) {
    case TYPES.INTEGER: {
      const s = cleanNumeric(raw);
      if (s == null || !INTEGER_RE.test(s)) return null;
      const n = Number(s);
      return Number.isFinite(n) ? n : null;
    }
    case TYPES.NUMBER:
      return parseNumber(raw);
    case TYPES.BOOLEAN:
      return parseBoolean(raw);
    case TYPES.DATE:
    case TYPES.DATETIME:
    case TYPES.TIME:
      return parseDateTime(raw) ? raw : null;
    default:
      return raw; // category / id / text keep the trimmed string
  }
}

// Infer the type of a column from its raw (string) values.
// Returns { type, distinct, missing, validFraction, parsed, label }.
// `parsed` is aligned 1:1 with `rawValues`: coerced value or null.
export function inferColumn(rawValues, name = "") {
  const total = rawValues.length;
  const nonEmpty = [];
  let missing = 0;
  for (const v of rawValues) {
    if (isEmpty(v)) missing += 1;
    else nonEmpty.push(String(v).trim());
  }

  if (nonEmpty.length === 0) {
    return { type: TYPES.EMPTY, distinct: 0, missing, validFraction: 0, parsed: rawValues.map(() => null), label: "empty" };
  }

  const nameLower = String(name).toLowerCase();
  const looksLikeIdName = /(^|[^a-z])(id|key|uuid|guid|code|sku|slug)([^a-z]|$)/.test(nameLower);

  // Count how many values fit each candidate type (for "mostly" detection).
  const N = nonEmpty.length;
  const boolMatches = nonEmpty.filter((v) => BOOLEAN_WORDS.has(v.toLowerCase())).length;
  const intMatches = nonEmpty.filter((v) => INTEGER_RE.test(cleanNumeric(v))).length;
  const numMatches = nonEmpty.filter((v) => parseNumber(v) != null).length;
  const dtValues = nonEmpty.map((v) => parseDateTime(v));
  const dtMatches = dtValues.filter((p) => p !== null).length;
  const anyTime = nonEmpty.some((v) => /[T\s]\d{1,2}:\d{2}/.test(v) || TIME_RE.test(v));

  const numericParsed = () => rawValues.map((v) => (isEmpty(v) ? null : parseNumber(v)));
  const intParsed = () => rawValues.map((v) => (isEmpty(v) ? null : Number(cleanNumeric(v))));
  const dtParsed = () => rawValues.map((v) => (isEmpty(v) ? null : (parseDateTime(v) ? parseDateTime(v).ms : null)));
  const textParsed = () => rawValues.map((v) => (isEmpty(v) ? null : String(v).trim()));

  // Exact matches (clean columns).
  if (boolMatches === N) return { type: TYPES.BOOLEAN, distinct: new Set(nonEmpty.map((v) => v.toLowerCase())).size, missing, validFraction: 1, parsed: rawValues.map((v) => (isEmpty(v) ? null : parseBoolean(v))), label: "boolean" };
  if (intMatches === N) return { type: TYPES.INTEGER, distinct: new Set(nonEmpty.map((v) => String(Number(cleanNumeric(v))))).size, missing, validFraction: 1, parsed: intParsed(), label: "integer" };
  if (numMatches === N) return { type: TYPES.NUMBER, distinct: new Set(nonEmpty.map((v) => String(parseNumber(v)))).size, missing, validFraction: 1, parsed: numericParsed(), label: "number" };
  if (dtMatches === N) {
    const type = anyTime ? TYPES.DATETIME : TYPES.DATE;
    return { type, distinct: new Set(nonEmpty).size, missing, validFraction: 1, parsed: dtParsed(), label: type };
  }

  // Mostly matches: dirty real-world columns. Keep the dominant type and let
  // validFraction expose the dirty cells (this is what "scores quality" needs).
  if (numMatches / N >= 0.7) return { type: TYPES.NUMBER, distinct: new Set(nonEmpty.map((v) => String(parseNumber(v)))).size, missing, validFraction: numMatches / N, parsed: numericParsed(), label: "number" };
  if (dtMatches / N >= 0.7) {
    const type = anyTime ? TYPES.DATETIME : TYPES.DATE;
    return { type, distinct: new Set(nonEmpty).size, missing, validFraction: dtMatches / N, parsed: dtParsed(), label: type };
  }

  // Categorical / id / text by cardinality and shape.
  const distinct = new Set(nonEmpty.map((v) => v.toLowerCase())).size;
  const distinctRatio = distinct / N;
  const maxLen = nonEmpty.reduce((m, v) => Math.max(m, v.length), 0);
  const avgLen = nonEmpty.reduce((s, v) => s + v.length, 0) / N;

  const allUuid = nonEmpty.every((v) => UUID_RE.test(v) || HEX_RE.test(v));
  if ((looksLikeIdName || allUuid) && distinctRatio > 0.9 && maxLen >= 4) {
    return { type: TYPES.ID, distinct, missing, validFraction: 1, parsed: textParsed(), label: "identifier" };
  }
  if (distinct === 1) return { type: TYPES.CATEGORY, distinct, missing, validFraction: 1, parsed: textParsed(), label: "constant" };
  const catThreshold = Math.max(20, Math.min(50, Math.ceil(N * 0.2)));
  if (distinct <= catThreshold && avgLen < 40 && distinctRatio < 0.5) {
    return { type: TYPES.CATEGORY, distinct, missing, validFraction: 1, parsed: textParsed(), label: "category" };
  }
  if (distinctRatio > 0.9 || avgLen >= 40) {
    return { type: TYPES.TEXT, distinct, missing, validFraction: 1, parsed: textParsed(), label: "text" };
  }
  return { type: TYPES.CATEGORY, distinct, missing, validFraction: 1, parsed: textParsed(), label: "category" };
}
