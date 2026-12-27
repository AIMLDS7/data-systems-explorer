(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Data: one source of truth for every interactive panel.
  // Each entry is [number, title, summary, example, fit, tags, trade-off].
  // ---------------------------------------------------------------------------
  const notes = {
    relational: ["01", "Relational database", "Keeps structured records in tables. Keys connect rows, and SQL helps you query across those relationships.", "Store customers, orders, and payments where relationships and reliable transactions matter.", "You need clear relationships, constraints, joins, and multi-step transactions.", ["tables", "SQL", "transactions"], "Trade-off: schema changes need care, and very high write volume may need sharding or a specialist store."],
    document: ["02", "Document database", "Stores flexible records as documents, often shaped like the JSON objects used by an app.", "Store book listings where categories have different details, such as dimensions or edition notes.", "Records vary in shape or are commonly read as one nested item.", ["documents", "flexible fields", "JSON"], "Trade-off: joins and cross-document queries are weaker, so keep shared rules in the app."],
    keyvalue: ["03", "Key-value database", "Stores a value behind a unique key so the app can look it up directly.", "Keep a shopper's active cart or session under a customer or session key.", "The app knows the key and needs a quick read or update.", ["key lookup", "cache", "sessions"], "Trade-off: no rich querying — you must know the key, and the value is opaque to the store."],
    widecolumn: ["04", "Wide-column database", "Groups data by partition and column family across a distributed cluster.", "Record high-volume shopping events across many customers and time ranges.", "You need distributed scale and can design around the queries you know in advance.", ["distributed", "write-heavy", "partitions"], "Trade-off: you design for known queries up front; ad-hoc questions are hard."],
    graph: ["05", "Graph database", "Stores entities as nodes and the connections between them as edges.", "Follow links between readers, books, authors, and shared interests.", "The paths and relationships between records are central to the questions.", ["nodes", "relationships", "traversal"], "Trade-off: best for relationship questions; simple lookups can be overkill."],
    timeseries: ["06", "Time-series database", "Organizes measurements and events around their timestamps.", "Track stock levels, page activity, or service metrics over time.", "Most questions summarize values by time range and interval.", ["timestamps", "metrics", "history"], "Trade-off: specialized for time queries; not a general replacement for relational data."],
    vector: ["07", "Vector database", "Indexes numeric embeddings so an app can retrieve items similar in meaning or content.", "Find books related to a shopper's description, even when the words differ.", "You need similarity search over text, images, audio, or other embedded data.", ["embeddings", "similarity", "AI search"], "Trade-off: results are approximate and depend on embedding quality — always verify."],
    analytics: ["08", "Analytical database", "Optimizes scans and aggregations across large datasets, often using column-oriented storage.", "Summarize sales by month, author, region, or product category.", "You run large reports over many records rather than updating one order at a time.", ["OLAP", "aggregations", "columnar"], "Trade-off: optimized for reads and scans, not for frequent single-row updates."],
    search: ["09", "Search database", "Builds indexes for matching words, filtering fields, and ranking relevant text results.", "Search book descriptions and reviews with partial words and relevance ranking.", "Full-text search and relevance are important features of the app.", ["full text", "ranking", "index"], "Trade-off: an extra index to keep in sync with the primary data."],
  };

  const shapes = {
    relational: ["RELATIONAL · ROWS AND COLUMNS", "A book is a row in a table.", "Each book has predictable fields. A separate author table can connect through an ID.", "Which books cost less than $20?", "books table · DATA SHAPE", "book_id | title          | price\n-------- | -------------- | -----\nBK-07   | Quiet Systems  | 18.00\nBK-12   | Small Worlds   | 24.00\n\n-- author_id connects to authors"],
    document: ["DOCUMENT · NESTED RECORD", "A book can be one document.", "Related details can live together in a JSON-like record. Fields may vary between documents.", "Show the complete listing for BK-07.", "book document · DATA SHAPE", '{\n  "id": "BK-07",\n  "title": "Quiet Systems",\n  "author": { "name": "A. Rivera" },\n  "tags": ["design", "systems"]\n}'],
    keyvalue: ["KEY-VALUE · DIRECT LOOKUP", "A key points to a value.", "The app looks up a known key, such as a customer's current cart, and gets its stored value.", "What is in this shopper's cart?", "cart cache · DATA SHAPE", "cart:shopper-42\n→ [{book: BK-07, qty: 1},\n   {book: BK-12, qty: 2}]\n\nGET cart:shopper-42"],
    graph: ["GRAPH · NODES AND EDGES", "Connections are stored directly.", "Books, authors, and readers are nodes. Edges name the relationships between them.", "Which books do similar readers like?", "relationship map · DATA SHAPE", "(Reader: Sam) ──LIKES──▶ (Book: Quiet Systems)\n(Reader: Sam) ──FOLLOWS─▶ (Author: A. Rivera)\n(Reader: Lee) ──LIKES──▶ (Book: Quiet Systems)\n\nFollow connected paths to find suggestions."],
    vector: ["VECTOR · SIMILARITY SEARCH", "Meaning becomes searchable numbers.", "An embedding represents content as a vector. Similar vectors can point to related descriptions even when wording differs.", "Find books about calm, reliable software design.", "embedding index · DATA SHAPE", "BK-07  [0.12, -0.44, 0.81, ...]\nBK-12  [0.77,  0.03, -0.19, ...]\n\nCompare a query vector to find nearby items."],
  };

  const choices = {
    orders: ["01 — 09", "▦", "Relational database", "Use PostgreSQL to keep order records connected and apply transaction rules.", "PostgreSQL · MySQL"],
    catalog: ["02 — 09", "{ }", "Document database", "Use MongoDB when book listings have flexible, nested details that vary by category.", "MongoDB · CouchDB"],
    cache: ["03 — 09", "⌘", "Key-value database", "Use Redis for a fast lookup of a cart by a known shopper or session key.", "Redis · DynamoDB"],
    relationships: ["05 — 09", "●—●", "Graph database", "Use a graph model when recommendations depend on paths between readers, books, and interests.", "Neo4j · Amazon Neptune"],
    metrics: ["06 — 09", "⌁", "Time-series database", "Use a time-oriented store to group inventory measurements by time range and interval.", "InfluxDB · TimescaleDB"],
    meaning: ["07 — 09", "⠿", "Vector database", "Store embeddings and retrieve book descriptions that are close in meaning to a query.", "Milvus · Qdrant · pgvector"],
    reports: ["08 — 09", "▥", "Analytical database", "Use an OLAP system for large scans and sales summaries across many records.", "ClickHouse · BigQuery"],
    text: ["09 — 09", "⌕", "Search database", "Use a search index for full-text matching, filters, and relevance-ranked results.", "OpenSearch · Elasticsearch"],
    scale: ["04 — 09", "▤", "Wide-column database", "Consider Cassandra when the workload calls for distributed, high-volume writes and known query patterns.", "Cassandra · ScyllaDB"],
  };

  const layerDetails = {
    asset: ["01 / SOURCE → INGEST", "Asset + edge", "Measurements become versioned events the ingestion layer can receive.", "Readings from turbine, inverter, battery controller, and meter.", "Attach asset identity, units, source time, sequence, and quality. Buffer safely when the network is down.", "Versioned telemetry events → Connect + receive"],
    ingest: ["02 / INGEST → PREPARE", "Connect + receive", "A durable stream or landed file gives processors a stable handoff.", "Telemetry events, weather data, and market API or file updates.", "Authenticate sources, validate the envelope, keep offsets, and allow consumers to replay.", "Buffered event stream → Validate + transform"],
    transform: ["03 / PREPARE → STORE", "Validate + transform", "Clean, time-aligned events become trustworthy inputs for storage and analysis.", "Messages that may be duplicated, late, malformed, or in mixed units.", "Validate schema and units, deduplicate, mark quality, and calculate event-time windows.", "Validated telemetry + aggregates → Choose storage"],
    store: ["04 / STORE → COMPUTE", "Choose by workload", "Each prepared record is routed to a store that matches its access pattern.", "Validated events, raw source files, asset metadata, schedules, and run records.", "Keep replayable raw objects, time-series measurements, relational records, and curated analytical tables.", "Versioned history + linked records → Analyze + forecast"],
    compute: ["05 / COMPUTE → SERVE", "Analyze + forecast", "Queries and model runs turn curated history into metrics, scenarios, and forecasts.", "Curated telemetry, schedules, weather, feature definitions, and model versions.", "Run SQL, stream rules, PyPSA scenarios, or evaluated ML and Transformer models.", "Metrics + forecast + source lineage → Show + explain"],
    serve: ["06 / SERVE → PEOPLE", "Show + act", "An application presents results with freshness and source context, then records feedback.", "Metrics, forecasts, market context, and optional retrieved documents.", "Render dashboards or alerts; give an LLM permitted context; audit recommendations and actions.", "Operator view + sourced answer → Feedback to data owners"],
  };

  const reserveDetails = {
    fcr: { label: "FREQUENCY CONTAINMENT RESERVE", title: "Contain the frequency change.", copy: "After a system imbalance, qualified resources automatically change active power to help contain and stabilize frequency. The data story follows frequency, measured battery power, available reserve, state of charge, and equipment limits.", inputs: "Frequency + battery MW + state of charge + available headroom + timestamp + quality", stores: "Fast telemetry stream and time-series history; relational records for prequalification, availability, obligations, and audit.", handoff: "FREQUENCY / ASSET SIGNAL → LOCAL BATTERY CONTROL → METERED RESPONSE + HISTORY" },
    afrr: { label: "AUTOMATIC FREQUENCY RESTORATION RESERVE", title: "Restore frequency and area balance.", copy: "A control-area process sends an automatic activation signal to qualified resources. A battery follows its permitted setpoint so the system can restore frequency and scheduled balance, while helping replace previously activated containment reserve. Signal format and timings depend on the market.", inputs: "Activation signal + requested MW + battery MW + state of charge + limits + delivery interval", stores: "Ordered control events and time-series response; relational records for reserve capacity, bids, awards, activation, settlement, and audit.", handoff: "CONTROL-AREA SIGNAL → AUTHORIZED SITE EMS → METERED DELIVERY + SETTLEMENT" },
  };

  const stackNeeds = {
    catalog: { name: "Document store", engine: "MongoDB", data: "book variants", why: "Keep variable book details in documents; keep order and payment ownership in PostgreSQL." },
    cart: { name: "Key-value store", engine: "Redis", data: "cart + session", why: "Cache short-lived cart and session data; PostgreSQL remains the durable source for completed orders." },
    meaning: { name: "Vector search", engine: "Qdrant / pgvector", data: "semantic book search", why: "Embed descriptions and retrieve books by similarity. For a small first version, pgvector can keep vectors with relational data." },
    relations: { name: "Graph store", engine: "Neo4j", data: "reader connections", why: "Traverse reader, author, and book relationships for recommendations. Add this when relationship queries become a real feature." },
    metrics: { name: "Time-series", engine: "TimescaleDB", data: "inventory timeline", why: "Group timestamped stock observations by time range. Start with ordinary relational tables if the history is small." },
    reports: { name: "Columnar analytics", engine: "ClickHouse", data: "sales aggregates", why: "Scan and aggregate many sales records without putting heavy reporting work on the order-writing path." },
  };

  // ---------------------------------------------------------------------------
  // Helpers: every DOM touch is guarded so one missing node cannot break the rest.
  // ---------------------------------------------------------------------------
  function byId(id) {
    return document.getElementById(id);
  }

  function setText(id, value) {
    const el = byId(id);
    if (el) el.textContent = value;
  }

  function all(selector) {
    return Array.from(document.querySelectorAll(selector) || []);
  }

  function setTags(tags) {
    const el = byId("detail-tags");
    if (!el) return;
    el.textContent = "";
    if (typeof el.replaceChildren === "function") el.replaceChildren();
    tags.forEach((tag) => {
      const span = document.createElement("span");
      span.textContent = tag;
      el.appendChild(span);
    });
  }

  function setRationale(lead, body) {
    const el = byId("stack-rationale");
    if (!el) return;
    el.textContent = "";
    const bold = document.createElement("b");
    bold.textContent = lead;
    el.appendChild(bold);
    el.appendChild(document.createTextNode(" " + body));
  }

  function setStackNodes(needs) {
    const target = byId("stack-nodes");
    if (!target) return;
    target.textContent = "";
    if (typeof target.replaceChildren === "function") target.replaceChildren();
    if (needs.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-node";
      const plus = document.createElement("span");
      plus.textContent = "+";
      const hint = document.createElement("small");
      hint.textContent = "Choose a need to add a data store";
      empty.appendChild(plus);
      empty.appendChild(hint);
      target.appendChild(empty);
      return;
    }
    needs.forEach((item) => {
      const node = document.createElement("div");
      node.className = "extra-node";
      const small = document.createElement("small");
      small.textContent = item.name;
      const bold = document.createElement("b");
      bold.textContent = item.engine;
      const span = document.createElement("span");
      span.textContent = item.data;
      node.appendChild(small);
      node.appendChild(bold);
      node.appendChild(span);
      target.appendChild(node);
    });
  }

  // ---------------------------------------------------------------------------
  // 1. Database type cards + filters
  // ---------------------------------------------------------------------------
  function selectType(card) {
    if (!card || !card.dataset) return;
    const n = notes[card.dataset.type];
    if (!n) return;
    all(".type").forEach((item) => {
      const on = item === card;
      item.classList.toggle("selected", on);
      item.setAttribute("aria-pressed", String(on));
    });
    setText("detail-no", n[0]);
    setText("detail-title", n[1]);
    setText("detail-summary", n[2]);
    setText("detail-example", n[3]);
    setText("detail-fit", n[4]);
    setTags(n[5]);
    setText("detail-tradeoff", n[6] || "");
  }

  all(".type").forEach((card) => {
    card.addEventListener("click", () => selectType(card));
  });

  all(".filters button").forEach((button) => {
    button.addEventListener("click", () => {
      all(".filters button").forEach((item) => {
        const on = item === button;
        item.classList.toggle("active", on);
        item.setAttribute("aria-pressed", String(on));
      });
      const filter = button.dataset ? button.dataset.filter : "all";
      all(".type").forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.group !== filter;
      });
      const visible = all(".type").filter((card) => !card.hidden);
      if (visible.length && !visible.some((card) => card.classList.contains("selected"))) {
        selectType(visible[0]);
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 2. Shape lab tabs (Arrow keys + Home/End, per APG tab pattern)
  // ---------------------------------------------------------------------------
  function showShape(key) {
    const s = shapes[key];
    if (!s) return;
    all(".tabs button").forEach((tab) => {
      const on = tab.dataset.shape === key;
      tab.classList.toggle("on", on);
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    setText("shape-label", s[0]);
    setText("shape-title", s[1]);
    setText("shape-copy", s[2]);
    setText("shape-question", s[3]);
    setText("preview-label", s[4]);
    setText("preview-code", s[5]);
  }

  function wireTablist(selector, onSelect) {
    const tabs = all(selector);
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => onSelect(tab.dataset ? tab.dataset.shape || tab.dataset.reserve : ""));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        else return;
        event.preventDefault();
        const next = tabs[nextIndex];
        onSelect(next.dataset ? next.dataset.shape || next.dataset.reserve : "");
        if (typeof next.focus === "function") next.focus();
      });
    });
  }

  wireTablist(".tabs button", showShape);

  // Copy the shape preview to the clipboard (progressive enhancement).
  const copyButton = byId("copy-shape");
  if (copyButton) {
    copyButton.addEventListener("click", () => {
      const code = byId("preview-code");
      const text = code ? code.textContent : "";
      const done = () => {
        copyButton.textContent = "Copied ✓";
        setTimeout(() => { copyButton.textContent = "Copy example"; }, 1600);
      };
      if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, () => { copyButton.textContent = "Copy failed"; });
      } else if (code && typeof code.select === "function") {
        copyButton.textContent = "Select + copy manually";
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 3. Use-case chooser
  // ---------------------------------------------------------------------------
  function showChoice(value) {
    const r = choices[value];
    if (!r) return;
    setText("rec-no", r[0]);
    setText("rec-icon", r[1]);
    setText("rec-title", r[2]);
    setText("rec-copy", r[3]);
    setText("rec-example", r[4]);
  }

  const needSelect = byId("need");
  if (needSelect) {
    needSelect.addEventListener("change", (event) => {
      const value = event.target ? event.target.value : needSelect.value;
      showChoice(value);
    });
  }

  // ---------------------------------------------------------------------------
  // 4. Mobile navigation (Escape to close, focus back to the toggle)
  // ---------------------------------------------------------------------------
  const menu = document.querySelector(".menu");
  const mobile = document.querySelector(".mobile-nav");

  function setMenu(open) {
    if (!menu || !mobile) return;
    menu.setAttribute("aria-expanded", String(open));
    mobile.hidden = !open;
  }

  if (menu && mobile) {
    menu.addEventListener("click", () => {
      const open = menu.getAttribute("aria-expanded") !== "true";
      setMenu(open);
      if (open) {
        const firstLink = mobile.querySelector ? mobile.querySelector("a") : null;
        if (firstLink && typeof firstLink.focus === "function") firstLink.focus();
      }
    });
    mobile.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        setMenu(false);
        if (typeof menu.focus === "function") menu.focus();
      });
    });
    if (typeof document.addEventListener === "function") {
      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && mobile.hidden === false) {
          setMenu(false);
          if (typeof menu.focus === "function") menu.focus();
        }
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Data-layer explorer (+ prev/next)
  // ---------------------------------------------------------------------------
  function selectLayer(button) {
    if (!button || !button.dataset) return;
    const d = layerDetails[button.dataset.layer];
    if (!d) return;
    all(".layer-card").forEach((item) => {
      const on = item === button;
      item.classList.toggle("selected", on);
      item.setAttribute("aria-pressed", String(on));
    });
    setText("layer-step", d[0]);
    setText("layer-title", d[1]);
    setText("layer-connection", d[2]);
    setText("layer-input", d[3]);
    setText("layer-work", d[4]);
    setText("layer-output", d[5]);
    // Keep the inspector's step counter in sync for the prev/next controls.
    const position = all(".layer-card").indexOf(button);
    setText("layer-position", position >= 0 ? String(position + 1) + " of 6" : "");
  }

  all(".layer-card").forEach((button) => {
    button.addEventListener("click", () => selectLayer(button));
    // role="button" cards need Enter/Space to activate, like native buttons.
    button.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectLayer(button);
      }
    });
  });

  function stepLayer(delta) {
    const cards = all(".layer-card");
    if (!cards.length) return;
    const current = cards.findIndex((card) => card.classList.contains("selected"));
    const next = cards[(current + delta + cards.length) % cards.length];
    selectLayer(next);
    if (next && typeof next.focus === "function") next.focus();
  }

  const layerPrev = byId("layer-prev");
  if (layerPrev) layerPrev.addEventListener("click", () => stepLayer(-1));
  const layerNext = byId("layer-next");
  if (layerNext) layerNext.addEventListener("click", () => stepLayer(1));

  // ---------------------------------------------------------------------------
  // 6. FCR / aFRR reserve explorer
  // ---------------------------------------------------------------------------
  function selectReserve(tab) {
    if (!tab || !tab.dataset) return;
    const d = reserveDetails[tab.dataset.reserve];
    if (!d) return;
    const tabs = all(".reserve-tab");
    tabs.forEach((item) => {
      const on = item === tab;
      item.classList.toggle("selected", on);
      item.setAttribute("aria-selected", String(on));
      item.tabIndex = on ? 0 : -1;
    });
    const panel = byId("reserve-panel");
    if (panel && tab.id) panel.setAttribute("aria-labelledby", tab.id);
    setText("reserve-label", d.label);
    setText("reserve-title", d.title);
    setText("reserve-copy", d.copy);
    setText("reserve-inputs", d.inputs);
    setText("reserve-stores", d.stores);
    const handoff = byId("reserve-handoff");
    if (handoff) {
      handoff.textContent = "";
      d.handoff.split(" → ").forEach((part, i, parts) => {
        const step = document.createElement("b");
        step.textContent = part;
        handoff.appendChild(step);
        if (i < parts.length - 1) {
          const arrow = document.createElement("i");
          arrow.setAttribute("aria-hidden", "true");
          arrow.textContent = "→";
          handoff.appendChild(arrow);
        }
      });
    }
  }

  // Reserve tabs need their own wiring (different dataset key + selector).
  all(".reserve-tab").forEach((tab, index, tabs) => {
    tab.addEventListener("click", () => selectReserve(tab));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;
      event.preventDefault();
      const next = tabs[nextIndex];
      selectReserve(next);
      if (typeof next.focus === "function") next.focus();
    });
  });

  // ---------------------------------------------------------------------------
  // 7. Stack builder (+ reset + complexity meter)
  // ---------------------------------------------------------------------------
  function complexityLabel(count) {
    if (count === 0) return "Starting point";
    if (count < 3) return "Growing";
    if (count < 5) return "Complex";
    return "Very complex";
  }

  function renderStack() {
    const selected = all(".stack-toggle").filter(
      (button) => button.getAttribute("aria-pressed") === "true"
    );
    setText("stack-count", selected.length + " ADDED");
    setText("stack-complexity", complexityLabel(selected.length));
    const meter = byId("stack-meter");
    if (meter) {
      meter.style.width = Math.min(100, selected.length * 20) + "%";
      meter.dataset.level = selected.length < 3 ? "low" : selected.length < 5 ? "medium" : "high";
    }
    if (selected.length === 0) {
      setStackNodes([]);
      setRationale("Why start here?", "Orders and customer records have clear relationships and need reliable transactions. One relational database is enough for the first version.");
      setText("stack-warning", "Start with one database. Extra stores add synchronization and operational work.");
      return;
    }
    const needs = selected
      .map((button) => stackNeeds[button.dataset.stack])
      .filter(Boolean);
    setStackNodes(needs);
    setRationale("What this stack does:", needs.map((item) => item.why).join(" "));
    setText(
      "stack-warning",
      selected.length < 3
        ? "Keep each store's data ownership clear. Add sync, backup, and failure handling when a second system is introduced."
        : "This stack adds operational complexity. Document data ownership, sync delays, backups, monitoring, and recovery before shipping."
    );
  }

  all(".stack-toggle").forEach((button) => {
    button.addEventListener("click", () => {
      const pressed = button.getAttribute("aria-pressed") === "true";
      button.setAttribute("aria-pressed", String(!pressed));
      const icon = button.querySelector ? button.querySelector("i") : null;
      if (icon) icon.textContent = pressed ? "+" : "✓";
      renderStack();
    });
  });

  const stackReset = byId("stack-reset");
  if (stackReset) {
    stackReset.addEventListener("click", () => {
      all(".stack-toggle").forEach((button) => {
        button.setAttribute("aria-pressed", "false");
        const icon = button.querySelector ? button.querySelector("i") : null;
        if (icon) icon.textContent = "+";
      });
      renderStack();
    });
  }

  // ---------------------------------------------------------------------------
  // 8. Scroll progress + active nav highlighting (progressive enhancement)
  // ---------------------------------------------------------------------------
  const progressBar = byId("scroll-progress");
  if (progressBar && typeof window !== "undefined" && typeof window.addEventListener === "function") {
    const updateProgress = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const ratio = max > 0 ? (window.scrollY || 0) / max : 0;
      progressBar.style.width = Math.round(ratio * 100) + "%";
    };
    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
  }

  // ---------------------------------------------------------------------------
  // Initial render: sync every panel from its data (fixes HTML/JS drift).
  // ---------------------------------------------------------------------------
  const initiallySelectedType = all(".type").find((card) => card.classList.contains("selected"));
  if (initiallySelectedType) selectType(initiallySelectedType);
  showShape("relational");
  if (needSelect) showChoice(needSelect.value || "orders");
  const initiallySelectedLayer = all(".layer-card").find((card) => card.classList.contains("selected"));
  if (initiallySelectedLayer) selectLayer(initiallySelectedLayer);
  const initiallySelectedReserve = all(".reserve-tab").find((tab) => tab.classList.contains("selected"));
  if (initiallySelectedReserve) selectReserve(initiallySelectedReserve);
  renderStack();
})();
