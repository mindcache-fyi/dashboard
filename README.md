# MindCache FYI — Dashboard

The web dashboard for [MindCache FYI](https://mindcache.fyi). Browse, read,
and manage the knowledge entries ("mindcaches") stored on your
[MindCache server](https://github.com/mindcache-fyi/server).

## Features

- List all mindcaches with briefs, source URLs, and timestamps
- Read full mindcache content rendered as Markdown
- Delete entries you no longer need
- Configure and test the server connection from the UI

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
```

## Desktop Mode

When embedded in the desktop app, build with `VITE_DESKTOP_MODE=true`:

```bash
VITE_DESKTOP_MODE=true pnpm build
```

In desktop mode, the dashboard infers the server URL from `window.location.origin`
(since the server itself serves the SPA) and hides the server settings UI. This
also works behind a tunnel with a random hostname. The desktop app's Makefile
passes this flag automatically when building the embedded dashboard.

```bash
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
