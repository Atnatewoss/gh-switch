# Contributing to GH Switch

Follow [Getting started](README.md#getting-started) to run the demo. Repository access is required while the project is private.

## Toolchain

| Tool                                                                                     | Role                                                                  |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| <img src=".github/icons/nodejs.svg" alt="" width="22" height="22"> Node.js 24            | Local runtime and built-in test runner                                |
| <img src=".github/icons/pnpm.svg" alt="" width="22" height="22"> pnpm                    | Dependency management and scripts. Use the version in `package.json`. |
| <img src=".github/icons/typescript.svg" alt="" width="22" height="22"> TypeScript        | Strict type checks and browser compilation                            |
| <img src=".github/icons/tsx.svg" alt="" width="22" height="22"> tsx                      | Run TypeScript tests and local server                                 |
| <img src=".github/icons/oxc.svg" alt="" width="22" height="22"> Oxlint                   | Lint source and tests with warnings treated as failures               |
| <img src=".github/icons/tailwindcss.svg" alt="" width="22" height="22"> Tailwind CSS     | Compile responsive utilities from `src/styles.css` during the build   |
| <img src=".github/icons/editorconfig.svg" alt="" width="22" height="22"> EditorConfig    | Editor settings and line endings                                      |
| <img src=".github/icons/prettier.svg" alt="" width="22" height="22"> Prettier            | Consistent formatting, indentation and line endings                   |
| <img src=".github/icons/githubactions.svg" alt="" width="22" height="22"> GitHub Actions | Run checks on pull requests and pushes to main                        |

Icons from [Simple Icons](https://simpleicons.org/) and [Devicon](https://devicon.dev/). The tsx badge is custom.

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
3. Run `pnpm run format` and `pnpm run check`. Commit `pnpm-lock.yaml` with dependency changes. Leave the generated `docs/app.js` and `docs/style.css` out of Git.
4. Use [Conventional Commits](https://www.conventionalcommits.org/), such as `fix(auth): reject expired sessions` or `feat(filters): add language selection`.
5. Open a pull request with a summary, test results and screenshots for visual changes. Describe any changes to permissions or data handling.

## Writing style

Use clear language without emojis or em dashes. Follow [AGENTS.md](AGENTS.md) when using coding agents.

## Safe testing

Mock GitHub in tests. Keep credentials, OAuth codes, cookies and private repository details out of commits, logs and screenshots. Use disposable repositories for manual visibility changes. Report security issues privately to the maintainer.

Contributions are licensed under the [MIT License](LICENSE).
