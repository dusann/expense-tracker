# Expense Tracker

Personal, offline expense tracker. A monorepo (npm workspaces):

- `packages/core`: business logic shared by both apps (SQLite schema and repository, calculations, Excel export, backup)
- `apps/mobile`: Android app (Expo SDK 58, React Native, Expo Router)
- `apps/web`: desktop web app (Vite + React), hosted on Cloudflare Workers

```bash
npm install
npm run web        # web app at http://localhost:5173
npm run mobile     # Expo dev server; press a for Android
npm test && npm run typecheck && npm run lint
```

- Requirements, plan and design: `docs/` and `design/` (start with `docs/PLAN.md`).
- Project conventions for Claude Code: `CLAUDE.md`. Run `/next-milestone` to continue the plan.
