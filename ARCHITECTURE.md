# Architecture Note — Ajaia Docs

## The product slice I chose

Within a 4–6 hour box, I optimised for one complete loop a reviewer can verify
in two minutes: **create → format → autosave → upload a file → share with a
role → switch user → see exactly the access you granted (and nothing more).**
Everything that did not serve that loop was cut deliberately, not accidentally.

## Stack and why

- **Node.js standard library only** (`http`, `fs`) for the backend and
  **vanilla HTML/CSS/JS** for the frontend. Zero dependencies means
  `node server.js` runs anywhere with no install step, no build, and no paid
  service — reviewers cannot be blocked by setup. A framework (Next.js/React +
  an editor library) would have spent a large share of the timebox on wiring
  rather than product behaviour.
- **Editor:** `contenteditable` + `document.execCommand` for bold/italic/
  underline/headings/lists. It is deprecated-but-universally-supported; the
  tradeoff is accepted consciously for this scope and isolated behind the
  toolbar handlers, so swapping in ProseMirror/TipTap later touches one place.
- **Persistence:** a JSON file (`data/db.json`) written atomically
  (write-temp-then-rename) so a crash mid-save cannot corrupt the store.
  SQLite/Postgres would be the production choice; at this scale the file store
  keeps the data model inspectable — a reviewer can open it and see documents,
  owners, and shares. The access rules live in `lib.js`, independent of storage.
- **One frontend, two modes:** the same `index.html` talks to the REST API when
  served by Node, and falls back to a `localStorage` store with identical
  rules when statically hosted. That is how the live demo link works with no
  server to pay for, while the local run demonstrates the real full stack.
  The UI labels which mode it is in; nothing is faked silently.

## Access model (the part I refused to fake)

- Every document has one **owner**; shares carry a **role**: `editor` or `viewer`.
- Authorization is enforced **on the server** for every route: viewers get
  HTTP 403 on edit, non-owners get 403 on share/delete, strangers cannot read.
  The UI mirrors the rules (read-only editor, disabled buttons) but is never
  the only line of defence. An automated test proves the viewer-403 path.
- Identity is mocked with seeded users and a user switcher — real auth
  (sessions/OAuth) was cut because it adds setup friction for reviewers while
  teaching nothing about the document/sharing logic being evaluated. The seam
  is clean: replace "userId from request" with "userId from session".

## Safety and validation

- Stored rich text passes an **allowlist HTML sanitizer** (formatting tags
  only, all attributes stripped, script/style content removed) on the server,
  so a crafted document cannot inject script into another user's browser.
- Uploads are limited to `.txt`/`.md`, max 1 MB, non-empty — validated on both
  client and server, with plain-language errors. Markdown conversion is a
  small, predictable subset (headings, lists, bold, italic) and escapes HTML
  before applying formatting.

## What I deprioritised, and why

| Cut | Why | Cost of adding later |
| --- | --- | --- |
| Real-time co-editing (CRDT/OT) | Largest complexity in Docs; a buggy version is worse than none | High — new sync layer |
| Real auth / passwords | Reviewer friction; logic under test is authorization | Low — session seam exists |
| `.docx` import | Needs a parser dependency; `.txt`/`.md` proves the workflow | Medium — add mammoth |
| Comments, version history | Nice, but secondary to sharing correctness | Medium |
| Database (Postgres/SQLite) | File store is inspectable and sufficient here | Low — `lib.js` is storage-agnostic |

## If I had another 2–4 hours

1. Real sessions (email + password or OAuth) replacing the user switcher.
2. Version history: snapshot on save, list + restore (data model already has
   timestamps; snapshots are an append-only list per document).
3. Presence indicators ("Priya is viewing") via polling — the cheap 20% of
   real-time that reviewers actually notice.
4. `.docx` import and PDF export; move the store to SQLite.
