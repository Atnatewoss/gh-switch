# Repository instructions

Apply these instructions throughout GH Switch.

## Style

- Use plain English. Avoid em dashes, emojis, decorative symbols and filler in code, comments, documentation, UI copy, commit messages and pull requests.
- Follow Conventional Commits. Use a short imperative summary and a scope when useful.
- Keep changes focused. Follow the existing strict TypeScript and Prettier conventions.

## Development

- Use pnpm and the version pinned in package.json. Keep pnpm-lock.yaml current.
- Keep application logic in src/, the function entry point in api/ and tests in tests/.
- Do not commit generated docs/app.js, credentials, environment files, OAuth codes, cookies or private repository data.
- Preserve the review step, least-privilege access and session isolation. Mock GitHub for automated tests.

## Verification

- Add regression coverage for bug fixes and tests for new behavior.
- Run pnpm run check after every change set, including documentation edits, before committing. Fix failures and rerun the full check. Never bypass failing checks.
- Inspect the diff before committing. Report checks performed, failures, and anything left unverified. Distinguish mocked tests from live verification.
- Do not change real repository visibility as part of a test without explicit permission for that repository.
