# Contributing to wrapper-scionos

Thanks for your interest in wrapper-scionos, the open-source console that connects Claude Code, Claude Desktop, Claude Cowork, Codex CLI, Codex App and OpenCode to compatible models through [RouterLab](https://routerlab.ch/en/scionos-wrapper).

## Before you start

- **Bugs and questions** — open an issue with the matching template. Include your operating system, Node.js version (`node --version`), wrapper version, the tool you launched, and the exact error message. **Never paste your RouterLab API key** or any token into an issue, a log, or a screenshot.
- **Security issues** — do not open a public issue. See [SECURITY.md](./SECURITY.md).
- **Larger changes** — open an issue first to discuss the direction before writing code.

## Development setup

Requirements: Node.js **24.x**.

```bash
git clone https://github.com/ScioNos/wrapper-scionos.git
cd wrapper-scionos
npm ci
npm test
```

## Pull requests

- Keep changes focused: one topic per pull request.
- Add or update tests for behaviour changes, and make sure `npm test` passes.
- Update the documentation (`README.md`, `README.fr.md`, `README.de.md`, `docs/`) when behaviour or user-facing text changes. The three README languages should stay in sync.
- Describe in the pull request what changed, why, and how you verified it.

## Documentation and translations

Fixes to the README files, the technical reference, and the French/German translations are welcome — they are the first thing new users read. If you fix a sentence in one language, check whether the other two need the same fix.
