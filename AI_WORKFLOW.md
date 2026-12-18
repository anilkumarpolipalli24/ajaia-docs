# AI-Native Workflow Note

## Tools used

- **Muse (Meta's personal AI agent, Muse Spark model)** — primary coding
  partner for this assignment: scaffolding, implementation, tests, and drafts
  of the written deliverables.
- I also regularly use ChatGPT, Claude / Claude Code, Cursor, GitHub Copilot,
  Gemini, n8n and Lovable in my normal workflow for coding assistance,
  debugging, research and prototyping; for this submission the build itself was
  done with Muse so the workflow below describes one verifiable process.

## Where AI materially sped up the work

- **Boilerplate and breadth:** the REST routing, the two-mode data layer
  (server API + static-hosting fallback), the Markdown-subset converter, and
  the UI layout/CSS were generated quickly, which left the time budget for
  decisions and verification instead of typing.
- **Test generation:** AI drafted unit and API end-to-end tests alongside the
  features, including the security-critical "viewer edit must return 403" case.
- **Documentation:** README/architecture/submission drafts were produced from
  the actual code and then corrected against it, instead of written from memory.

## What I changed, rejected, or decided myself

- **Scope cuts were human decisions, not AI defaults:** zero-dependency Node
  instead of a framework stack, seeded mock auth instead of real login,
  `.txt`/`.md` upload instead of attempting `.docx`, and no real-time
  co-editing. AI will happily generate all of those; shipping them half-working
  would have weakened the submission.
- **Rejected "hide the button" security:** an early approach disabled editing
  in the UI for viewers. I required server-side enforcement (403) with a test,
  because UI-only checks are not access control.
- **Rejected trusting editor HTML:** required an allowlist sanitizer on the
  server before storage, so shared documents cannot carry injected script.
- **Rejected silent demo fakery:** the static live demo persists in the
  browser; the UI explicitly labels its mode and the README explains the
  difference from the server-backed local run.

## How correctness was verified

- `npm test` — 5 automated tests, all passing: HTML sanitizer, Markdown
  conversion, upload validation, role logic, and a full API flow
  (create → share as viewer → viewer edit rejected with 403 → shared document
  visible to the recipient → Markdown upload → persistence file written).
- Manual end-to-end pass of the reviewer journey: create/rename/format,
  autosave + refresh, upload `sample-upload.md`, share as editor and as
  viewer, switch users to confirm Owned vs Shared and read-only behaviour,
  revoke access, export Markdown, delete as owner.
- Error paths checked deliberately: wrong file type, empty file, unknown
  share email, empty title — each shows a clear message instead of failing silently.

## Judgment kept human

AI wrote most of the code; it did not choose the product slice, the tradeoffs,
or the definition of "done". Those — and the responsibility for every claim in
this submission — are mine.
