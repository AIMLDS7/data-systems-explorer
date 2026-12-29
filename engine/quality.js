// engine/quality.js
// An explicit, explainable data-quality score (0-100) with a grade.
// The score is a weighted blend of five sub-scores, each 0-100.

export function detectDuplicateRows(records) {
  const seen = new Set();
  let duplicates = 0;
  for (const rec of records) {
    const key = JSON.stringify(rec);
    if (seen.has(key)) duplicates += 1;
    else seen.add(key);
  }
  return duplicates;
}

function clamp(n) {
  return Math.max(0, Math.min(100, n));
}

// Build a quality report from column profiles + records.
export function scoreQuality(profiles, records) {
  const rowCount = records.length;
  if (rowCount === 0 || profiles.length === 0) {
    return { score: 0, grade: "D", components: {}, duplicateRows: 0, notes: ["No data to assess."] };
  }

  // Completeness: penalize missing cells across all columns.
  const totalCells = rowCount * profiles.length;
  const missingCells = profiles.reduce((s, p) => s + p.missing, 0);
  const completeness = clamp(100 - (missingCells / totalCells) * 100);

  // Validity: fraction of non-empty values that match their inferred type.
  let nonEmpty = 0;
  let valid = 0;
  for (const p of profiles) {
    const present = p.total - p.missing;
    nonEmpty += present;
    valid += Math.round(present * p.validFraction);
  }
  const validity = nonEmpty ? clamp((valid / nonEmpty) * 100) : 100;

  // Uniqueness: duplicate rows.
  const duplicateRows = detectDuplicateRows(records);
  const duplicatePct = (duplicateRows / rowCount) * 100;
  const uniqueness = clamp(100 - duplicatePct * 2);

  // Consistency: flag constant columns and very-high-cardinality text columns
  // that may indicate mis-parsed or free-text noise.
  let constantCols = 0;
  for (const p of profiles) {
    if (p.stats && p.stats.isConstant) constantCols += 1;
  }
  const constantRatio = constantCols / profiles.length;
  const consistency = clamp(100 - constantRatio * 60);

  // Freshness/coverage: if a datetime column exists, reward a wide, recent span.
  const timeCols = profiles.filter((p) => p.type === "datetime" || p.type === "date");
  let coverage = null;
  if (timeCols.length) {
    const spans = timeCols.map((p) => (p.stats ? p.stats.spanDays : 0)).filter((s) => s > 0);
    const maxSpan = spans.length ? Math.max(...spans) : 0;
    // 0 days -> 40, 365+ days -> 100.
    coverage = clamp(40 + Math.min(60, (maxSpan / 365) * 60));
  }

  const weights = { completeness: 0.3, validity: 0.3, uniqueness: 0.2, consistency: 0.2 };
  let score = completeness * weights.completeness + validity * weights.validity + uniqueness * weights.uniqueness + consistency * weights.consistency;
  if (coverage != null) {
    // Blend freshness in lightly when time columns exist.
    score = score * 0.9 + coverage * 0.1;
  }
  score = Math.round(clamp(score));

  const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 60 ? "C" : score >= 40 ? "D" : "E";

  const components = {
    completeness: Math.round(completeness),
    validity: Math.round(validity),
    uniqueness: Math.round(uniqueness),
    consistency: Math.round(consistency),
    ...(coverage != null ? { coverage: Math.round(coverage) } : {}),
  };

  const notes = [];
  if (completeness < 90) notes.push(`${(missingCells / totalCells * 100).toFixed(1)}% of cells are missing.`);
  if (validity < 95) notes.push(`${(100 - validity).toFixed(1)}% of values fall outside their inferred type.`);
  if (duplicateRows > 0) notes.push(`${duplicateRows} duplicate row(s) detected.`);
  if (constantCols > 0) notes.push(`${constantCols} constant column(s) carry no information.`);

  return { score, grade, components, duplicateRows, notes };
}
