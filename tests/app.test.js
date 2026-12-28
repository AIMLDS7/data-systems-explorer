const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const script = fs.readFileSync(path.join(root, "app.js"), "utf8");
const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
const workflow = fs.readFileSync(path.join(root, ".github", "workflows", "pages.yml"), "utf8");
const feedbackTemplate = fs.readFileSync(path.join(root, ".github", "ISSUE_TEMPLATE", "learner-feedback.yml"), "utf8");
const architectureGuide = fs.readFileSync(path.join(root, "docs", "data-platform-architecture.md"), "utf8");

function element(dataset = {}) {
  const classes = new Set();
  const attributes = {};
  const listeners = {};
  const nestedIcon = { textContent: "" };
  let text = "";
  return {
    dataset, attributes, listeners, hidden: false, innerHTML: "", tabIndex: 0, value: "", style: {}, children: [],
    get textContent() { return text; },
    set textContent(value) { text = String(value); this.children = []; },
    appendChild(child) { this.children.push(child); return child; },
    replaceChildren(...nodes) { this.children = nodes; text = ""; },
    classList: {
      toggle(name, force) {
        const enabled = force === undefined ? !classes.has(name) : force;
        if (enabled) classes.add(name); else classes.delete(name);
        return enabled;
      },
      contains(name) { return classes.has(name); }
    },
    addEventListener(name, callback) { listeners[name] = callback; },
    setAttribute(name, value) { attributes[name] = value; },
    getAttribute(name) { return attributes[name] ?? null; },
    querySelector() { return nestedIcon; },
    focus() { this.focused = true; },
    fire(name, event = {}) { assert.ok(listeners[name], "expected " + name + " listener"); return listeners[name]({ target: this, ...event }); }
  };
}

const cards = [
  element({ type: "relational", group: "model" }),
  element({ type: "document", group: "model" }),
  element({ type: "vector", group: "special" })
];
const filters = [element({ filter: "all" }), element({ filter: "model" }), element({ filter: "special" })];
const tabs = ["relational", "document", "keyvalue", "graph", "vector"].map(shape => element({ shape }));
const stackToggles = ["catalog", "cart", "meaning", "relations", "metrics", "reports"].map(stack => element({ stack }));
const layerCards = ["asset", "ingest", "transform", "store", "compute", "serve"].map(layer => element({ layer }));
const reserveTabs = ["fcr", "afrr"].map(reserve => element({ reserve }));
reserveTabs[0].id = "tab-fcr";
reserveTabs[1].id = "tab-afrr";
const mobileLinks = [element(), element()];
const menu = element();
menu.setAttribute("aria-expanded", "false");
const mobile = element();
mobile.hidden = true;
mobile.querySelectorAll = () => mobileLinks;

const selectors = {
  ".type": cards,
  ".filters button": filters,
  ".tabs button": tabs,
  ".stack-toggle": stackToggles,
  ".layer-card": layerCards,
  ".reserve-tab": reserveTabs
};
const ids = {};
[
  "detail-no", "detail-title", "detail-summary", "detail-example", "detail-fit", "detail-tags", "detail-tradeoff",
  "shape-label", "shape-title", "shape-copy", "shape-question", "preview-label", "preview-code",
  "need", "rec-no", "rec-icon", "rec-title", "rec-copy", "rec-example",
  "stack-count", "stack-nodes", "stack-rationale", "stack-warning",
  "layer-step", "layer-title", "layer-connection", "layer-input", "layer-work", "layer-output",
  "reserve-panel", "reserve-label", "reserve-title", "reserve-copy", "reserve-inputs", "reserve-stores", "reserve-handoff",
  "copy-shape", "layer-prev", "layer-next", "layer-position", "stack-complexity", "stack-meter", "stack-reset", "scroll-progress"
].forEach(id => { ids[id] = element(); });
ids.need.value = "orders";
const document = {
  querySelectorAll(selector) { return selectors[selector] || []; },
  querySelector(selector) { return selector === ".menu" ? menu : selector === ".mobile-nav" ? mobile : null; },
  getElementById(id) { assert.ok(ids[id], "missing element id " + id); return ids[id]; },
  createElement() { return element(); },
  createTextNode(value) { const node = element(); node.textContent = value; return node; }
};

// Rendered text of a node, including child nodes built with DOM APIs.
function textOf(node) {
  return [node.textContent, ...node.children.map(textOf)].join("");
}

vm.runInNewContext(script, { document, Array, String });

cards[1].fire("click");
assert.equal(ids["detail-title"].textContent, "Document database");
assert.equal(cards[1].getAttribute("aria-pressed"), "true");
assert.match(textOf(ids["detail-tags"]), /documents/);
console.log("PASS type card updates its detail panel");

filters[2].fire("click");
assert.equal(cards[0].hidden, true);
assert.equal(cards[2].hidden, false);
assert.equal(filters[2].getAttribute("aria-pressed"), "true");
assert.equal(cards[2].getAttribute("aria-pressed"), "true");
assert.equal(ids["detail-title"].textContent, "Vector database");
console.log("PASS type filters show the selected family");

tabs[4].fire("click");
assert.equal(ids["shape-title"].textContent, "Meaning becomes searchable numbers.");
assert.match(ids["preview-code"].textContent, /BK-07/);
tabs[4].fire("keydown", { key: "ArrowRight", preventDefault() {} });
assert.equal(tabs[0].focused, true);
console.log("PASS shape lab updates and supports arrow-key navigation");

ids.need.fire("change", { target: { value: "meaning" } });
assert.equal(ids["rec-title"].textContent, "Vector database");
assert.match(ids["rec-example"].textContent, /pgvector/);
console.log("PASS use-case chooser returns the expected database pattern");

stackToggles[1].fire("click");
assert.equal(ids["stack-count"].textContent, "1 ADDED");
assert.match(textOf(ids["stack-nodes"]), /Redis/);
assert.match(textOf(ids["stack-rationale"]), /durable source/);
stackToggles[4].fire("click");
stackToggles[5].fire("click");
assert.match(ids["stack-warning"].textContent, /operational complexity/);
console.log("PASS stack builder reflects selections and increasing complexity");

menu.fire("click");
assert.equal(mobile.hidden, false);
assert.equal(menu.getAttribute("aria-expanded"), "true");
mobileLinks[0].fire("click");
assert.equal(mobile.hidden, true);
assert.equal(menu.getAttribute("aria-expanded"), "false");
console.log("PASS mobile navigation opens and closes");

layerCards[4].fire("click");
assert.equal(ids["layer-title"].textContent, "Analyze + forecast");
assert.match(ids["layer-work"].textContent, /PyPSA scenarios/);
assert.match(ids["layer-output"].textContent, /Show \+ explain/);
assert.equal(layerCards[4].getAttribute("aria-pressed"), "true");
assert.equal(layerCards[0].getAttribute("aria-pressed"), "false");
layerCards[5].fire("keydown", { key: "Enter", preventDefault() {} });
assert.equal(ids["layer-title"].textContent, "Show + act");
assert.equal(layerCards[5].getAttribute("aria-pressed"), "true");
console.log("PASS data layer explorer traces inputs, work, and output connections");

reserveTabs[1].fire("click");
assert.equal(ids["reserve-title"].textContent, "Restore frequency and area balance.");
assert.match(ids["reserve-inputs"].textContent, /Activation signal/);
assert.match(ids["reserve-stores"].textContent, /settlement/);
assert.equal(ids["reserve-panel"].getAttribute("aria-labelledby"), "tab-afrr");
assert.equal(reserveTabs[1].getAttribute("aria-selected"), "true");
reserveTabs[1].fire("keydown", { key: "ArrowLeft", preventDefault() {} });
assert.equal(reserveTabs[0].focused, true);
assert.equal(ids["reserve-title"].textContent, "Contain the frequency change.");
console.log("PASS FCR and aFRR explorer updates reserve-specific data paths and supports keyboard navigation");

const idsInMarkup = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(idsInMarkup.length, new Set(idsInMarkup).size, "HTML ids should be unique");
for (const [, target] of html.matchAll(/href="#([^"]+)"/g)) {
  assert.ok(idsInMarkup.includes(target), "missing in-page target #" + target);
}
assert.match(html, /aria-label="Filter types"/);
assert.match(html, /<label for="need">/);
assert.match(html, /role="tablist"/);
assert.match(html, /aria-controls="mobile-nav"/);
assert.match(html, /id="layers"/);
assert.match(html, /href="#layers"/);
assert.match(html, /href="#energy"/);
assert.match(html, /href="#cloud"/);
assert.match(html, /Google Cloud, AWS, and Microsoft Azure/);
assert.match(html, /FCR and aFRR have different data paths/);
assert.match(html, /grid import\/export/);
assert.match(html, /TwinEU · WP3/);
assert.match(html, /OSMOSE · WP3/);
assert.match(html, /positive MW means export to the grid/);
assert.match(html, /role="tablist" aria-label="Explore reserve products"/);
assert.match(html, /role="group" aria-label="Select a data platform layer"/);
assert.match(html, /data-layer="asset" role="button" tabindex="0"/);
assert.match(html, /aria-live="polite" aria-atomic="true"/);
assert.match(html, /ChatGPT-style language models/);
assert.match(html, /TRANSFORMER \/ MODEL/);
assert.match(html, /RAG \/ OPTIONAL CONTEXT/);
assert.match(html, /Google Cloud example/);
assert.match(html, /AWS example/);
assert.match(html, /Azure example/);
assert.match(html, /Amazon Bedrock/);
assert.match(html, /Microsoft Foundry Models/);
assert.match(architectureGuide, /event_time/);
assert.match(architectureGuide, /p95\/p99/);
assert.match(architectureGuide, /PyPSA/);
assert.match(architectureGuide, /time to first token/);
assert.match(architectureGuide, /vector database/);
assert.match(architectureGuide, /Amazon Bedrock/);
assert.match(architectureGuide, /FCR\/aFRR/);
assert.match(architectureGuide, /generic pattern, not a claim that every operator uses the same design/);
assert.match(architectureGuide, /TwinEU WP3/);
assert.match(architectureGuide, /OSMOSE WP3/);
assert.match(architectureGuide, /Kinesis Data Streams/);
assert.match(architectureGuide, /Pub\/Sub/);
assert.match(architectureGuide, /Event Hubs/);
assert.match(css, /@media\(max-width:680px\)/);
assert.match(css, /prefers-reduced-motion:reduce/);
assert.match(workflow, /branches:\s*- main/);
assert.match(workflow, /pages:\s*write/);
assert.match(workflow, /id-token:\s*write/);
assert.match(workflow, /actions\/deploy-pages@v5/);
assert.match(feedbackTemplate, /name: Learner feedback/);
const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const openTags = [];
for (const token of html.match(/<\/?[a-z][^>]*>/gi) || []) {
  const closing = token.startsWith("</");
  const name = token.match(/^<\/?([a-z0-9-]+)/i)[1].toLowerCase();
  if (closing) assert.equal(openTags.pop(), name, "HTML closing tag should match " + name);
  else if (!voidTags.has(name) && !token.endsWith("/>")) openTags.push(name);
}
assert.deepEqual(openTags, [], "HTML tags should close");
console.log("PASS page ids, anchor targets, control labels, and responsive/reduced-motion styles");

function luminance(hex) {
  const channels = hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrast(first, second) {
  const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
for (const [foreground, background] of [
  ["#17232e", "#f5f4ee"],
  ["#59666e", "#f5f4ee"],
  ["#59666e", "#fafaf6"],
  ["#59666e", "#eceee8"],
  ["#59666e", "#e9ebe5"],
  ["#59666e", "#f4f5ef"],
  ["#59666e", "#e7e9e1"],
  ["#a34a34", "#f5f4ee"],
  ["#8997a2", "#111b27"],
  ["#17232e", "#cafa72"],
  ["#b9c3cb", "#111b27"]
]) {
  assert.ok(contrast(foreground, background) >= 4.5, "contrast below WCAG AA: " + foreground + " on " + background);
}
console.log("PASS core text palette meets WCAG AA contrast");

