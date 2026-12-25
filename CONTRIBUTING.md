# Contributing to GH Switch

Follow [Getting started](README.md#getting-started) to run the demo. Repository access is required while the project is private.

## Toolchain

| Tool                      | Role                                                                  |
| ------------------------- | --------------------------------------------------------------------- |
| Node.js 24                | Local runtime and built-in test runner                                |
| pnpm                      | Dependency management and scripts. Use the version in `package.json`. |
| TypeScript                | Strict type checks and browser compilation                            |
| tsx                       | Run TypeScript tests and local server                                 |
| Oxlint                    | Lint source and tests with warnings treated as failures               |
| Prettier and EditorConfig | Consistent formatting, indentation and line endings                   |
| GitHub Actions            | Run checks on pull requests and pushes to main                        |

## Local workflow

```sh
pnpm install --frozen-lockfile
pnpm start
```

Use the local demo for UI work. Stop the server with Ctrl+C. Run `pnpm test` during development and `pnpm run check` after each change set. The full check runs linting, formatting verification, compilation and tests. If formatting fails, run `pnpm run format`, inspect the diff and rerun the checks.

## Issues and pull requests

Use the bug report or feature request form. Check for existing issues first. For security concerns, contact the maintainer privately.

1. Create a branch from the latest `main`.
2. Keep changes focused. Include a regression test in `tests/` for any bug fix.
3. Run `pnpm run format` and `pnpm run check`. Commit `pnpm-lock.yaml` with dependency changes. Leave the generated `docs/app.js` out of Git.
4. Use [Conventional Commits](https://www.conventionalcommits.org/), such as `fix(auth): reject expired sessions` or `feat(filters): add language selection`.
5. Open a pull request with a summary, test results and screenshots for visual changes. Describe any changes to permissions or data handling.

## Writing style

Use clear language without emojis or em dashes. Follow [AGENTS.md](AGENTS.md) when using coding agents.

## Safe testing

Mock GitHub in tests. Keep credentials, OAuth codes, cookies and private repository details out of commits, logs and screenshots. Use disposable repositories for manual visibility changes. Report security issues privately to the maintainer.

Contributions are licensed under the [MIT License](LICENSE).
