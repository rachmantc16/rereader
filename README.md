# ReReader

A keyboard-first RSS reader in the spirit of Google Reader — the feed aggregator Google shut down in 2013. ReReader runs entirely in the browser as a static web app: no build step, no server, no account required.

## Features

- **Three-pane layout** — feed list on the left, article list in the centre, reading pane on the right, all visible simultaneously on viewports ≥ 1024 px wide.
- **Keyboard-driven navigation** — every common action is reachable with a single key (see shortcuts table below).
- **Bundled demo feeds** — three feeds with 13 realistic articles load on first visit so the app works immediately with no configuration.
- **Offline by default** — zero outbound network requests during normal operation. Works from a USB stick, a `file://` URL, or any static CDN.
- **Read / starred state** — persisted to `localStorage` under the `rr:` namespace. Survives page refresh. Falls back to in-memory state gracefully if storage is unavailable.
- **Search and filter** — type to filter the article list by title or body text. Matches are highlighted inline. Press `/` to focus the search box, `Escape` to clear it.
- **Mark all as read** — one-click button in the article list header marks every article in the active feed as read and updates all unread counts.
- **OPML import** — import your existing feed subscriptions from any OPML file. Feeds are added without duplicates; each imported feed gets sample articles so the UI is immediately usable.
- **Help overlay** — press `?` at any time to see the full shortcut reference.
- **Dark theme** with a Halloween / Kiroween orange accent (`#F06A00`).

## Running locally

```bash
# Any static file server works. Python 3 is the simplest:
cd rereader
python3 -m http.server 8080

# Then open:
# http://localhost:8080
```

You can also open `index.html` directly as a `file://` URL in Chrome or Firefox. Safari requires a local server for ES module imports from `file://`.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `j` | Next article |
| `k` | Previous article |
| `o` or `Enter` | Open selected article in reading pane |
| `s` | Toggle star on selected article |
| `m` | Toggle read / unread on selected article |
| `r` | Reset demo data, clear all read and starred state |
| `/` | Focus the search box |
| `Escape` | Clear search / close help overlay |
| `?` | Toggle keyboard shortcut overlay |

Navigation keys (`j`, `k`, `o`, `s`, `m`, `r`) are suppressed while the search box has focus so they type normally.

## Project structure

```
rereader/
├── index.html              — Single entry point; full HTML skeleton for all three panes
├── css/
│   └── style.css           — All styles; no external CSS loaded
├── js/
│   ├── app.js              — Entry point: imports all modules, bootstraps on DOMContentLoaded
│   ├── data.js             — Static demo feed and article data (3 feeds, 13 articles)
│   ├── state.js            — localStorage adapter for read/starred state
│   ├── ui.js               — DOM rendering: feed list, article list, reading pane
│   ├── keyboard.js         — Global keydown handler and shortcut dispatch
│   └── opml.js             — OPML file reader and in-browser XML parser
├── tests/
│   └── run-tests.mjs       — Dependency-free Node.js test runner (195 assertions)
├── .kiro/
│   ├── specs/rereader/
│   │   ├── requirements.md — Full product requirements
│   │   ├── design.md       — Architecture and data models
│   │   └── tasks.md        — Phased implementation plan
│   ├── steering/
│   │   ├── product.md      — Product purpose and philosophy
│   │   ├── tech.md         — Technical constraints
│   │   └── structure.md    — File structure rules
│   └── hooks/
│       └── no-external-urls.kiro.md — Agent hook: scans saved files for CDN references
├── README.md
└── LICENSE
```

## Running the tests

```bash
node tests/run-tests.mjs
```

The test script requires Node.js 18+ (for native ES module support). It exercises:

- Demo data invariants: ≥ 3 feeds, ≥ 12 articles, unique ids, correct feedIds, YYYY-MM-DD dates, body length.
- OPML parser: valid OPML, mixed valid/invalid outlines, text-attribute fallback, non-XML input, no-feeds input.
- Deduplication logic: case-insensitive URL comparison.
- Search filter: completeness (every result matches), soundness (no non-matching result), case insensitivity.
- Unread count: all-unread, all-read, mixed.
- Keyboard navigation boundary clamping: verified for list lengths 1–50 and explicit edge cases.
- Search highlight: match found, character count preserved, empty-query passthrough.

## How Kiro was used

ReReader was built spec-first using [Kiro](https://kiro.dev).

**Specification phase.** Kiro generated three spec files in `.kiro/specs/rereader/`:

- `requirements.md` — 42 acceptance criteria across 8 requirements areas (bundled data, layout, state persistence, keyboard navigation, OPML import, search, mark-all-read, offline constraints).
- `design.md` — Architecture decisions table, module dependency diagram, full public API signatures for each of the six JS modules, data models, localStorage schema, error handling strategy, and eight formal correctness properties.
- `tasks.md` — A 15-task phased implementation plan with sub-tasks, requirement traceability links, and a dependency wave graph.

**Steering docs.** Three files in `.kiro/steering/` constrain every AI-generated edit:

- `product.md` — purpose, audience, design philosophy, non-goals.
- `tech.md` — hard constraints (no npm, no CDN, no build step, no backend, localStorage only).
- `structure.md` — exact file layout and per-file rules (what each module may export, what it may not import).

**Agent hook.** `.kiro/hooks/no-external-urls.kiro.md` registers a file-save hook. After any `.js`, `.css`, or `.html` file is saved, Kiro scans it for external URL references — CDN imports, remote fonts, `fetch` calls to outside URLs — and reports violations inline. This enforces the offline-first constraint without requiring a CI pipeline.

**Implementation.** Kiro implemented all 15 core tasks from `tasks.md` end to end: writing all source files, the Node test runner, this README, and the LICENSE. The tasks.md checkboxes were ticked as each task completed.

The spec-driven workflow meant the implementation had a clear contract to validate against at each step, rather than inferring intent from a free-form prompt. The correctness properties in `design.md` directly shaped the test coverage in `tests/run-tests.mjs`.
