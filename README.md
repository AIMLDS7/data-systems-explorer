# Data Systems Explorer

**Data has shapes. Systems have layers.**

Data Systems Explorer is a visual, beginner-friendly field guide to databases and the systems built around them. It starts with a bookstore to teach database models, then follows renewable-energy data through edge ingestion, cloud services, analytics, AI forecasting, and ChatGPT-style Transformer models.

The project is intentionally static and open to learners: the guide works without a login, server, or database setup.

## Live guide

Explore the published site: **[Data Systems Explorer](https://aimlds7.github.io/data-systems-explorer/)**.

The public source repository is [AIMLDS7/data-systems-explorer](https://github.com/AIMLDS7/data-systems-explorer). A push to `main` runs the project checks and deploys the site through GitHub Actions.

## Open the guide

This is a static site with no build step or server. Open index.html in a modern browser, or publish the repository with GitHub Pages.

## What’s inside

- Visual introductions to relational, document, key-value, wide-column, graph, time-series, vector, analytical, and search databases
- Clickable type cards with examples and use cases
- A same-data/different-shape interactive lab
- A recommendation guide based on app needs
- A stack builder that shows when more than one database is justified
- An application workflow and architecture diagram
- An ordered energy data-platform walkthrough, from asset telemetry and edge ingestion to cloud analytics, forecasting, and operator-facing applications
- An interactive layer explorer that traces input → processing → output and shows how each stage hands data to the next
- A visible energy case study with wind, solar, BESS state-of-charge and power, hydrogen loads, grid import/export, and the telemetry-to-dispatch feedback loop
- Interactive FCR and aFRR explanations, including the different signals, data fields, storage jobs, and market records each path needs
- A provider-neutral portfolio-operation workflow showing how an energy platform can combine asset availability, forecasts, market data, bids, activation, authorized dispatch, metered delivery, and settlement
- A Google Cloud, AWS, and Microsoft Azure service map with example products for ingestion, streaming, data lakes, analytics, and model lifecycle
- Public European electricity-data context and separate TwinEU WP3 / OSMOSE WP3 research examples for federated digital-twin architecture and grid-supporting BESS
- Clear notes about latency, data quality, source time versus publication time, and local grid-control boundaries
- A beginner-friendly explanation of ChatGPT-style Transformer models, LLM data lifecycle, inference speed, and optional retrieval-augmented generation
- A beginner-friendly GitHub Pages deployment walkthrough
- Longer energy-platform architecture, learning roadmap, and deployment guides in the docs folder
- A contribution guide, learner feedback issue template, and reuse licenses

## Run locally

1. Download or clone this repository.
2. Open index.html in a modern browser.

No package manager, account, API key, or database service is required to read the guide.

## Run the checks

The interaction and markup checks use Node.js built-ins only:

    node --check app.js
    node tests/app.test.js

## Publish with GitHub Pages

1. Push the project to the main branch.
2. In **Settings → Pages**, choose **GitHub Actions** as the source if it is not already selected.
3. Open the **Publish Data Systems Explorer** workflow in the Actions tab and wait for the deployment job to finish.
4. Open the deployment URL shown in the workflow summary and check the page on desktop and mobile.

See the [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages) for current instructions.

## Project structure

    data-systems-explorer/
    ├── index.html  - lesson content and page structure
    ├── styles.css  - responsive visual design
    ├── app.js      - interactive examples and chooser
    ├── README.md   - project overview and publishing instructions
    ├── docs/       - data platform architecture, learning roadmap, and deployment guide
    ├── tests/      - dependency-free interaction and markup checks
    ├── .gitignore  - local clutter exclusions
    ├── LICENSE     - MIT source-code license
    ├── LICENSE-CONTENT.md - CC BY 4.0 learning-material license
    ├── CONTRIBUTING.md - contributor and feedback guidance
    └── .github/   - learner feedback issue template

## A distinction to remember

The labels in this guide are not all the same kind of category. **Relational** describes a data model; **SQL** is a query language; **vector** and **time-series** describe specialized data and search needs; **columnar** and **in-memory** describe storage or performance choices. Real systems can overlap.

## Contributing

Suggestions, corrections, accessibility improvements, translations, and new examples are welcome. Open an issue with the proposed change, or submit a pull request with a short explanation. Keep examples beginner-friendly and label trade-offs clearly.

## Reuse

Source code is available under the MIT License in LICENSE. Educational text, diagrams, and exercises are available under CC BY 4.0; see LICENSE-CONTENT.md. Keep attribution and license notices when reusing the learning material.

