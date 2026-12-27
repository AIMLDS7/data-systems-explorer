# Data platform architecture: from signal to decision

This guide follows one energy-system example through a production-style data platform. It is designed to teach the decisions and boundaries behind the architecture; it is not a real-time grid-control product.

## The learning order

Build understanding in this order. Each layer should produce a clear contract for the next one.

1. **Define the decision.** Decide whether the user needs a live alarm, a forecast, a market report, an asset-health view, or a planning study. These have different latency and correctness needs.
2. **List the sources.** Name each asset, system, unit, owner, sampling behavior, timestamp meaning, and access rule.
3. **Define the event contract.** Agree on stable IDs, event time, units, schema version, quality flags, and duplicate handling before wiring services together.
4. **Ingest safely.** Use an edge gateway, API, file import, or event broker that fits each source. Buffer and replay data when a link or consumer is unavailable.
5. **Validate and transform.** Check schema and units, identify late or repeated events, preserve quality and provenance, and derive windowed views where needed.
6. **Store by access pattern.** Separate immutable raw history, high-rate telemetry, transactional records, and analytical outputs when their workloads need different stores.
7. **Compute and model.** Apply queries, rules, optimization, or machine learning to curated inputs. Record model and input versions.
8. **Serve a useful result.** Expose dashboards, alerts, reports, and reviewed recommendations through an application or API.
9. **Deploy and operate.** Secure identities and networks, monitor lag and errors, test restore and replay, and document ownership and response procedures.

## One energy example

Imagine a portfolio with wind turbines, solar inverters, a battery energy storage system (BESS), a grid connection, an optional hydrogen electrolyser, and an assistant that can answer questions from approved project documents.

| Source | Example measurements or records | Natural data shape |
| --- | --- | --- |
| Wind and solar assets | Active power, availability, irradiance, wind speed, curtailment, alarms | Timestamped telemetry plus asset metadata |
| BESS battery-management system and power-conversion system | State of charge, power, cell temperatures, state of health estimate, operating limits, alarms | High-rate time series plus configuration and event records |
| Grid connection and meter | Import/export power, energy counters, voltage, protection events | Time series, asset relationships, and auditable events |
| Market and dispatch systems | Schedules, bids, awards, FCR/aFRR products, activation instructions, delivered energy, prices, settlement | Relational business records linked to time-series measurements |
| Weather sources | Forecast runs, irradiance, temperature, wind fields | Versioned files and time-indexed forecast data |
| Hydrogen equipment | Electrolyser power, production, pressure, storage, and operating limits | Time series plus asset and process metadata |

FCR means frequency containment reserve; aFRR means automatic frequency restoration reserve. Keep the product, direction, unit, interval, market area, source, and publication time explicit. Exact terminology, resolution, and rules depend on the market and system operator. A public transparency feed is not the same thing as a private operational telemetry stream.

### A real-time flexibility platform, without the company branding

An operator or portfolio platform can sit between asset owners, market interfaces, and site energy-management systems. The following is a generic pattern, not a claim that every operator uses the same design:

```text
Wind / solar / BESS / flexible load
        │ measured power, state of charge, availability, limits
        ▼
Site controller + secure gateway ──→ telemetry stream ──→ time-series history
        ▲                                      │                   │
        │ validated dispatch                  ├──→ quality checks ├──→ forecast / optimization
        │                                      │                   ▲
        └── site EMS ← portfolio operator ← market data + weather ─┘
                 │              │
                 └── measured delivery + events → settlement and audit records
```

In practice, the platform needs to join several different data paths: equipment telemetry and constraints; weather and renewable forecasts; day-ahead, intraday, and balancing-market context; portfolio availability; accepted schedules or awards; and, where applicable, a balancing activation signal. It can calculate eligible flexibility, prepare market submissions, and coordinate assets after an accepted position. The local site controller remains responsible for its permitted operating envelope and equipment protections. Do not model a cloud analytics path as a direct safety or protection loop.

For a teaching example, use a declared signed-power convention such as **positive = export to the grid; negative = import from the grid**. Battery charging will then often appear as import and discharging as export. This is only an example: reconcile the sign convention across each meter, asset controller, market API, and reporting dataset before combining values.

FCR is the reserve process that contains and stabilizes frequency following an imbalance. aFRR is an automatically activated frequency-restoration reserve used to move the system back toward its frequency and area-balance targets and help replace previously activated FCR. FCR and aFRR therefore use related telemetry but do not have identical control/data paths:

| Learning path | Signals and state to follow | Useful records/stores |
| --- | --- | --- |
| FCR | Frequency; measured active power response; available reserve; BESS state of charge, headroom, and limits; event/source time and quality | High-rate event/telemetry stream and time-series history; relational prequalification, availability, obligation, and audit records |
| aFRR | Activation direction and request/setpoint; available flexibility; BESS state of charge and limits; delivered power and interval; market-area and source metadata | Ordered control events and time-series response; relational capacity, bids, awards, activations, settlement, and audit records |

These are educational data fields, not a universal interface specification. Market rules, activation methods, timing, prequalification, metering, and settlement vary across regions and products. A public balancing-data publication can be delayed relative to a private operational signal, so preserve both source event time and publication/ingestion time.

European reference points: the [ENTSO-E Transparency Platform](https://www.entsoe.eu/data/transparency-platform/) publishes electricity generation, load, transmission, and balancing information; the platform’s dataset definitions and publication rules determine what is available and when. The [ENTSO-E FCR Cooperation](https://www.entsoe.eu/network_codes/eb/fcr/) and the EU [System Operation Guideline](https://eur-lex.europa.eu/eli/reg/2017/1485/oj) provide regulatory/process context. Check the dataset and national TSO rules before treating any published series as a live activation feed.

### Two distinct European research examples

- **TwinEU WP3** is “Open Architecture and Design for pan-European Federated Data Space-enabled Digital Twin.” Its deliverable D3.2 describes functional and technical specifications and links use cases to a federated digital-twin design. This is an architecture, interoperability, and data-space reference; do not describe TwinEU WP3 itself as a specific battery demonstration. See the [TwinEU D3.2 deliverable](https://twineu.net/wp-content/uploads/2025/09/TwinEU_D3.2_v1.0.pdf).
- **OSMOSE WP3** is a separate project/work package focused on grid-forming controls and multi-service hybrid storage. Its project page describes BESS demonstrations and grid-support use cases, making it a closer reference for battery response and power-electronics control. See [OSMOSE WP3](https://www.osmose-h2020.eu/project-overview/wp3/).

The relationship is useful for learners: digital-twin architecture connects models and datasets across systems; BESS research tests storage and grid-support capabilities; public market data provides one input to planning and analytics; site telemetry and control remain separate operational flows.

## The six layers

### 1. Assets and edge

Measurements start in devices, controllers, meters, or site systems. An industrial gateway can translate protocols, attach stable asset IDs, buffer during an outage, and forward permitted data. It should not silently invent missing readings or overwrite the source timestamp.

This guide’s “Transformer” means the AI model architecture behind many ChatGPT-style language models. It is not a database. Transformer models use attention blocks to calculate context-dependent representations of token sequences, then a generative language model predicts likely next tokens. The original [Attention Is All You Need](https://arxiv.org/abs/1706.03762) paper introduced the Transformer architecture. Modern products can differ in architecture and serving details; a product’s exact internals are not necessarily public.

### 2. Ingestion

The ingestion layer accepts events from gateways, APIs, scheduled files, or change-data-capture feeds. A broker decouples producers from consumers and can retain data for replay. It does not by itself guarantee that the payload is correct or that all downstream systems have caught up.

Use a stable event envelope. For example:

```json
{
  "event_id": "site-17:bess-02:power:00018420",
  "asset_id": "site-17/bess-02",
  "metric": "active_power",
  "value": -1.25,
  "unit": "MW",
  "event_time": "2026-02-14T10:15:03.250Z",
  "ingested_at": "2026-02-14T10:15:03.481Z",
  "sequence": 18420,
  "quality": "measured",
  "schema_version": 1,
  "source": "site-gateway-17"
}
```

This example shows a data shape, not a standard. State the sign convention for import and export, the clock source, units, and meaning of each quality value in the project’s own contract. Keep both event time and ingestion time so the team can measure transport delay and handle late arrivals.

### 3. Stream and batch transformation

Typical steps include schema validation, unit normalization, asset lookup, duplicate detection, clock-quality checks, missing-data flags, late-event handling, and aggregation by a declared time window. Preserve the raw event or a replayable source so a corrected rule can be applied to history.

Separate the event’s time from the time a processor saw it. Event-time windows are useful when messages arrive late or out of order. Make retry and duplicate behavior explicit; “exactly once” marketing language does not remove the need for stable event IDs and idempotent writes across a whole system.

### 4. Storage

Use each store for a clear access pattern instead of choosing one “fast database” for everything.

| Store | Good fit in this example | Questions it answers |
| --- | --- | --- |
| Relational database | Asset registry, market schedules, bids, awards, permissions, model runs, audit records | Which asset, interval, product, or run does this record belong to? |
| Time-series database | Frequent telemetry and derived interval measurements | What did battery power or metered import/export do over this time range? |
| Object storage / data lake | Raw event files, weather files, SCADA exports, model inputs and outputs | Can we retain, replay, and reprocess source data cheaply? |
| Analytical warehouse or lakehouse | Curated multi-asset history and reporting tables | How did actual import/export compare with forecast and schedule across months? |
| Search or vector index (optional) | Maintenance documents, alarm descriptions, semantic retrieval | Which manuals or reports look relevant to this issue? |

Keep an authoritative owner for each critical record. If two stores hold a copy, document which is the source of truth, how updates flow, and how drift is detected.

### 5. Compute and models

SQL, stream processors, and batch jobs can calculate availability, rolling power, forecast error, or energy delivered. A forecasting project should start with simple baselines such as persistence or seasonal averages, then compare more complex methods using time-based holdouts. Report uncertainty and evaluate across assets, weather conditions, and time horizons.

A Transformer neural network may be one candidate for wind, solar, load, or price forecasting. ChatGPT-style LLMs use a related family of Transformer approaches for language tasks. Neither is automatically more accurate, faster, or cheaper than a simpler model for a particular job, and neither is a database. Track the training data range, feature definitions, code and model version, forecast horizon, evaluation metrics, and deployment status.

## ChatGPT-style Transformer: model and data layers

It helps to separate three things: the **model** (learned numerical weights), the **application data** (documents, telemetry, database rows), and the **inference service** (the compute that runs the model for a request). A vector database is optional application infrastructure; it does not hold the language model’s weights.

### Model preparation and training

1. **Collect and govern data.** Define permitted sources, privacy handling, data quality, deduplication, and retention. Keep source and processing lineage.
2. **Tokenize.** Convert text into token IDs using the tokenizer expected by the model. A token can be a word, part of a word, punctuation, or another text unit.
3. **Train or adapt.** A model training job processes batches on accelerator hardware. Common workflows include pretraining and one or more post-training or task-adaptation stages, but exact methods vary across models.
4. **Evaluate.** Test capability, safety, and regressions against held-out cases. For an energy assistant, measure retrieval correctness and answer grounding against approved source material.
5. **Version and deploy.** Store model artifacts and metadata separately from user data, then serve an approved version through a managed model API or an endpoint on managed/self-managed infrastructure.

### One inference request

`User question → application policy and optional retrieval → tokenization → model layers on accelerator → next-token generation → response checks → user`

Within the Transformer, attention lets the model compute how parts of the input relate to other positions in the sequence. The model calculates scores for possible next tokens, a decoding method selects a token, and generation repeats until the response ends or a limit is reached. The model’s answer is generated from learned weights and the current input; it is not a live database query unless the application explicitly connects a retrieval or tool step.

### Where a vector database fits

For retrieval-augmented generation (RAG), prepare approved documents, split them into passages, create embeddings, and index those vectors with document IDs and access metadata. At question time, retrieve relevant passages and give them to the language model as context. Keep document permissions, freshness, and source citations in the retrieval layer. The vector index stores searchable representations and references; the model weights live in a separate model artifact or provider service. RAG can ground a response in current or private data without retraining the whole model, but retrieval quality and permission filters still need evaluation.

### Speed and serving

LLM latency has two user-visible parts: **time to first token** and **generation speed** (often measured in output tokens per second). Measure both at p50/p95/p99 under a declared prompt length, response limit, concurrency, region, model version, and cost envelope. Input size, output size, model size, queueing, network path, accelerator capacity, and batching can all affect results. Caching or quantization may reduce work or cost but can have correctness, memory, or quality trade-offs. Never compare a vendor’s single service number with a different end-to-end workload.

For a ChatGPT-style assistant over energy information, the request might retrieve a current battery asset record, a relevant market rule, and a forecast run, then pass those authorized snippets and their timestamps to the model. The response should show which source data was used and when it was updated. The model should not invent live grid readings or execute a control command just because the prompt asks it to.

[PyPSA](https://docs.pypsa.org/stable/user-guide/design/) is an open-source framework for power-system modelling and optimization. Its buses, generators, loads, links, storage, and time snapshots can represent electricity and conversion pathways such as hydrogen. It is an analysis/modeling tool, not a database or telemetry broker. Feed it a curated snapshot for scenarios and planning; keep any live operational control path separate unless a validated system is explicitly designed for that purpose. Its [import/export guide](https://docs.pypsa.org/latest/user-guide/import-export/) describes supported data interchange.

### 6. Applications and actions

Serve prepared information to dashboards, alerting rules, reporting tools, and APIs. A useful operational screen should show the value, unit, asset, event time, quality, and freshness together. Recommendations should include their input window, model version, constraints, and uncertainty.

Commands that can affect equipment need an authorized and audited path with clear limits and operational ownership. A cloud dashboard, forecast endpoint, or database query is not a substitute for protection relays, certified plant controls, or the site’s approved control system.

## Speed: measure the complete path

“Fast” can mean low delay, high throughput, fresh data, short query time, or rapid recovery. These are different properties. Measure the path that a user cares about, from source event time to the displayed or consumed result. Track percentiles such as p50, p95, and p99, not only an average.

- **Local protection and equipment control:** keep safety and fast deterministic loops in the appropriate on-site control equipment. Define and validate their timing requirements with the responsible engineering team.
- **Monitoring and stream analytics:** cloud or regional pipelines can support near-real-time dashboards and alerts, with actual latency determined by source sampling, network, broker, processing, storage, and query settings.
- **Forecasts and market information:** these have their own calculation and publication cycles. A published market dataset can be later than a private asset signal; label its source time and publication time.
- **Recovery:** measure consumer lag, replay duration, missing-event detection, and the time to restore a useful view after an outage.

There is no general speed winner between Google Cloud, AWS, and Azure. For a fair test, use the same event shape, region, event rate, retention, transformation, output, concurrency, and cost envelope. Compare p95/p99 end-to-end delay, throughput, durability behavior, recovery, and total operating effort. Vendor service latency alone is only one part of the path.

## Cloud examples by layer

These are common building blocks from current vendor documentation. The products are examples, not exact equivalents or a recommendation to use every layer as a managed cloud service.

| Layer | Google Cloud example | AWS example | Azure example |
| --- | --- | --- | --- |
| Ingest events | Pub/Sub | Kinesis Data Streams or Amazon MSK | Event Hubs |
| Process streams | Dataflow with Apache Beam | Managed Service for Apache Flink, AWS Glue streaming, or Lambda | Stream Analytics or Azure Functions |
| Retain raw data | Cloud Storage | Amazon S3 | Azure Data Lake Storage Gen2 |
| Query and report | BigQuery | Redshift, Athena, or other analytics services | Microsoft Fabric or Synapse Analytics |
| Train, host, or access models | Vertex AI and Model Garden | Amazon SageMaker AI for custom training/hosting; Amazon Bedrock for managed foundation-model APIs | Microsoft Foundry Models for foundation-model APIs; Azure Machine Learning for custom training/hosting |

Example flows:

- **Google Cloud:** source or gateway → Pub/Sub → Dataflow → raw objects in Cloud Storage and curated tables in BigQuery → analysis or model workflow.
- **AWS:** source or gateway → Kinesis Data Streams or MSK → stream processing → S3 and analytics tables → dashboards or model workflow.
- **Azure:** source or gateway → Event Hubs → Stream Analytics → Data Lake Storage or an analytical destination → dashboards or model workflow.

Each provider has more than one valid design. Some teams run open-source Kafka, Flink, Spark, or database software themselves; others use managed services. Model catalog/API access, custom training, and custom endpoint hosting are distinct jobs, even when one platform offers several of them. Network placement, identity, data residency, operational skills, retention, and workload shape matter alongside service names.

## Governance and security across every layer

- Use separate identities for devices, ingest jobs, analysts, model jobs, and applications; grant the minimum access each needs.
- Encrypt connections and stored data, rotate credentials, and keep secrets out of client-side code and public repositories.
- Record source, event time, ingestion time, schema version, quality state, transformation version, and retention policy.
- Keep operational technology and enterprise/cloud environments segmented with explicit, monitored gateways.
- Audit changes to asset metadata, schedules, forecasts, operator recommendations, and commands.
- Test backup restore and replay; define how corrupt, late, duplicated, and missing messages are surfaced.

## Suggested hands-on project sequence

1. Start with a synthetic one-site dataset: wind or solar output, BESS power and state of charge, grid import/export, and weather.
2. Write the event envelope and unit/sign conventions. Validate it with a small script.
3. Store assets, product schedules, and run metadata in PostgreSQL. Write telemetry to timestamped files first, then compare a time-series database.
4. Add a local event broker and a processor that validates, flags duplicates, and creates one-minute aggregates.
5. Keep immutable raw data and produce curated tables for forecast and reporting features.
6. Compare a persistence baseline with one forecasting model using a time-ordered holdout; publish error and freshness metrics.
7. Build a dashboard that displays units, quality, and data age. Keep recommendations read-only for the learning project.
8. Deploy the teaching application and pipeline separately, configure access and monitoring, then practice replay and restore.

## Primary references

- Google Cloud: [Dataflow overview](https://docs.cloud.google.com/dataflow/docs/overview) and [Pub/Sub to BigQuery streaming tutorial](https://docs.cloud.google.com/dataflow/docs/tutorials/dataflow-stream-to-bigquery).
- AWS: [Build modern data streaming architectures](https://docs.aws.amazon.com/pdfs/whitepapers/latest/build-modern-data-streaming-analytics-architectures/build-modern-data-streaming-analytics-architectures.pdf), [Kinesis Data Streams introduction](https://docs.aws.amazon.com/streams/latest/dev/introduction.html), and [Glue components](https://docs.aws.amazon.com/glue/latest/dg/components-overview.html).
- Microsoft Azure: [Event Hubs overview](https://learn.microsoft.com/azure/event-hubs/event-hubs-about) and [stream processing reference architecture](https://learn.microsoft.com/en-us/azure/architecture/reference-architectures/data/stream-processing-stream-analytics).
- AI model foundations and serving: [Attention Is All You Need](https://arxiv.org/abs/1706.03762), [Google Cloud generative AI application overview](https://docs.cloud.google.com/docs/ai-ml/generative-ai/develop-generative-ai-application), [Amazon Bedrock overview](https://docs.aws.amazon.com/bedrock/latest/userguide/what-is-bedrock.html), and [Microsoft Foundry Models overview](https://learn.microsoft.com/en-us/azure/foundry/concepts/foundry-models-overview).
- Grid and weather data: [ENTSO-E Transparency Platform](https://www.entsoe.eu/data/transparency-platform/) and [Copernicus ERA5 reanalysis](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-single-levels?tab=overview). Check each dataset’s publication time and temporal meaning before treating it as live telemetry.
- Reserve services: [ENTSO-E FCR Cooperation](https://www.entsoe.eu/network_codes/eb/fcr/), the [EU System Operation Guideline](https://eur-lex.europa.eu/eli/reg/2017/1485/oj), and [ENTSO-E Electricity Balancing in Europe](https://eepublicdownloads.entsoe.eu/clean-documents/Network%20codes%20documents/NC%20EB/entso-e_balancing-in%20_europe_report_Nov2018_web.pdf).
- Digital twins and storage demonstrations: [TwinEU D3.2](https://twineu.net/wp-content/uploads/2025/09/TwinEU_D3.2_v1.0.pdf), [OSMOSE WP3](https://www.osmose-h2020.eu/project-overview/wp3/), and the [PyPSA design guide](https://docs.pypsa.org/stable/user-guide/design/).

