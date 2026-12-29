// charts.js
// Self-contained SVG chart renderers. No dependencies, no canvas.
// Each renderer takes a container element and data, and builds an
// accessible, responsive SVG (role="img" + <title> + aria-label).
//
// Palette matches the site: navy #111b27, lime #cafa72, coral #ee8268,
// muted #59666e, line #dcded6. Charts are designed for dark panels.

const NS = "http://www.w3.org/2000/svg";
const INK = "#dfe8ee";
const MUTED = "#8c9ba5";
const LIME = "#cafa72";
const CORAL = "#ee8268";
const BAR = "#3f6d8e";
const GRID = "#ffffff22";

function el(tag, attrs = {}, text) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    node.setAttribute(k, String(v));
  }
  if (text != null) node.textContent = String(text);
  return node;
}

function fmt(n) {
  if (n == null || Number.isNaN(n)) return "?";
  if (Number.isInteger(n)) return n.toLocaleString();
  const abs = Math.abs(n);
  if (abs >= 1000) return n.toLocaleString(undefined, { maximumFractionDigits: 0 });
  return Number(n.toFixed(2)).toLocaleString();
}

function fmtAxis(n) {
  if (n == null || Number.isNaN(n)) return "";
  const abs = Math.abs(n);
  if (abs >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (abs >= 1e3) return (n / 1e3).toFixed(1) + "k";
  return fmt(n);
}

function makeSvg(width, height, title, desc) {
  const svg = el("svg", {
    viewBox: `0 0 ${width} ${height}`,
    width: "100%",
    height: "auto",
    role: "img",
    "aria-label": title,
    preserveAspectRatio: "xMidYMid meet",
  });
  svg.appendChild(el("title", {}, title));
  if (desc) svg.appendChild(el("desc", {}, desc));
  return svg;
}

function axes(svg, x, y, w, h, xTicks, yTicks) {
  // y gridlines + labels
  for (const t of yTicks) {
    const yy = y + h - t.frac * h;
    svg.appendChild(el("line", { x1: x, y1: yy, x2: x + w, y2: yy, stroke: GRID, "stroke-width": 1 }));
    svg.appendChild(el("text", { x: x - 6, y: yy + 3, "text-anchor": "end", fill: MUTED, "font-size": 9, "font-family": "ui-monospace,monospace" }, t.label));
  }
  // x labels
  for (const t of xTicks) {
    const xx = x + t.frac * w;
    svg.appendChild(el("text", { x: xx, y: y + h + 14, "text-anchor": "middle", fill: MUTED, "font-size": 9, "font-family": "ui-monospace,monospace" }, t.label));
  }
  svg.appendChild(el("line", { x1: x, y1: y + h, x2: x + w, y2: y + h, stroke: MUTED, "stroke-width": 1 }));
}

// ---------------------------------------------------------------------------
// Histogram: bins = [{ x0, x1, count }]
// ---------------------------------------------------------------------------
export function renderHistogram(container, bins, title = "Histogram") {
  container.textContent = "";
  const W = 420, H = 220, P = { l: 44, r: 10, t: 12, b: 26 };
  const svg = makeSvg(W, H, title);
  if (!bins || bins.length === 0) {
    svg.appendChild(el("text", { x: W / 2, y: H / 2, "text-anchor": "middle", fill: MUTED, "font-size": 11 }, "No data"));
    container.appendChild(svg);
    return;
  }
  const maxCount = Math.max(...bins.map((b) => b.count), 1);
  const minX = bins[0].x0;
  const maxX = bins[bins.length - 1].x1;
  const span = maxX - minX || 1;
  const iw = W - P.l - P.r, ih = H - P.t - P.b;

  const yTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: fmtAxis(maxCount * f) }));
  const xTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: fmtAxis(minX + span * f) }));
  axes(svg, P.l, P.t, iw, ih, xTicks, yTicks);

  const bw = iw / bins.length;
  bins.forEach((b, i) => {
    const h = (b.count / maxCount) * ih;
    const rect = el("rect", {
      x: P.l + i * bw + 1,
      y: P.t + ih - h,
      width: Math.max(1, bw - 2),
      height: h,
      fill: BAR,
      rx: 1,
    });
    rect.appendChild(el("title", {}, `${fmtAxis(b.x0)}–${fmtAxis(b.x1)}: ${b.count}`));
    svg.appendChild(rect);
  });
  container.appendChild(svg);
}

// ---------------------------------------------------------------------------
// Box plot: stats = { min, q1, median, q3, max }
// ---------------------------------------------------------------------------
export function renderBoxplot(container, stats, title = "Box plot") {
  container.textContent = "";
  const W = 420, H = 160, P = { l: 44, r: 10, t: 18, b: 26 };
  const svg = makeSvg(W, H, title);
  if (!stats) {
    svg.appendChild(el("text", { x: W / 2, y: H / 2, "text-anchor": "middle", fill: MUTED, "font-size": 11 }, "No data"));
    container.appendChild(svg);
    return;
  }
  const { min, q1, median, q3, max } = stats;
  const span = max - min || 1;
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const X = (v) => P.l + ((v - min) / span) * iw;
  const midY = P.t + ih / 2;
  const boxH = ih * 0.5;

  const yTicks = [{ frac: 0, label: fmtAxis(min) }, { frac: 1, label: fmtAxis(max) }];
  const xTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: fmtAxis(min + span * f) }));
  axes(svg, P.l, P.t, iw, ih, xTicks, yTicks);

  // Whisker.
  svg.appendChild(el("line", { x1: X(min), y1: midY, x2: X(max), y2: midY, stroke: INK, "stroke-width": 1.5 }));
  svg.appendChild(el("line", { x1: X(min), y1: midY - 6, x2: X(min), y2: midY + 6, stroke: INK, "stroke-width": 1.5 }));
  svg.appendChild(el("line", { x1: X(max), y1: midY - 6, x2: X(max), y2: midY + 6, stroke: INK, "stroke-width": 1.5 }));
  // IQR box.
  svg.appendChild(el("rect", { x: X(q1), y: midY - boxH / 2, width: Math.max(2, X(q3) - X(q1)), height: boxH, fill: BAR, stroke: INK, "stroke-width": 1 }));
  // Median.
  svg.appendChild(el("line", { x1: X(median), y1: midY - boxH / 2, x2: X(median), y2: midY + boxH / 2, stroke: LIME, "stroke-width": 2.5 }));
  const med = el("text", { x: X(median), y: midY - boxH / 2 - 5, "text-anchor": "middle", fill: LIME, "font-size": 9, "font-family": "ui-monospace,monospace" }, "median " + fmt(median));
  svg.appendChild(med);
  container.appendChild(svg);
}

// ---------------------------------------------------------------------------
// Bar chart: items = [{ value, count }]
// ---------------------------------------------------------------------------
export function renderBarChart(container, items, title = "Bar chart") {
  container.textContent = "";
  const W = 420, H = 220, P = { l: 44, r: 10, t: 12, b: 40 };
  const svg = makeSvg(W, H, title);
  if (!items || items.length === 0) {
    svg.appendChild(el("text", { x: W / 2, y: H / 2, "text-anchor": "middle", fill: MUTED, "font-size": 11 }, "No data"));
    container.appendChild(svg);
    return;
  }
  const maxCount = Math.max(...items.map((i) => i.count), 1);
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const bw = iw / items.length;

  const yTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: fmtAxis(maxCount * f) }));
  axes(svg, P.l, P.t, iw, ih, [], yTicks);

  items.forEach((item, i) => {
    const h = (item.count / maxCount) * ih;
    const rect = el("rect", {
      x: P.l + i * bw + 2,
      y: P.t + ih - h,
      width: Math.max(2, bw - 4),
      height: h,
      fill: i === 0 ? LIME : BAR,
      rx: 1,
    });
    rect.appendChild(el("title", {}, `${item.value}: ${item.count}`));
    svg.appendChild(rect);
    const label = String(item.value).length > 10 ? String(item.value).slice(0, 9) + "…" : String(item.value);
    svg.appendChild(el("text", {
      x: P.l + i * bw + bw / 2, y: P.t + ih + 14, "text-anchor": "middle", fill: MUTED, "font-size": 9, "font-family": "ui-monospace,monospace",
      transform: items.length > 6 ? `rotate(-30 ${P.l + i * bw + bw / 2} ${P.t + ih + 14})` : undefined,
    }, label));
  });
  container.appendChild(svg);
}

// ---------------------------------------------------------------------------
// Timeline: a range bar between min and max ISO timestamps.
// ---------------------------------------------------------------------------
export function renderTimeline(container, min, max, title = "Timeline") {
  container.textContent = "";
  const W = 420, H = 110;
  const svg = makeSvg(W, H, title);
  const t0 = new Date(min).getTime();
  const t1 = new Date(max).getTime();
  if (!Number.isFinite(t0) || !Number.isFinite(t1)) {
    svg.appendChild(el("text", { x: W / 2, y: H / 2, "text-anchor": "middle", fill: MUTED, "font-size": 11 }, "No data"));
    container.appendChild(svg);
    return;
  }
  const days = ((t1 - t0) / 86400000).toFixed(1);
  const x0 = 30, x1 = W - 30, y = 44;
  svg.appendChild(el("line", { x1: x0, y1: y, x2: x1, y2: y, stroke: MUTED, "stroke-width": 2 }));
  svg.appendChild(el("circle", { cx: x0, cy: y, r: 5, fill: LIME }));
  svg.appendChild(el("circle", { cx: x1, cy: y, r: 5, fill: CORAL }));
  svg.appendChild(el("text", { x: x0, y: y - 14, "text-anchor": "start", fill: INK, "font-size": 10, "font-family": "ui-monospace,monospace" }, String(min).slice(0, 10)));
  svg.appendChild(el("text", { x: x1, y: y - 14, "text-anchor": "end", fill: INK, "font-size": 10, "font-family": "ui-monospace,monospace" }, String(max).slice(0, 10)));
  svg.appendChild(el("text", { x: W / 2, y: y + 28, "text-anchor": "middle", fill: MUTED, "font-size": 10, "font-family": "ui-monospace,monospace" }, `${days} day(s)`));
  container.appendChild(svg);
}

// ---------------------------------------------------------------------------
// Length gauge: avg vs max character length.
// ---------------------------------------------------------------------------
export function renderLength(container, avgLength, maxLength, title = "Text length") {
  container.textContent = "";
  const W = 420, H = 110;
  const svg = makeSvg(W, H, title);
  const max = Math.max(maxLength || 0, avgLength || 0, 1);
  const x0 = 30, w = W - 60;
  const rows = [
    { label: "avg", value: avgLength || 0, color: LIME },
    { label: "max", value: maxLength || 0, color: BAR },
  ];
  rows.forEach((r, i) => {
    const y = 26 + i * 34;
    svg.appendChild(el("text", { x: x0, y: y + 11, fill: MUTED, "font-size": 10, "font-family": "ui-monospace,monospace" }, r.label));
    svg.appendChild(el("rect", { x: x0 + 34, y, width: w - 34, height: 14, fill: "#ffffff14", rx: 2 }));
    svg.appendChild(el("rect", { x: x0 + 34, y, width: Math.max(2, ((r.value / max) * (w - 34))), height: 14, fill: r.color, rx: 2 }));
    svg.appendChild(el("text", { x: x0 + 40 + ((r.value / max) * (w - 34)), y: y + 11, fill: INK, "font-size": 10, "font-family": "ui-monospace,monospace" }, fmt(r.value)));
  });
  container.appendChild(svg);
}

// ---------------------------------------------------------------------------
// Time series: points = [{ t (ms), v }], sorted by t. Downsamples to <= 800.
// ---------------------------------------------------------------------------
export function renderTimeseries(container, points, title = "Time series") {
  container.textContent = "";
  const W = 460, H = 220, P = { l: 48, r: 10, t: 12, b: 26 };
  const svg = makeSvg(W, H, title);
  const pts = (points || []).filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v));
  if (pts.length === 0) {
    svg.appendChild(el("text", { x: W / 2, y: H / 2, "text-anchor": "middle", fill: MUTED, "font-size": 11 }, "No data"));
    container.appendChild(svg);
    return;
  }
  const step = Math.max(1, Math.ceil(pts.length / 800));
  const sampled = pts.filter((_, i) => i % step === 0);
  const tMin = pts[0].t, tMax = pts[pts.length - 1].t;
  const vMin = Math.min(...pts.map((p) => p.v));
  const vMax = Math.max(...pts.map((p) => p.v));
  const vSpan = vMax - vMin || 1;
  const tSpan = tMax - tMin || 1;
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const X = (t) => P.l + ((t - tMin) / tSpan) * iw;
  const Y = (v) => P.t + ih - ((v - vMin) / vSpan) * ih;

  const yTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: fmtAxis(vMin + vSpan * f) }));
  const xTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: new Date(tMin + tSpan * f).toISOString().slice(0, 10) }));
  axes(svg, P.l, P.t, iw, ih, xTicks, yTicks);

  const d = sampled.map((p, i) => `${i === 0 ? "M" : "L"}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ");
  svg.appendChild(el("path", { d, fill: "none", stroke: LIME, "stroke-width": 1.6, "stroke-linejoin": "round" }));
  container.appendChild(svg);
}

// ---------------------------------------------------------------------------
// Scatter: points = [{ x, y }]. Downsamples to <= 1500.
// ---------------------------------------------------------------------------
export function renderScatter(container, points, title = "Scatter plot") {
  container.textContent = "";
  const W = 460, H = 240, P = { l: 48, r: 10, t: 12, b: 26 };
  const svg = makeSvg(W, H, title);
  const pts = (points || []).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (pts.length === 0) {
    svg.appendChild(el("text", { x: W / 2, y: H / 2, "text-anchor": "middle", fill: MUTED, "font-size": 11 }, "No data"));
    container.appendChild(svg);
    return;
  }
  const step = Math.max(1, Math.ceil(pts.length / 1500));
  const sampled = pts.filter((_, i) => i % step === 0);
  const xMin = Math.min(...pts.map((p) => p.x)), xMax = Math.max(...pts.map((p) => p.x));
  const yMin = Math.min(...pts.map((p) => p.y)), yMax = Math.max(...pts.map((p) => p.y));
  const xSpan = xMax - xMin || 1, ySpan = yMax - yMin || 1;
  const iw = W - P.l - P.r, ih = H - P.t - P.b;
  const X = (v) => P.l + ((v - xMin) / xSpan) * iw;
  const Y = (v) => P.t + ih - ((v - yMin) / ySpan) * ih;

  const yTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: fmtAxis(yMin + ySpan * f) }));
  const xTicks = [0, 0.5, 1].map((f) => ({ frac: f, label: fmtAxis(xMin + xSpan * f) }));
  axes(svg, P.l, P.t, iw, ih, xTicks, yTicks);

  const g = el("g", { fill: BAR, opacity: 0.75 });
  for (const p of sampled) {
    const c = el("circle", { cx: X(p.x), cy: Y(p.y), r: 2.2 });
    c.appendChild(el("title", {}, `${fmt(p.x)}, ${fmt(p.y)}`));
    g.appendChild(c);
  }
  svg.appendChild(g);
  container.appendChild(svg);
}

// Dispatch a recommendation to the right renderer.
export function renderChart(container, rec, analysis) {
  const byName = (name) => (analysis.profiles || []).find((p) => p.name === name);
  switch (rec.chart) {
    case "histogram":
      return renderHistogram(container, rec.data.bins, rec.title);
    case "boxplot":
      return renderBoxplot(container, rec.data.stats, rec.title);
    case "barchart":
      return renderBarChart(container, rec.data.items, rec.title);
    case "timeline":
      return renderTimeline(container, rec.data.min, rec.data.max, rec.title);
    case "length":
      return renderLength(container, rec.data.avgLength, rec.data.maxLength, rec.title);
    case "timeseries": {
      const tp = byName(rec.xField);
      const vp = byName(rec.yField);
      if (!tp || !vp) return renderTimeseries(container, [], rec.title);
      const points = tp.parsed.map((t, i) => ({ t, v: vp.parsed[i] })).filter((p) => p.t != null && p.v != null);
      points.sort((a, b) => a.t - b.t);
      return renderTimeseries(container, points, rec.title);
    }
    case "scatter": {
      const xp = byName(rec.xField);
      const yp = byName(rec.yField);
      if (!xp || !yp) return renderScatter(container, [], rec.title);
      const points = xp.parsed.map((x, i) => ({ x, y: yp.parsed[i] })).filter((p) => p.x != null && p.y != null);
      return renderScatter(container, points, rec.title);
    }
    default:
      container.textContent = "";
      container.textContent = `Unsupported chart: ${rec.chart}`;
  }
}
