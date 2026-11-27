# Design Document

## Overview

ReReader is a dependency-free, single-page RSS reader that runs entirely in the browser. It has no backend, no build step, and no external dependencies. The app ships with bundled demo feeds so it works offline from first load, and it optionally accepts OPML imports to extend the feed list. All mutable state (read/unread marks, starred flags) is persisted to `localStorage`.

The design philosophy follows the same constraints as the requirements: static, keyboard-first, and visually modelled on Google Reader's three-pane layout with a dark Halloween/Kiroween accent palette.

### Key Design Decisions

| Decision | Choice | Rationale |
|---|---|---|
| Module strategy | ES modules via `<script type="module">` | Zero build step, clean separation, native browser support in all modern browsers |
| State persistence | `localStorage` with JSON serialization | No server needed; survives page refresh; falls back to in-memory gracefully |
| Event coordination | Custom DOM events on `document` | Decouples modules without a framework; avoids tight import chains |
| Rendering | Direct DOM manipulation (no virtual DOM) | Keeps bundle size at zero; sufficient for the article-list scale |
| Feed data | Static JS objects in `data.js` | Zero network requests; deterministic offline behavior |

---

## Architecture

The app is six JavaScript modules loaded from a single `index.html`. Each module owns a single concern and communicates via dispatched custom events on `document`.

```
index.html
├── css/style.css          — All styling; dark theme + orange accent
└── js/
    ├── app.js             — Entry point; wires modules together; owns layout root
    ├── data.js            — Bundled demo feeds and articles (pure static data)
    ├── state.js           — Read/starred state; localStorage adapter
    ├── ui.js              — Three-pane rendering (Feed_List, Article_List, Reading_Pane)
    ├── keyboard.js        — Global keyboard handler; dispatches semantic actions
    └── opml.js            — OPML file parser; extracts feed metadata from XML
```

### Event Flow

```mermaid
sequenceDiagram
    participant KB as keyboard.js
    participant UI as ui.js
    participant ST as state.js
    participant DA as data.js
    participant OP as opml.js

    Note over KB: User presses j/k/o/s/m/r/?
    KB->>document: dispatch CustomEvent (rr:navigate, rr:open, rr:star, rr:mark, rr:reload, rr:help)
    document->>UI: event listener updates panes
    UI->>ST: reads/writes read & starred state
    ST->>localStorage: JSON.stringify / JSON.parse

    Note over OP: User imports OPML file
    OP->>document: dispatch rr:feeds-imported
    document->>UI: appends new feeds to Feed_List
```

### Custom Event Catalogue

| Event name | Payload | Producer | Consumer |
|---|---|---|---|
| `rr:feed-selected` | `{ feedId }` | ui.js | ui.js (article list) |
| `rr:article-selected` | `{ feedId, articleId }` | ui.js | ui.js (reading pane), state.js |
| `rr:navigate` | `{ direction: 'next' \| 'prev' }` | keyboard.js | ui.js |
| `rr:open` | `{}` | keyboard.js | ui.js |
| `rr:star` | `{}` | keyboard.js | state.js, ui.js |
| `rr:mark` | `{}` | keyboard.js | state.js, ui.js |
| `rr:reload` | `{}` | keyboard.js | app.js |
| `rr:help` | `{}` | keyboard.js | ui.js |
| `rr:search` | `{ query }` | ui.js | ui.js (article list) |
| `rr:feeds-imported` | `{ feeds: Feed[] }` | opml.js | app.js, ui.js |

---

## Components and Interfaces

### data.js — Data Layer

Exports a single frozen array `DEMO_FEEDS` of `Feed` objects with inline `articles` arrays. Contains no functions; it is pure data.

```js
// Public API
export const DEMO_FEEDS: Feed[]   // ≥3 feeds, ≥12 articles total
```

The bundled feeds cover distinct topics (tech news, science, culture) so the UI demo is representative. Each article has a realistic body of two to four paragraphs.

### state.js — State Store

Owns all mutable per-article state. Wraps `localStorage` with try/catch; falls back to a plain `Map` if storage is unavailable or throws.

```js
// Public API
export function initState(articles)      // loads persisted state from localStorage; must complete before Feed_List renders
export function isRead(articleId)        // → boolean
export function isStarred(articleId)     // → boolean
export function setRead(articleId, bool) // persists immediately
export function setStarred(articleId, bool) // persists immediately
export function resetAll()               // clears all state; used by rr:reload
export function getAllState()            // → { [articleId]: { read, starred } }
export function isStorageAvailable()     // → boolean; lets ui.js show the no-persist notice
```

`initState` must be called (and awaited) before any UI render so that read/starred flags are available synchronously.

### ui.js — Three-Pane UI

Owns the DOM for all three panes. Subscribes to custom events from `keyboard.js` and `opml.js`. Reads state from `state.js` synchronously.

```js
// Public API
export function renderFeedList(feeds)    // populates left pane
export function renderArticleList(feed)  // populates centre pane; respects current search query
export function renderReadingPane(article) // populates right pane
export function getCurrentFeed()         // → Feed | null
export function getCurrentArticle()      // → Article | null
export function setArticleIndex(n)       // programmatic selection (used by keyboard.js)
export function getArticleIndex()        // → number
export function showHelpOverlay()
export function hideHelpOverlay()
export function isHelpVisible()          // → boolean
export function appendFeeds(feeds)       // adds OPML-imported feeds without replacing existing
export function clearSearch()
```

Rendering functions perform direct DOM mutations — `innerHTML` for initial population, targeted attribute/class updates for state changes — to stay within the 100 ms visual-update budget.

### keyboard.js — Keyboard Handler

Attaches a single `keydown` listener to `document`. Checks whether the Search_Box has focus or the Help_Overlay is visible before deciding which action to take.

```js
// Public API
export function initKeyboard()   // attaches listener; called once from app.js
```

Internal mapping (key → event name):

| Key | Focus context | Event dispatched |
|---|---|---|
| `j` | article list / reading pane | `rr:navigate {direction:'next'}` |
| `k` | article list / reading pane | `rr:navigate {direction:'prev'}` |
| `o`, `Enter` | article list | `rr:open {}` |
| `s` | article list | `rr:star {}` |
| `m` | article list | `rr:mark {}` |
| `r` | article list | `rr:reload {}` |
| `?` | any | `rr:help {}` |
| `/` | no text input focused | focuses Search_Box (no event) |
| `Escape` | Search_Box focused | clears search, returns focus |
| `Escape` | Help_Overlay visible | `rr:help {}` (closes) |

### opml.js — OPML Parser

Parses a `File` object using the browser's `DOMParser`. Extracts all `<outline xmlUrl="...">` elements. Dispatches `rr:feeds-imported` with valid feeds and an error/status message for invalid or empty files.

```js
// Public API
export function parseOPML(file)   // → Promise<{ feeds: Feed[], added: number, skipped: number }>
                                  // rejects with { code: 'NOT_XML' | 'NO_FEEDS' }
```

Deduplication (case-insensitive URL comparison) is enforced by `app.js` before the feeds are appended to the feed list.

### app.js — Entry Point

Bootstraps the application:

1. Import all modules.
2. Call `state.initState(allArticleIds)` and await its completion.
3. Call `ui.renderFeedList(DEMO_FEEDS)`.
4. Select the first feed and call `ui.renderArticleList(feed)`.
5. Call `keyboard.initKeyboard()`.
6. Wire OPML file-input `change` event → `opml.parseOPML` → `ui.appendFeeds`.
7. If `state.isStorageAvailable()` returns `false`, display a one-time session notice.

---

## Data Models

### Feed

```js
/**
 * @typedef {Object} Feed
 * @property {string} id          - Stable identifier (slugified title or URL)
 * @property {string} title       - Display name shown in Feed_List
 * @property {string} url         - Canonical RSS feed URL (or domain placeholder for bundled feeds)
 * @property {Article[]} articles - Ordered array of articles; newest first
 */
```

### Article

```js
/**
 * @typedef {Object} Article
 * @property {string} id        - Globally unique identifier; used as localStorage key fragment
 *                                Falls back to canonical URL if no explicit id field
 * @property {string} feedId    - Parent Feed.id; enables cross-feed lookups
 * @property {string} title     - Article headline
 * @property {string} body      - Full article text (may contain safe inline HTML: <p>, <a>, <strong>, <em>)
 * @property {string} date      - ISO 8601 date string (YYYY-MM-DD)
 * @property {string} [url]     - Optional link to the original article
 */
```

### localStorage Schema

All keys are namespaced with the prefix `rr:` to avoid collisions with other apps on the same origin.

| Key | Value type | Description |
|---|---|---|
| `rr:state` | JSON string | Serialized `{ [articleId: string]: { read: boolean, starred: boolean } }` |

Single-key design keeps reads and writes atomic from the app's perspective. The entire state object is re-serialized on every write. For the article counts expected from demo + OPML data (tens to low hundreds) this is negligible.

```js
// Example stored value
{
  "tech-feed-article-001": { "read": true,  "starred": false },
  "sci-feed-article-003":  { "read": false, "starred": true  }
}
```

**Fallback:** If `localStorage.setItem` throws (e.g. storage quota exceeded or private-browsing restriction), `state.js` catches the exception, sets `_storageAvailable = false`, and continues with in-memory state only.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: State round-trip fidelity

*For any* article identifier and any combination of `read` and `starred` boolean values, serializing that state to `localStorage` and then deserializing it via `initState` SHALL produce an object whose `read` and `starred` values are identical to the original values.

**Validates: Requirements 3.1, 3.4, 3.6, 3.8**

---

### Property 2: Unread count accuracy

*For any* feed containing an arbitrary non-empty set of articles with arbitrary `read` states, the Unread_Count displayed in the Feed_List SHALL equal the exact number of articles in that feed whose `read` state is `false`.

**Validates: Requirements 2.2, 3.3, 7.5**

---

### Property 3: Search filter completeness and soundness

*For any* non-empty query string and any list of articles, every article returned by the filter function SHALL contain the query string as a case-insensitive substring of its `title` or `body`, and no article whose `title` and `body` both lack the query string SHALL appear in the results.

**Validates: Requirements 6.2, 6.3**

---

### Property 4: Search highlight coverage

*For any* article title that contains a match for the current search query, the rendered HTML string for that article row SHALL contain the matched substring wrapped in a highlight element, and the total character count of the title SHALL be preserved across the split.

**Validates: Requirements 6.9**

---

### Property 5: OPML extraction completeness

*For any* valid XML document containing N `<outline>` elements with an `xmlUrl` attribute, `parseOPML` SHALL return exactly N `Feed` objects, each carrying the `xmlUrl` value as its `url` and the `title` attribute (or `text` attribute fallback) as its `title`.

**Validates: Requirements 5.2, 5.10**

---

### Property 6: OPML deduplication

*For any* existing feed list and any OPML file, after import the resulting feed list SHALL contain no two entries whose `url` values are equal under case-insensitive comparison.

**Validates: Requirements 5.5**

---

### Property 7: Mark-all-as-read sets every article

*For any* active feed with an arbitrary mix of read and unread articles, after the "Mark all as read" action is applied, `isRead(id)` SHALL return `true` for every article in that feed, and the Unread_Count SHALL be zero.

**Validates: Requirements 7.2, 7.3, 7.5**

---

### Property 8: Keyboard navigation boundary clamping

*For any* article list of length N (N ≥ 1), repeatedly pressing `j` from any position SHALL never advance the selected index beyond N − 1, and repeatedly pressing `k` SHALL never reduce the selected index below 0.

**Validates: Requirements 4.3, 4.4**

---

## Error Handling

### localStorage unavailability (Requirements 3.7, 7.7, 8.6)

`state.js` wraps every `localStorage` call in a try/catch. On first failure it sets an internal flag `_storageAvailable = false` and switches all subsequent reads/writes to an in-memory `Map`. `app.js` checks this flag after `initState` and renders a dismissible banner: *"Your browser does not support persistent storage. Read and starred states will be lost on refresh."* The banner appears at most once per session.

### OPML parse errors (Requirements 5.6, 5.7)

`opml.js` rejects its promise with a typed error code:

- `NOT_XML` — file content could not be parsed as XML by `DOMParser`
- `NO_FEEDS` — parsed successfully but zero `<outline xmlUrl>` elements found

`app.js` catches these and renders an inline error message adjacent to the import control. The message is visually distinct (red-orange accent, not the standard orange) and does not replace or disrupt the existing feed list.

### Mixed valid/invalid OPML outlines (Requirement 5.10)

Outlines without `xmlUrl` are silently skipped during extraction. After import, `app.js` renders a summary: *"Added 3 feed(s). 2 outline(s) skipped (no feed URL)."*

### Empty / no-content articles (Requirement 2.4)

If `article.body` is an empty string, `null`, or `undefined`, `ui.js` renders the placeholder: *"No content is available for this article."*

### No feed / no article selected (Requirements 2.10, 2.11)

- Feed_List selected but Article_List has zero articles: render *"This feed has no articles."*
- No feed selected: render *"Select a feed to see its articles."*
- No article selected: render *"Select an article to read it."*

### Search input overflow (Requirement 6.8)

The Search_Box `input` event handler trims input to 200 characters and displays an inline indicator *"Search limit reached (200 characters)"* whenever the user attempts to type beyond that point.

---

## Testing Strategy

### Unit Tests

Unit tests cover deterministic logic with concrete examples:

- `state.js`: set/get read and starred state; `resetAll` clears state; `initState` restores from a pre-populated mock `localStorage`.
- `opml.js`: valid OPML with 3 feeds; OPML with mixed valid/invalid outlines; non-XML string; valid XML with no `xmlUrl` outlines.
- Search filter function: exact match, case-insensitive match, no-match, empty query returns all.
- Unread count calculation: mixed read/unread feed; all-read feed returns 0.
- Keyboard handler: key presses while Search_Box focused do not fire navigation events; Escape closes Help_Overlay.

### Property-Based Tests

Property-based testing is appropriate here because:

- `state.js` is a pure serialization/deserialization layer with a large key-space
- The search filter function operates over arbitrary string inputs
- The OPML parser processes arbitrary XML structure
- Navigation clamping must hold for any list length and any starting position

Use **fast-check** (the most widely adopted PBT library for JavaScript) for all property tests. Configure each test to run a minimum of 100 iterations.

Tag format for each test: `// Feature: rereader, Property {N}: {property_text}`

#### Property test implementations

**Property 1 — State round-trip fidelity**
Generate arbitrary `articleId` strings and arbitrary `{ read, starred }` boolean pairs. Write via `setRead`/`setStarred`, serialize to a JSON string (simulating `localStorage`), deserialize via `initState`, then assert equality.
`// Feature: rereader, Property 1: state round-trip fidelity`

**Property 2 — Unread count accuracy**
Generate arrays of `Article` objects with randomly assigned `read` states. Assert that the count function returns `articles.filter(a => !isRead(a.id)).length`.
`// Feature: rereader, Property 2: unread count accuracy`

**Property 3 — Search filter completeness and soundness**
Generate arrays of articles with random titles/bodies and random query strings. Assert that every result contains the query (case-insensitive) in title or body, and no non-matching article is included.
`// Feature: rereader, Property 3: search filter completeness and soundness`

**Property 4 — Search highlight coverage**
Generate article title strings and query strings that are known substrings of those titles. Assert that the highlighted output contains a highlight wrapper around the match and that concatenating the plain-text parts of the output equals the original title.
`// Feature: rereader, Property 4: search highlight coverage`

**Property 5 — OPML extraction completeness**
Generate N random `{ xmlUrl, title }` pairs, build a synthetic OPML XML string from them, parse with `parseOPML`, and assert the result contains exactly N feeds with matching `url` and `title` values.
`// Feature: rereader, Property 5: OPML extraction completeness`

**Property 6 — OPML deduplication**
Generate an existing feed list and an OPML file containing a mix of new and duplicate URLs (varying case). Assert the merged list contains no duplicates under case-insensitive URL comparison.
`// Feature: rereader, Property 6: OPML deduplication`

**Property 7 — Mark-all-as-read**
Generate a feed with N articles with random initial read states. Apply `markAllRead(feedId)`. Assert `isRead` returns `true` for every article and the unread count is 0.
`// Feature: rereader, Property 7: mark-all-as-read sets every article`

**Property 8 — Keyboard navigation boundary clamping**
Generate a list of length N (1–100) and a starting index. Apply an arbitrary sequence of `j` and `k` presses. Assert the resulting index is always in `[0, N-1]`.
`// Feature: rereader, Property 8: keyboard navigation boundary clamping`

### Integration / Smoke Tests

These are run with 1–3 concrete examples because they verify wiring or external-service behavior, not logic variation:

- App loads from `file://` URL with no network: Feed_List is populated, Article_List shows articles, keyboard shortcuts respond.
- `localStorage` polyfill disabled: app renders without crashing and shows the no-persist notice exactly once.
- OPML import of a real OPML fixture file: correct feed count in Feed_List.
