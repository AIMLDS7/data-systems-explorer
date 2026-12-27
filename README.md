# Database Explorer

**One app. Many ways to store its data.**

Database Explorer is a visual, beginner-friendly field guide to database types. It uses a small bookstore example to explain data models, use cases, workflows, and deployment.

The project is intentionally static and open to learners: the guide works without a login, server, or database setup.

## Live guide

Explore the published site: **[Database Explorer](https://aimlds7.github.io/database-explorer/)**.

The public source repository is [AIMLDS7/database-explorer](https://github.com/AIMLDS7/database-explorer). A push to `main` runs the project checks and deploys the site through GitHub Actions.

## Open the guide

This is a static site with no build step or server. Open index.html in a modern browser, or publish the repository with GitHub Pages.

## What’s inside

- Visual introductions to relational, document, key-value, wide-column, graph, time-series, vector, analytical, and search databases
- Clickable type cards with examples and use cases
- A same-data/different-shape interactive lab
- A recommendation guide based on app needs
- A stack builder that shows when more than one database is justified
- An application workflow and architecture diagram
- A beginner-friendly GitHub Pages deployment walkthrough
- A longer learning roadmap and deployment guide in the docs folder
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
3. Open the **Publish Database Explorer** workflow in the Actions tab and wait for the deployment job to finish.
4. Open the deployment URL shown in the workflow summary and check the page on desktop and mobile.

See the [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages) for current instructions.

## Project structure

    database-explorer/
    ├── index.html  - lesson content and page structure
    ├── styles.css  - responsive visual design
    ├── app.js      - interactive examples and chooser
    ├── README.md   - project overview and publishing instructions
    ├── docs/       - learning roadmap and deployment guide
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

