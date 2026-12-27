const notes={
 relational:["01","Relational database","Keeps structured records in tables. Keys connect rows, and SQL helps you query across those relationships.","Store customers, orders, and payments where relationships and reliable transactions matter.","You need clear relationships, constraints, joins, and multi-step transactions.",["tables","SQL","transactions"]],
 document:["02","Document database","Stores flexible records as documents, often shaped like the JSON objects used by an app.","Store book listings where categories have different details, such as dimensions or edition notes.","Records vary in shape or are commonly read as one nested item.",["documents","flexible fields","JSON"]],
 keyvalue:["03","Key-value database","Stores a value behind a unique key so the app can look it up directly.","Keep a shopper’s active cart or session under a customer or session key.","The app knows the key and needs a quick read or update.",["key lookup","cache","sessions"]],
 widecolumn:["04","Wide-column database","Groups data by partition and column family across a distributed cluster.","Record high-volume shopping events across many customers and time ranges.","You need distributed scale and can design around the queries you know in advance.",["distributed","write-heavy","partitions"]],
 graph:["05","Graph database","Stores entities as nodes and the connections between them as edges.","Follow links between readers, books, authors, and shared interests.","The paths and relationships between records are central to the questions.",["nodes","relationships","traversal"]],
 timeseries:["06","Time-series database","Organizes measurements and events around their timestamps.","Track stock levels, page activity, or service metrics over time.","Most questions summarize values by time range and interval.",["timestamps","metrics","history"]],
 vector:["07","Vector database","Indexes numeric embeddings so an app can retrieve items similar in meaning or content.","Find books related to a shopper’s description, even when the words differ.","You need similarity search over text, images, audio, or other embedded data.",["embeddings","similarity","AI search"]],
 analytics:["08","Analytical database","Optimizes scans and aggregations across large datasets, often using column-oriented storage.","Summarize sales by month, author, region, or product category.","You run large reports over many records rather than updating one order at a time.",["OLAP","aggregations","columnar"]],
 search:["09","Search database","Builds indexes for matching words, filtering fields, and ranking relevant text results.","Search book descriptions and reviews with partial words and relevance ranking.","Full-text search and relevance are important features of the app.",["full text","ranking","index"]]
};
function selectType(card){
 document.querySelectorAll(".type").forEach(item=>{const on=item===card;item.classList.toggle("selected",on);item.setAttribute("aria-pressed",String(on));});
 const n=notes[card.dataset.type];
 document.getElementById("detail-no").textContent=n[0];
 document.getElementById("detail-title").textContent=n[1];
 document.getElementById("detail-summary").textContent=n[2];
 document.getElementById("detail-example").textContent=n[3];
 document.getElementById("detail-fit").textContent=n[4];
 document.getElementById("detail-tags").innerHTML=n[5].map(x=>"<span>"+x+"</span>").join("");
}
document.querySelectorAll(".type").forEach(card=>card.addEventListener("click",()=>selectType(card)));
document.querySelectorAll(".filters button").forEach(button=>button.addEventListener("click",()=>{
 document.querySelectorAll(".filters button").forEach(item=>{const on=item===button;item.classList.toggle("active",on);item.setAttribute("aria-pressed",String(on));});
 document.querySelectorAll(".type").forEach(card=>card.hidden=button.dataset.filter!=="all"&&card.dataset.group!==button.dataset.filter);
 const visible=Array.from(document.querySelectorAll(".type")).filter(card=>!card.hidden);
 if(visible.length&&!visible.some(card=>card.classList.contains("selected")))selectType(visible[0]);
}));
const shapes={
 relational:["RELATIONAL · ROWS AND COLUMNS","A book is a row in a table.","Each book has predictable fields. A separate author table can connect through an ID.","Which books cost less than $20?","books table · DATA SHAPE","book_id | title          | price\n-------- | -------------- | -----\nBK-07   | Quiet Systems  | 18.00\nBK-12   | Small Worlds   | 24.00\n\n-- author_id connects to authors"],
 document:["DOCUMENT · NESTED RECORD","A book can be one document.","Related details can live together in a JSON-like record. Fields may vary between documents.","Show the complete listing for BK-07.","book document · DATA SHAPE",'{\n  "id": "BK-07",\n  "title": "Quiet Systems",\n  "author": { "name": "A. Rivera" },\n  "tags": ["design", "systems"]\n}'],
 keyvalue:["KEY-VALUE · DIRECT LOOKUP","A key points to a value.","The app looks up a known key, such as a customer’s current cart, and gets its stored value.","What is in this shopper’s cart?","cart cache · DATA SHAPE","cart:shopper-42\n→ [{book: BK-07, qty: 1},\n   {book: BK-12, qty: 2}]\n\nGET cart:shopper-42"],
 graph:["GRAPH · NODES AND EDGES","Connections are stored directly.","Books, authors, and readers are nodes. Edges name the relationships between them.","Which books do similar readers like?","relationship map · DATA SHAPE","(Reader: Sam) ──LIKES──▶ (Book: Quiet Systems)\n(Reader: Sam) ──FOLLOWS─▶ (Author: A. Rivera)\n(Reader: Lee) ──LIKES──▶ (Book: Quiet Systems)\n\nFollow connected paths to find suggestions."],
 vector:["VECTOR · SIMILARITY SEARCH","Meaning becomes searchable numbers.","An embedding represents content as a vector. Similar vectors can point to related descriptions even when wording differs.","Find books about calm, reliable software design.","embedding index · DATA SHAPE","BK-07  [0.12, -0.44, 0.81, ...]\nBK-12  [0.77,  0.03, -0.19, ...]\n\nCompare a query vector to find nearby items."]
};
function showShape(key){const s=shapes[key];document.querySelectorAll(".tabs button").forEach(tab=>{const on=tab.dataset.shape===key;tab.classList.toggle("on",on);tab.setAttribute("aria-selected",String(on));tab.tabIndex=on?0:-1;});document.getElementById("shape-label").textContent=s[0];document.getElementById("shape-title").textContent=s[1];document.getElementById("shape-copy").textContent=s[2];document.getElementById("shape-question").textContent=s[3];document.getElementById("preview-label").textContent=s[4];document.getElementById("preview-code").textContent=s[5];}
document.querySelectorAll(".tabs button").forEach((tab,index,tabs)=>{tab.addEventListener("click",()=>showShape(tab.dataset.shape));tab.addEventListener("keydown",event=>{if(event.key!=="ArrowRight"&&event.key!=="ArrowLeft")return;event.preventDefault();const step=event.key==="ArrowRight"?1:-1;const next=tabs[(index+step+tabs.length)%tabs.length];showShape(next.dataset.shape);next.focus();});});showShape("relational");
const choices={orders:["01 — 09","▦","Relational database","Use PostgreSQL to keep order records connected and apply transaction rules.","PostgreSQL · MySQL"],catalog:["02 — 09","{ }","Document database","Use MongoDB when book listings have flexible, nested details that vary by category.","MongoDB · CouchDB"],cache:["03 — 09","⌘","Key-value database","Use Redis for a fast lookup of a cart by a known shopper or session key.","Redis · DynamoDB"],relationships:["05 — 09","●—●","Graph database","Use a graph model when recommendations depend on paths between readers, books, and interests.","Neo4j · Amazon Neptune"],metrics:["06 — 09","⌁","Time-series database","Use a time-oriented store to group inventory measurements by time range and interval.","InfluxDB · TimescaleDB"],meaning:["07 — 09","⠿","Vector database","Store embeddings and retrieve book descriptions that are close in meaning to a query.","Milvus · Qdrant · pgvector"],reports:["08 — 09","▥","Analytical database","Use an OLAP system for large scans and sales summaries across many records.","ClickHouse · BigQuery"],text:["09 — 09","⌕","Search database","Use a search index for full-text matching, filters, and relevance-ranked results.","OpenSearch · Elasticsearch"],scale:["04 — 09","▤","Wide-column database","Consider Cassandra when the workload calls for distributed, high-volume writes and known query patterns.","Cassandra · ScyllaDB"]};
document.getElementById("need").addEventListener("change",event=>{const r=choices[event.target.value];document.getElementById("rec-no").textContent=r[0];document.getElementById("rec-icon").textContent=r[1];document.getElementById("rec-title").textContent=r[2];document.getElementById("rec-copy").textContent=r[3];document.getElementById("rec-example").textContent=r[4];});
const menu=document.querySelector(".menu"),mobile=document.querySelector(".mobile-nav");menu.addEventListener("click",()=>{const open=menu.getAttribute("aria-expanded")==="true";menu.setAttribute("aria-expanded",String(!open));mobile.hidden=open;});mobile.querySelectorAll("a").forEach(link=>link.addEventListener("click",()=>{mobile.hidden=true;menu.setAttribute("aria-expanded","false");}));

const layerDetails={
 asset:["01 / SOURCE → INGEST","Asset + edge","Measurements become versioned events the ingestion layer can receive.","Readings from turbine, inverter, battery controller, and meter.","Attach asset identity, units, source time, sequence, and quality. Buffer safely when the network is down.","Versioned telemetry events → Connect + receive"],
 ingest:["02 / INGEST → PREPARE","Connect + receive","A durable stream or landed file gives processors a stable handoff.","Telemetry events, weather data, and market API or file updates.","Authenticate sources, validate the envelope, keep offsets, and allow consumers to replay.","Buffered event stream → Validate + transform"],
 transform:["03 / PREPARE → STORE","Validate + transform","Clean, time-aligned events become trustworthy inputs for storage and analysis.","Messages that may be duplicated, late, malformed, or in mixed units.","Validate schema and units, deduplicate, mark quality, and calculate event-time windows.","Validated telemetry + aggregates → Choose storage"],
 store:["04 / STORE → COMPUTE","Choose by workload","Each prepared record is routed to a store that matches its access pattern.","Validated events, raw source files, asset metadata, schedules, and run records.","Keep replayable raw objects, time-series measurements, relational records, and curated analytical tables.","Versioned history + linked records → Analyze + forecast"],
 compute:["05 / COMPUTE → SERVE","Analyze + forecast","Queries and model runs turn curated history into metrics, scenarios, and forecasts.","Curated telemetry, schedules, weather, feature definitions, and model versions.","Run SQL, stream rules, PyPSA scenarios, or evaluated ML and Transformer models.","Metrics + forecast + source lineage → Show + explain"],
 serve:["06 / SERVE → PEOPLE","Show + act","An application presents results with freshness and source context, then records feedback.","Metrics, forecasts, market context, and optional retrieved documents.","Render dashboards or alerts; give an LLM permitted context; audit recommendations and actions.","Operator view + sourced answer → Feedback to data owners"]
};
function selectLayer(button){
 document.querySelectorAll(".layer-card").forEach(item=>{const on=item===button;item.classList.toggle("selected",on);item.setAttribute("aria-pressed",String(on));});
 const d=layerDetails[button.dataset.layer];
 ["layer-step","layer-title","layer-connection","layer-input","layer-work","layer-output"].forEach((id,index)=>{document.getElementById(id).textContent=d[index];});
}
document.querySelectorAll(".layer-card").forEach(button=>{button.addEventListener("click",()=>selectLayer(button));button.addEventListener("keydown",event=>{if(event.key!=="Enter"&&event.key!==" ")return;event.preventDefault();selectLayer(button);});});

const reserveDetails={
 fcr:{label:"FREQUENCY CONTAINMENT RESERVE",title:"Contain the frequency change.",copy:"After a system imbalance, qualified resources automatically change active power to help contain and stabilize frequency. The data story follows frequency, measured battery power, available reserve, state of charge, and equipment limits.",inputs:"Frequency + battery MW + state of charge + available headroom + timestamp + quality",stores:"Fast telemetry stream and time-series history; relational records for prequalification, availability, obligations, and audit.",handoff:"FREQUENCY / ASSET SIGNAL → LOCAL BATTERY CONTROL → METERED RESPONSE + HISTORY"},
 afrr:{label:"AUTOMATIC FREQUENCY RESTORATION RESERVE",title:"Restore frequency and area balance.",copy:"A control-area process sends an automatic activation signal to qualified resources. A battery follows its permitted setpoint so the system can restore frequency and scheduled balance, while helping replace previously activated containment reserve. Signal format and timings depend on the market.",inputs:"Activation signal + requested MW + battery MW + state of charge + limits + delivery interval",stores:"Ordered control events and time-series response; relational records for reserve capacity, bids, awards, activation, settlement, and audit.",handoff:"CONTROL-AREA SIGNAL → AUTHORIZED SITE EMS → METERED DELIVERY + SETTLEMENT"}
};
function selectReserve(tab){
 const d=reserveDetails[tab.dataset.reserve];
 const tabs=Array.from(document.querySelectorAll(".reserve-tab"));
 tabs.forEach(item=>{const on=item===tab;item.classList.toggle("selected",on);item.setAttribute("aria-selected",String(on));item.tabIndex=on?0:-1;});
 document.getElementById("reserve-panel").setAttribute("aria-labelledby",tab.id);
 ["reserve-label","reserve-title","reserve-copy","reserve-inputs","reserve-stores","reserve-handoff"].forEach((id,index)=>{document.getElementById(id).textContent=[d.label,d.title,d.copy,d.inputs,d.stores,d.handoff][index];});
}
document.querySelectorAll(".reserve-tab").forEach((tab,index,tabs)=>{
 tab.addEventListener("click",()=>selectReserve(tab));
 tab.addEventListener("keydown",event=>{if(event.key!=="ArrowRight"&&event.key!=="ArrowLeft")return;event.preventDefault();const step=event.key==="ArrowRight"?1:-1;const next=tabs[(index+step+tabs.length)%tabs.length];selectReserve(next);next.focus();});
});

const stackNeeds={
 catalog:{name:"Document store",engine:"MongoDB",data:"book variants",why:"Keep variable book details in documents; keep order and payment ownership in PostgreSQL."},
 cart:{name:"Key-value store",engine:"Redis",data:"cart + session",why:"Cache short-lived cart and session data; PostgreSQL remains the durable source for completed orders."},
 meaning:{name:"Vector search",engine:"Qdrant / pgvector",data:"semantic book search",why:"Embed descriptions and retrieve books by similarity. For a small first version, pgvector can keep vectors with relational data."},
 relations:{name:"Graph store",engine:"Neo4j",data:"reader connections",why:"Traverse reader, author, and book relationships for recommendations. Add this when relationship queries become a real feature."},
 metrics:{name:"Time-series",engine:"TimescaleDB",data:"inventory timeline",why:"Group timestamped stock observations by time range. Start with ordinary relational tables if the history is small."},
 reports:{name:"Columnar analytics",engine:"ClickHouse",data:"sales aggregates",why:"Scan and aggregate many sales records without putting heavy reporting work on the order-writing path."}
};
function renderStack(){
 const selected=Array.from(document.querySelectorAll(".stack-toggle")).filter(button=>button.getAttribute("aria-pressed")==="true");
 const target=document.getElementById("stack-nodes");
 document.getElementById("stack-count").textContent=selected.length+" ADDED";
 if(selected.length===0){target.innerHTML='<div class="empty-node"><span>+</span><small>Choose a need<br>to add a data store</small></div>';document.getElementById("stack-rationale").innerHTML="<b>Why start here?</b> Orders and customer records have clear relationships and need reliable transactions. One relational database is enough for the first version.";document.getElementById("stack-warning").textContent="Start with one database. Extra stores add synchronization and operational work.";return;}
 const needs=selected.map(button=>stackNeeds[button.dataset.stack]);
 target.innerHTML=needs.map(item=>'<div class="extra-node"><small>'+item.name+'</small><b>'+item.engine+'</b><span>'+item.data+'</span></div>').join("");
 const why=needs.map(item=>item.why).join(" ");
 document.getElementById("stack-rationale").innerHTML="<b>What this stack does:</b> "+why;
 document.getElementById("stack-warning").textContent=selected.length<3?"Keep each store’s data ownership clear. Add sync, backup, and failure handling when a second system is introduced.":"This stack adds operational complexity. Document data ownership, sync delays, backups, monitoring, and recovery before shipping.";
}
document.querySelectorAll(".stack-toggle").forEach(button=>button.addEventListener("click",()=>{const pressed=button.getAttribute("aria-pressed")==="true";button.setAttribute("aria-pressed",String(!pressed));button.querySelector("i").textContent=pressed?"+":"✓";renderStack();}));
renderStack();

