# Submission — Ajaia AI-Native Full Stack Developer Assignment

**Candidate:** Anil Polipalli
**Live product URL:** https://anilkumarpolipalli24.github.io/ajaia-docs/
**Walkthrough video:** see `walkthrough-video.txt`
**Run locally:** `cd ajaia-docs && npm start` → http://localhost:3000 (Node 18+, no install step)
**Tests:** `npm test` → 5 passing

## Exactly what is included

```
ajaia-docs/
  README.md            Setup, seeded users, API, what works, limitations
  ARCHITECTURE.md      Priorities, tradeoffs, what was cut and why
  AI_WORKFLOW.md       AI tools used, what was changed/rejected, verification
  SUBMISSION.md        This file
  walkthrough-video.txt  Video URL
  server.js            Node.js REST API + static server (zero dependencies)
  lib.js               Sanitizer, Markdown converter, roles, seed data
  public/index.html    Frontend (index.html at root is the same file, for static hosting)
  test/app.test.js     5 automated tests (unit + API end-to-end)
  sample-upload.md     Try the upload flow with this file
  package.json         start/test scripts
```

## Seeded test accounts (no passwords — use the user switcher, top right)

- `anil@ajaia.demo` — owner of the welcome document
- `priya@ajaia.demo` — editor on Anil's document; owner of a doc shared back to Anil as viewer
- `rahul@ajaia.demo` — nothing shared initially; share something with him to test

Suggested 2-minute review: as Anil, edit/format the welcome doc → upload
`sample-upload.md` → share a document with `rahul@ajaia.demo` as **viewer** →
switch to Rahul → confirm it appears under "Shared with me" and is read-only →
switch back and revoke access.

## What is working

- Create / rename / delete / search documents; Owned vs Shared separation with role badges
- Rich text: bold, italic, underline, H1/H2, bulleted/numbered lists, undo/redo; debounced autosave
- Upload `.txt`/`.md` (≤1 MB) → new editable document, Markdown formatting converted
- Sharing by email with editor/viewer roles, role change and revoke, enforced server-side (403)
- Persistence after refresh/restart (JSON store locally; browser storage on the static live demo)
- Export to Markdown; validation and plain-language error handling; HTML sanitization
- 5 automated tests, all passing

## What is incomplete / intentionally deprioritised

- Authentication is mocked (seeded users, no passwords/sessions) — authorization logic is real
- No real-time co-editing, comments, or version history
- `.docx` upload not supported (`.txt`/`.md` only, stated in the UI)
- JSON file store instead of a database; live demo persists per-browser rather than on a server

## With another 2–4 hours I would build

1. Real sessions/auth replacing the user switcher
2. Version history (snapshot on save, restore)
3. Presence indicators via polling
4. `.docx` import + PDF export, and move persistence to SQLite
