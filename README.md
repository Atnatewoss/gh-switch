# <img src="docs/favicon.svg" width="36" height="36" alt=""> GH Switch

Review and change the visibility of multiple GitHub repositories in one place.

[Open GH Switch](https://gh-switch.vercel.app/) · [Contributing](CONTRIBUTING.md) · [MIT License](LICENSE)

## Using GH Switch

Try the sample repositories without signing in. Refresh the page to reset the demo.

1. Search by name or filter by visibility and inactivity.
2. Stage individual changes or select multiple repositories and choose **Make public** or **Make private**.
3. Open **Review changes** to check every repository and its target visibility. Apply the batch or discard it.

Live changes run individually. Some may succeed while others fail. Publishing can expose sensitive history, and visibility changes can permanently remove stars and watchers.

## Getting started

Use Node.js 24 and pnpm 10.28.0. Access to the private repository is required.

```sh
git clone https://github.com/Atnatewoss/gh-switch.git
cd gh-switch
pnpm install --frozen-lockfile
pnpm start
```

Open [localhost:3030](http://localhost:3030). The local server runs the static demo without credentials. Sign-in links open the hosted app. Restart the server after editing source files.

## Development

| Command                 | Purpose                                               |
| ----------------------- | ----------------------------------------------------- |
| `pnpm run check`        | Run every CI check                                    |
| `pnpm run lint`         | Check TypeScript with Oxlint                          |
| `pnpm run format`       | Apply Prettier formatting                             |
| `pnpm run format:check` | Check formatting without editing files                |
| `pnpm run build`        | Type-check the project and compile the browser script |
| `pnpm test`             | Run tests with mocked GitHub responses                |

## Project structure

- `src/app.ts` handles the repository list and staged changes.
- `src/api/` contains authentication and GitHub API logic.
- `api/[action].ts` exposes the handler at the existing production routes.
- `src/server.ts` serves the local demo.
- `docs/` holds static assets and the generated browser script.
- `tests/` contains automated tests.

## Privacy and permissions

GH Switch requests repository metadata and administration access. GitHub bundles visibility changes with broader administrative privileges, including deletion. Grant access only to the repositories you want to manage.

The app uses an encrypted HttpOnly session cookie with a 30-minute inactivity limit. It does not request private source code or email permissions. Signing out clears the browser cookie. To remove access, review installations and authorizations in [GitHub Applications](https://github.com/settings/applications).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development workflow, testing expectations and commit conventions.

## License

[MIT](LICENSE) © 2026 Atnatewoss
