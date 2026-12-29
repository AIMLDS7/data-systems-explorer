// engine/insights.js
// Plain-English insights generated from profiles, quality, and recommendations.
// Each insight is { severity, text } where severity is info | warn | alert.

export function generateInsights(profiles, quality, recommendations) {
  const insights = [];

  // Overall quality.
  insights.push({
    severity: quality.score >= 75 ? "info" : quality.score >= 50 ? "warn" : "alert",
    text: `Overall data quality: ${quality.score}/100 (grade ${quality.grade}).`,
  });
  for (const note of quality.notes) insights.push({ severity: "warn", text: note });

  for (const p of profiles) {
    const s = p.stats;
    if (p.missingPct > 10) {
      insights.push({ severity: "alert", text: `${p.name} is ${p.missingPct.toFixed(1)}% missing (${p.missing} of ${p.total}).` });
    } else if (p.missingPct > 0) {
      insights.push({ severity: "warn", text: `${p.name} has ${p.missing} missing value(s).` });
    }

    if ((p.type === "integer" || p.type === "number") && s) {
      const shape = Math.abs(s.skew) > 1 ? "strongly skewed" : Math.abs(s.skew) > 0.5 ? "moderately skewed" : "roughly symmetric";
      insights.push({
        severity: "info",
        text: `${p.name} ranges ${fmt(s.min)}–${fmt(s.max)}, median ${fmt(s.median)}, mean ${fmt(s.mean)}; ${shape}.`,
      });
      if (s.outlierCount > 0) {
        insights.push({ severity: "warn", text: `${p.name} has ${s.outlierCount} outlier(s) beyond 1.5×IQR.` });
      }
    } else if (p.type === "category" || p.type === "boolean") {
      if (s && s.topValues && s.topValues.length) {
        const top = s.topValues[0];
        const pct = p.total ? ((top.count / (p.total - p.missing)) * 100).toFixed(0) : "?";
        insights.push({ severity: "info", text: `${p.name}: ${p.distinct} distinct; top value "${String(top.value).slice(0, 24)}" is ${pct}% of entries.` });
      }
    } else if ((p.type === "date" || p.type === "datetime") && s) {
      insights.push({ severity: "info", text: `${p.name} spans ${fmtDate(s.min)} to ${fmtDate(s.max)} (${s.spanDays.toFixed(1)} days).` });
    }

    if (s && s.isConstant) {
      insights.push({ severity: "warn", text: `${p.name} is constant (single value) — it carries no information.` });
    }
    if (p.validFraction < 0.95 && p.validFraction > 0) {
      insights.push({ severity: "alert", text: `${p.name} is inferred as ${p.typeLabel} but ${(100 - p.validFraction * 100).toFixed(0)}% of values don't fit.` });
    }
  }

  return insights;
}

function fmt(n) {
  if (n == null || Number.isNaN(n)) return "?";
  if (Number.isInteger(n)) return n.toLocaleString();
  return Number(n.toFixed(2)).toLocaleString();
}

function fmtDate(iso) {
  if (!iso) return "?";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toISOString().slice(0, 10);
}
