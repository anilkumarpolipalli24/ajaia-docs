# Ajaia Docs — Lightweight Collaborative Document Editor

A small full-stack document editor inspired by Google Docs, built for the Ajaia
AI-Native Full Stack Developer assignment. It prioritises a coherent core —
create, format, autosave, upload, share with roles, and persistence — over
shallow coverage of every Docs feature.

**Live demo:** https://anilkumarpolipalli24.github.io/ajaia-docs/
(static hosting of the same frontend; in that mode documents persist in the
reviewer's browser via `localStorage`. Running locally, the Node server is the
source of truth and persists to a JSON file — see Architecture.)

## Run locally (no dependencies to install)

Requirements: Node.js 18+.

```bash
cd ajaia-docs
npm start          # or: node server.js
# open http://localhost:3000
npm test           # 5 automated tests (node --test)
```

There is no `npm install` step: the server uses only Node's standard library.
Documents are stored in `data/db.json` (created and seeded on first run;
delete it to reset). Set `PORT` or `DB_PATH` to override defaults.

## Seeded users (mock auth — switch user, top right)

| Name | Email | Notes |
| --- | --- | --- |
| Anil Polipalli | `anil@ajaia.demo` | Owns the welcome document, shared with Priya as editor |
| Priya Sharma | `priya@ajaia.demo` | Owns "Product notes", shared with Anil as viewer |
| Rahul Verma | `rahul@ajaia.demo` | Starts with nothing shared — good for testing sharing |

No passwords: this is a deliberate scope cut (see ARCHITECTURE.md). The
authorization logic is real and enforced on the server; only identity proof
is mocked.

## What works end to end

1. **Documents** — create, rename (click the title), delete (owner only),
   search, and a clear **Owned by me / Shared with me** split with role badges.
2. **Rich text** — bold, italic, underline, H1/H2/body text, bulleted and
   numbered lists, undo/redo, clear formatting. **Autosave** (debounced) with
   a visible save status and word count; formatting survives refresh/reopen.
3. **File upload** — upload a **`.txt` or `.md`** file (max 1 MB; other types
   are rejected with a clear message in the UI) and it becomes a new editable
   document. Markdown headings, lists, bold and italic are converted.
   Try the included `sample-upload.md`.
4. **Sharing with roles** — the owner grants access by email as **editor**
   (can change content) or **viewer** (read-only, enforced by the server with
   HTTP 403, not just hidden buttons), can change roles, and can revoke access.
5. **Persistence** — server mode: JSON file store with atomic writes, so
   documents and shares survive restarts. Static demo mode: `localStorage`.
6. **Stretch included** — role-based sharing and **Export to Markdown**.
7. **Validation & error handling** — unknown user/email, empty title/file,
   wrong file type, oversized upload, and permission errors all return clear
   messages shown in the UI; stored HTML is allowlist-sanitized server-side.

## API

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/users` | Seeded users |
| GET | `/api/docs?userId=` | Documents the user owns or is shared on |
| POST | `/api/docs` | Create document |
| GET / PUT / DELETE | `/api/docs/:id` | Read / update (editor+) / delete (owner) |
| POST | `/api/docs/:id/share` | Grant or change access (owner) |
| POST | `/api/docs/:id/unshare` | Revoke access (owner) |
| POST | `/api/upload` | Import `.txt`/`.md` as a new document |

## Project structure

```
server.js          HTTP server + REST API (Node standard library only)
lib.js             Sanitizer, Markdown converter, roles, seed data, validation
public/index.html  Frontend (also copied to ./index.html for static hosting)
test/app.test.js   Unit + API end-to-end tests
sample-upload.md   File to try the upload flow with
ARCHITECTURE.md    Decisions, tradeoffs, what was cut and why
AI_WORKFLOW.md     How AI tools were used and verified
SUBMISSION.md      Exactly what is included, what is incomplete, next steps
```

## Known limitations (deliberate)

- Mock auth (seeded users, no passwords/sessions); no real-time co-editing,
  comments, or version history; `.docx` import is not supported (`.txt`/`.md`
  only, stated in the UI); single-file JSON store instead of a database.
  Reasoning and the next 2–4 hours of work are in ARCHITECTURE.md / SUBMISSION.md.
