// worker.js
// Web Worker (ES module) that runs the data engine off the main thread.
// The main thread posts { id, text, format, name } and receives a slimmed
// analysis result. If workers are unavailable (file://, CSP), lab.js falls
// back to running analyze() directly on the main thread.
//
// Slimming: raw records are dropped (the UI never needs them) and parsed
// column arrays are stride-downsampled to <= 5000 points. All statistics,
// quality scores, and recommendations are computed from the full data
// before slimming, so results are identical either way.

import { analyze } from "./engine/analyze.js";

const MAX_POINTS = 5000;

function slim(result) {
  if (!result || !result.ok) return result;
  const profiles = (result.profiles || []).map((p) => {
    const parsed = p.parsed || [];
    if (parsed.length <= MAX_POINTS) return p;
    const step = Math.ceil(parsed.length / MAX_POINTS);
    const sampled = [];
    for (let i = 0; i < parsed.length; i += step) sampled.push(parsed[i]);
    return { ...p, parsed: sampled };
  });
  const { records, ...rest } = result;
  return { ...rest, profiles };
}

self.onmessage = (event) => {
  const { id, text, format, name } = event.data || {};
  try {
    const result = slim(analyze({ text, format, name }));
    self.postMessage({ id, ok: true, result });
  } catch (err) {
    self.postMessage({ id, ok: false, error: err && err.message ? err.message : String(err) });
  }
};
