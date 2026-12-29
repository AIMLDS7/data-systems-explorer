// engine/profile.js
// Per-column statistical profiling built on the inferred types.
// Pure functions; no DOM. Produces the facts the UI and insights consume.

import { TYPES, inferColumn, isEmpty } from "./types.js";

function quantileSorted(sorted, q) {
  if (sorted.length === 0) return null;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

function topValues(values, limit = 8) {
  const counts = new Map();
  for (const v of values) {
    if (v == null) continue;
    const key = typeof v === "object" ? JSON.stringify(v) : String(v);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// Profile a single column given its raw values.
// Returns a rich descriptor the chart recommender and insights read.
export function profileColumn(name, rawValues) {
  const inferred = inferColumn(rawValues, name);
  const total = rawValues.length;
  const missing = inferred.missing;
  const present = rawValues.filter((v) => !isEmpty(v));
  const distinct = inferred.distinct;
  const distinctRatio = present.length ? distinct / present.length : 0;

  const base = {
    name,
    type: inferred.type,
    typeLabel: inferred.label,
    total,
    missing,
    missingPct: total ? (missing / total) * 100 : 0,
    distinct,
    distinctRatio,
    validFraction: inferred.validFraction,
    parsed: inferred.parsed,
  };

  if (inferred.type === TYPES.INTEGER || inferred.type === TYPES.NUMBER) {
    const nums = inferred.parsed.filter((v) => v != null && Number.isFinite(v));
    if (nums.length === 0) return { ...base, stats: null };
    const sorted = [...nums].sort((a, b) => a - b);
    const sum = nums.reduce((s, v) => s + v, 0);
    const mean = sum / nums.length;
    const variance = nums.reduce((s, v) => s + (v - mean) ** 2, 0) / (nums.length - 1 || 1);
    const q1 = quantileSorted(sorted, 0.25);
    const median = quantileSorted(sorted, 0.5);
    const q3 = quantileSorted(sorted, 0.75);
    const outliers = sorted.filter((v) => v < q1 - 1.5 * (q3 - q1) || v > q3 + 1.5 * (q3 - q1));
    // Skewness (sample, Fisher-Pearson standardized).
    const m3 = nums.reduce((s, v) => s + (v - mean) ** 3, 0) / (nums.length - 1 || 1);
    const skew = variance > 0 ? m3 / variance ** 1.5 : 0;
    return {
      ...base,
      stats: {
        min: sorted[0],
        max: sorted[sorted.length - 1],
        sum,
        mean,
        median,
        std: Math.sqrt(variance),
        q1,
        q3,
        iqr: q3 - q1,
        skew,
        zeros: nums.filter((v) => v === 0).length,
        negatives: nums.filter((v) => v < 0).length,
        outlierCount: outliers.length,
        samples: sorted.slice(0, 5),
      },
    };
  }

  if (inferred.type === TYPES.DATE || inferred.type === TYPES.DATETIME || inferred.type === TYPES.TIME) {
    const times = inferred.parsed.filter((v) => v != null && Number.isFinite(v));
    if (times.length === 0) return { ...base, stats: null };
    const sorted = [...times].sort((a, b) => a - b);
    const spanMs = sorted[sorted.length - 1] - sorted[0];
    return {
      ...base,
      stats: {
        min: new Date(sorted[0]).toISOString(),
        max: new Date(sorted[sorted.length - 1]).toISOString(),
        spanDays: spanMs / 86400000,
      },
    };
  }

  if (inferred.type === TYPES.BOOLEAN) {
    const tv = present.filter((v) => /^(true|t|yes|y|1)$/i.test(String(v).trim())).length;
    return { ...base, stats: { trueCount: tv, falseCount: present.length - tv, trueRatio: present.length ? tv / present.length : 0 } };
  }

  // category / id / text / unknown
  const lengths = present.map((v) => String(v).length);
  return {
    ...base,
    stats: {
      avgLength: lengths.length ? lengths.reduce((a, b) => a + b, 0) / lengths.length : 0,
      maxLength: lengths.length ? Math.max(...lengths) : 0,
      topValues: topValues(present),
      isConstant: distinct === 1,
    },
  };
}

// Profile every column of a parsed dataset.
export function profileDataset(fields, records) {
  return fields.map((field) => {
    const raw = records.map((r) => (r[field] == null ? "" : r[field]));
    return profileColumn(field, raw);
  });
}
