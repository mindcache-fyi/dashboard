# MindCache FYI — Dashboard

[![CI](https://github.com/mindcache-fyi/dashboard/actions/workflows/ci.yml/badge.svg)](https://github.com/mindcache-fyi/dashboard/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

The web dashboard for [MindCache FYI](https://mindcache.fyi). A calm place to
browse, read, and manage the knowledge entries ("mindcaches") stored on your
[MindCache server](https://github.com/mindcache-fyi/server).

MindCache is designed around *recall during active work*: the value of a
capture shows up later, when the context becomes useful again. The dashboard
is where you revisit what you've saved — browse by topic when you resume a
task, instead of rebuilding context from scratch.

## Features

- **Browse your mindcaches** — each note shows its brief and when it was last
  updated, so your most active knowledge is easy to spot
- **Read full content** — open a mindcache to read the knowledge entries
  distilled from your captures, together with the source conversations they
  came from, rendered as Markdown
- **Manage notes** — delete entries you no longer need and keep your
  knowledge base tidy as it grows
- **Server connection** — configure and test the server URL from the UI

## How it fits

The dashboard is a static SPA that talks to the server's REST API. Run this
repo yourself, or open the hosted version at
[dashboard.mindcache.fyi](https://dashboard.mindcache.fyi/) in any browser
and point it at your server. The dashboard never stores your data — it's a
view over your server.

## Requirements

A running MindCache server (defaults to `http://localhost:9000`, configurable
in the dashboard UI or via the `server` query parameter, e.g.
`http://localhost:8000/?server=http://127.0.0.1:9000`).

## Development

Built with React 19, Vite, and Tailwind CSS 4. Requires Node.js 24 and
pnpm 11+.

```bash
pnpm install
pnpm dev    # http://localhost:8000

pnpm typecheck    # type check
pnpm build        # production build (see dist/)
```

## Related Projects

- [mindcache-fyi/server](https://github.com/mindcache-fyi/server) — the
  knowledge-capture backend
- [mindcache-fyi/extension](https://github.com/mindcache-fyi/extension) — the
  browser extension that captures web context
- [mindcache.fyi](https://mindcache.fyi) — website and documentation

## License

[MIT](./LICENSE)
