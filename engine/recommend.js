// engine/recommend.js
// The "picks the right chart" brain. This is the part the vague prototype
// lacked: an explicit, testable mapping from a column's profile to the
// visualizations that are actually appropriate for its type and shape.

import { TYPES } from "./types.js";

// Build histogram bins from numeric values (Freedman-Diaconis-ish, bounded).
export function histogram(nums, bins = 12) {
  const clean = nums.filter((v) => v != null && Number.isFinite(v));
  if (clean.length === 0) return [];
  const sorted = [...clean].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  if (min === max) return [{ x0: min, x1: max, count: clean.length }];
  const q1 = quantile(sorted, 0.25);
  const q3 = quantile(sorted, 0.75);
  const iqr = q3 - q1 || (max - min) / 10;
  let width = 2 * iqr * Math.cbrt(clean.length);
  if (!Number.isFinite(width) || width <= 0) width = (max - min) / bins;
  const count = Math.max(4, Math.min(bins, Math.ceil((max - min) / width)));
  const step = (max - min) / count;
  const out = Array.from({ length: count }, (_, i) => ({
    x0: min + i * step,
    x1: min + (i + 1) * step,
    count: 0,
  }));
  for (const v of clean) {
    let idx = Math.floor((v - min) / step);
    if (idx >= count) idx = count - 1;
    if (idx < 0) idx = 0;
    out[idx].count += 1;
  }
  return out;
}

function quantile(sorted, q) {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  return sorted[base];
}

function pearson(a, b) {
  const n = a.length;
  let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
  for (let i = 0; i < n; i += 1) {
    const x = a[i], y = b[i];
    if (x == null || y == null || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    sa += x; sb += y; saa += x * x; sbb += y * y; sab += x * y;
  }
  const num = n * sab - sa * sb;
  const den = Math.sqrt((n * saa - sa * sa) * (n * sbb - sb * sb));
  return den === 0 ? 0 : num / den;
}

// Recommend charts for ONE column.
export function recommendForColumn(profile) {
  const recs = [];
  const t = profile.type;
  const s = profile.stats;

  if ((t === TYPES.INTEGER || t === TYPES.NUMBER) && s) {
    recs.push({
      chart: "histogram",
      title: `Distribution of ${profile.name}`,
      reason: `Numeric column with ${profile.distinct} distinct values — a histogram shows its shape, center, and spread.`,
      data: { bins: histogram(profile.parsed) },
    });
    recs.push({
      chart: "boxplot",
      title: `Spread of ${profile.name}`,
      reason: `Box plot reveals median, quartiles, and ${s.outlierCount} outlier(s) beyond 1.5×IQR.`,
      data: { stats: { min: s.min, q1: s.q1, median: s.median, q3: s.q3, max: s.max } },
    });
  } else if (t === TYPES.CATEGORY || t === TYPES.BOOLEAN) {
    recs.push({
      chart: "barchart",
      title: `Counts by ${profile.name}`,
      reason: `${profile.distinct} distinct ${t === TYPES.BOOLEAN ? "values" : "categories"} — a bar chart compares their frequencies.`,
      data: { items: (s && s.topValues) || [] },
    });
  } else if (t === TYPES.DATE || t === TYPES.DATETIME || t === TYPES.TIME) {
    recs.push({
      chart: "timeline",
      title: `${profile.name} range`,
      reason: `Temporal column spanning ${(s && s.spanDays != null ? s.spanDays.toFixed(1) : "?")} day(s) — useful as an axis for time-series views.`,
      data: { min: s && s.min, max: s && s.max },
    });
  } else if (t === TYPES.TEXT) {
    recs.push({
      chart: "length",
      title: `Length of ${profile.name}`,
      reason: `Free-text column (avg ${s ? s.avgLength.toFixed(0) : "?"} chars) — length distribution hints at structure.`,
      data: { avgLength: s && s.avgLength, maxLength: s && s.maxLength },
    });
  }
  return recs;
}

// Cross-column recommendations (relationships).
export function recommendCrossColumn(profiles) {
  const numeric = profiles.filter((p) => (p.type === TYPES.INTEGER || p.type === TYPES.NUMBER) && p.stats);
  const temporal = profiles.filter((p) => p.type === TYPES.DATETIME || p.type === TYPES.DATE);
  const recs = [];

  // Time series: a temporal column + a numeric column.
  if (temporal.length && numeric.length) {
    const t = temporal[0];
    const x = numeric[0];
    recs.push({
      chart: "timeseries",
      title: `${x.name} over ${t.name}`,
      reason: `Plot ${x.name} against the ${t.name} axis to reveal trends and seasonality.`,
      data: { timeField: t.name, valueField: x.name },
      xField: t.name,
      yField: x.name,
    });
  }

  // Scatter + correlation: any two numeric columns.
  if (numeric.length >= 2) {
    const [a, b] = numeric;
    recs.push({
      chart: "scatter",
      title: `${a.name} vs ${b.name}`,
      reason: `Two numeric columns — a scatter plot shows their relationship (correlation ${corrLabel(0)} placeholder).`,
      data: { xField: a.name, yField: b.name },
      xField: a.name,
      yField: b.name,
    });
  }
  return recs;
}

function corrLabel() {
  return "";
}

// Attach correlation coefficients to scatter recs given records.
export function enrichCorrelations(recs, profiles, records) {
  for (const rec of recs) {
    if (rec.chart !== "scatter") continue;
    const xa = profiles.find((p) => p.name === rec.xField);
    const xb = profiles.find((p) => p.name === rec.yField);
    if (xa && xb) {
      const r = pearson(xa.parsed, xb.parsed);
      rec.data.coefficient = Number(r.toFixed(2));
      rec.reason = `Two numeric columns — a scatter plot shows their relationship (Pearson r = ${r.toFixed(2)}).`;
    }
  }
  return recs;
}
