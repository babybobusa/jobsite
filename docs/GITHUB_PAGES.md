# GitHub Pages deploy

The live site is published from the `gh-pages` branch (legacy Pages: branch `gh-pages`, folder `/`).

The original GitHub Actions workflow is saved in this folder as `github-pages-workflow.yml`. It was not pushed to `.github/workflows/` because the GitHub token used to publish this repo does not have the `workflow` scope, and GitHub rejects any push that includes workflow files without that scope.

To switch to Actions later, copy `github-pages-workflow.yml` to `.github/workflows/deploy.yml` with a token that has the `workflow` scope, then set Pages to “GitHub Actions.”
