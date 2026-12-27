# Learning roadmap

This project takes a learner from basic vocabulary to a small deployed application. Each topic uses the same bookstore example so people can compare ideas without learning a new domain each time.

## What a learner should be able to do

- Explain the difference between a database, a database management system, a data model, and a query language.
- Recognize common database families and what kinds of questions each handles well.
- Sketch a basic data model and explain why it fits the app’s main workflows.
- Connect an application to a database, make a small change safely, and deploy the app.
- Describe the basics of access control, backups, monitoring, and troubleshooting.

## Suggested chapters

### 0. Start here

Introduce the example app, project goals, navigation, and how to use the visual labs. No prior database experience is required.

### 1. Database foundations

Explain records, fields, schemas, identifiers, queries, indexes, CRUD, transactions, and backups using short examples. Define SQL as a language and relational as a data model.

### 2. A map of database categories

Teach the categories by axis:

- **Data models:** relational, document, key-value, wide-column, and graph.
- **Specialized workloads:** time-series, vector similarity, and full-text search.
- **Storage and analytics choices:** in-memory and columnar/OLAP.

Show that a product may fit several categories. For example, a relational database may also support vector search through an extension.

### 3. Database field notes

For each family, follow one template: data shape, how it is queried, bookstore example, familiar products, strengths, trade-offs, and one small practice question.

### 4. Choose for a use case

Start with the questions the app must answer. Compare consistency, relationships, query patterns, data size, latency, operational effort, and cost. Explain why the first database should be the least complicated option that fits the important requirements.

### 5. Design the bookstore application

Define a small first release: browse books, view a book, create a customer order, and show a simple sales report. Draw a data model and request flow before writing code.

### 6. Build the data workflows

Walk through connection setup, schema creation, seed data, read queries, inserts and updates, validation, errors, and migrations. Keep the first implementation focused on one primary database; add specialized stores as optional labs.

### 7. Follow a data platform from source to decision

Use the energy case study to connect physical sources, edge gateways, event ingestion, stream and batch transformations, storage, analytics, forecasting, and applications. Let learners select each stage and inspect its input, work, output, and handoff to the next stage. Teach event time versus ingestion time, units and quality flags, replay, and how to measure p95/p99 freshness. Compare Google Cloud, AWS, and Azure services by layer without implying their products are exact equivalents. Explain ChatGPT-style Transformer models, their training and inference data paths, and how a vector index can supply retrieval context without storing model weights. Explain where PyPSA fits as an optimization and modeling tool.

The ordered walkthrough is in [Data platform architecture](data-platform-architecture.md).

### 8. Make it reliable

Introduce verification with example cases, transaction boundaries, least-privilege access, secret handling, backup and restore, and useful logs. Make clear which steps are local development practices and which matter in production.

### 9. Deploy

Explain environment configuration, migrations, deployment settings, health checks, and how to confirm the public site is serving the intended version. Use GitHub Pages for this static learning guide.

### 10. Operate and improve

Cover monitoring, slow queries, indexes, capacity, scaling choices, cost awareness, incident notes, and how to roll back a bad release.

### 11. Practice and reference

Finish with a glossary, short quizzes, scenario exercises, a database selection checklist, and links to primary documentation for each database family.

## Reusable lesson pattern

Every chapter should contain a plain-language explanation, one visual, a bookstore example, a “good fit when” section, a trade-off or misconception, and a short exercise with a hint or answer.

## First capstone

Build the bookstore’s core order flow with one relational database. Use optional, separate demonstrations for a flexible book document, a cached cart, a relationship query, timestamped inventory history, and semantic book search. This teaches the differences while keeping the main app small enough for a new learner to finish.
