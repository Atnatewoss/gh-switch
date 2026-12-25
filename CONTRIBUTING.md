# Contributing to GH Switch

Follow [Getting started](README.md#getting-started) to run the demo. Repository access is required while the project is private.

1. Create a branch from the latest `main`.
2. Keep changes focused. Include a regression test in `tests/` for any bug fix.
3. Run `pnpm run format` and `pnpm run check`. Commit `pnpm-lock.yaml` with dependency changes. Leave the generated `docs/app.js` out of Git.
4. Use [Conventional Commits](https://www.conventionalcommits.org/), such as `fix(auth): reject expired sessions` or `feat(filters): add language selection`.
5. Open a pull request with a summary, test results and screenshots for visual changes. Describe any changes to permissions or data handling.

## Safe testing

Mock GitHub in tests. Keep credentials, OAuth codes, cookies and private repository details out of commits, logs and screenshots. Use disposable repositories for manual visibility changes. Report security issues privately to the maintainer.

Contributions are licensed under the [MIT License](LICENSE).
