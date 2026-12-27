# Deployment guide

The learning guide is a static website. It has no server-side code, application dependencies, database connection, or build command. The GitHub Actions workflow installs Node.js, runs the project checks, then publishes the static files after each push to main.

## Current live deployment

- Site: [aimlds7.github.io/data-systems-explorer](https://aimlds7.github.io/data-systems-explorer/)
- Source: [AIMLDS7/data-systems-explorer](https://github.com/AIMLDS7/data-systems-explorer)
- Publishing: GitHub Pages with the repository's `Publish Data Systems Explorer` workflow
- Verification: the workflow's syntax and interaction checks passed, the Pages deployment completed, and the published page loaded.

## Open it locally

Open index.html in a current desktop or mobile browser. The styles and interactions are loaded from the neighboring styles.css and app.js files.

## Publish with GitHub Pages

1. In repository **Settings → Pages**, choose **GitHub Actions** as the build and deployment source if it is not already selected.
2. Push a commit to main, or run **Publish Data Systems Explorer** from the **Actions** tab.
3. Open the workflow run and wait for the Deploy job to finish.
4. Open the Pages URL shown in the deployment summary and follow the navigation, type cards, shape tabs, use-case selector, and stack lab.
5. Confirm the README's live-site link matches the deployed URL.

The workflow uses GitHub’s supported configure, artifact upload, and deploy actions. See the [GitHub Pages custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) for current instructions.

## Update the site

Edit the source files, commit the changes to main, and push. The Pages workflow publishes the updated static site.

## Common issues

- **Styles or interactions are missing:** confirm styles.css and app.js are in the repository root and their names match the links in index.html.
- **The Pages URL is a 404:** confirm Pages uses GitHub Actions, the workflow has completed, and index.html is at the repository root.
- **A deployment has not appeared yet:** check the Pages workflow in the repository’s Actions tab and open the failed job for details.
- **The mobile menu does not close:** select a navigation link; it should close after navigation. If not, report the browser and screen size with an issue.

## Before inviting broad use

- Check keyboard access and readable contrast on desktop and mobile.
- Add a project license that says how people may reuse the code and learning material.
- Add a contact or issue path for corrections and accessibility feedback.
- Keep external links pointed to primary documentation where possible.
- Avoid placing API keys or personal data in this static project.
