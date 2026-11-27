# Implementation Plan: ReReader

## Overview

Implement ReReader as a dependency-free, static single-page RSS reader with a three-pane layout, localStorage persistence, keyboard-first navigation, OPML import, article search, and property-based tests for all eight correctness properties. The app is six ES modules loaded from a single `index.html` with no build step.

## Tasks

- [x] 1. Project scaffold
  - Create `index.html` at the workspace root with `<script type="module" src="js/app.js">`, a `<link>` to `css/style.css`, and the three-pane skeleton (`#feed-list`, `#article-list`, `#reading-pane` divs) plus the OPML file input, search box placeholder, and help-overlay placeholder
  - Create empty stub files: `css/style.css`, `js/app.js`, `js/data.js`, `js/state.js`, `js/ui.js`, `js/keyboard.js`, `js/opml.js`
  - _Requirements: 8.1, 8.5_

- [x] 2. Demo data module
  - [x] 2.1 Implement `js/data.js` with the frozen `DEMO_FEEDS` array
    - Define at least three `Feed` objects with `id`, `title`, `url`, and `articles` fields
    - Distribute at least twelve `Article` objects across the feeds (each feed has ≥ 2 articles); each article has `id`, `feedId`, `title`, `body` (2–4 paragraphs), `date` (YYYY-MM-DD), and optional `url`
    - Export `DEMO_FEEDS` as a named export; no functions, no network calls
    - _Requirements: 1.1, 1.2, 1.3_

- [x] 3. State module
  - [x] 3.1 Implement `js/state.js` with `localStorage` persistence
    - Implement `initState(articleIds)` — reads `rr:state` from `localStorage`, merges into an in-memory map, falls back to empty map on parse error
    - Implement `isRead(articleId)`, `isStarred(articleId)`, `setRead(articleId, bool)`, `setStarred(articleId, bool)`, `resetAll()`, `getAllState()`, `isStorageAvailable()`
    - All `localStorage` calls must be wrapped in try/catch; on first failure set `_storageAvailable = false` and continue with the in-memory map
    - Keys follow the `rr:` namespace; the entire state object is serialized as one JSON string under `rr:state`
    - Article ids used as keys exactly as supplied (no transformation)
    - _Requirements: 3.1, 3.4, 3.6, 3.7, 3.8_

  - [ ]* 3.2 Write property test for state round-trip fidelity
    - **Property 1: State round-trip fidelity**
    - Generate arbitrary `articleId` strings and `{ read, starred }` boolean pairs; write via `setRead`/`setStarred`, serialize to JSON (simulating `localStorage`), restore via `initState`, assert equality
    - `// Feature: rereader, Property 1: state round-trip fidelity`
    - **Validates: Requirements 3.1, 3.4, 3.6, 3.8**

- [x] 4. UI — Feed List pane
  - [x] 4.1 Implement `renderFeedList(feeds)` in `js/ui.js`
    - Render one row per feed showing `feed.title` and its `Unread_Count`; cap display at "9999+" when count exceeds 9999
    - Highlight the active feed row with the `rr-active` class
    - Dispatch `rr:feed-selected { feedId }` on row click
    - If no feed is selected, render the "Select a feed to see its articles." placeholder in `#article-list`
    - _Requirements: 2.2, 2.10_

  - [ ]* 4.2 Write property test for unread count accuracy
    - **Property 2: Unread count accuracy**
    - Generate arrays of articles with random `read` states; assert the computed unread count equals `articles.filter(a => !isRead(a.id)).length`
    - `// Feature: rereader, Property 2: unread count accuracy`
    - **Validates: Requirements 2.2, 3.3, 7.5**

- [x] 5. UI — Article List pane with read/unread styling
  - [x] 5.1 Implement `renderArticleList(feed)` in `js/ui.js`
    - Render one row per article with `article.title`, source feed name, and `article.date` formatted as YYYY-MM-DD
    - Apply full-opacity style to unread articles; apply ≤ 60% opacity (or equivalent distinct style) to read articles within 100 ms of state change
    - Show a star icon element in the row only when `isStarred(article.id)` is true
    - Dispatch `rr:article-selected { feedId, articleId }` on row click
    - Display "This feed has no articles." when the active feed has zero articles
    - _Requirements: 2.3, 3.2, 3.5_

  - [x] 5.2 Wire `rr:article-selected` in `js/state.js`
    - On `rr:article-selected`, call `setRead(articleId, true)` and re-render the affected article row and feed unread count within 100 ms
    - _Requirements: 3.1, 3.3_

- [x] 6. UI — Reading Pane
  - [x] 6.1 Implement `renderReadingPane(article)` in `js/ui.js`
    - Render `article.title`, date as YYYY-MM-DD, and `article.body` (allow safe inline HTML: `<p>`, `<a>`, `<strong>`, `<em>`)
    - If `article.body` is empty, null, or undefined, render "No content is available for this article."
    - If no article is selected, render "Select an article to read it."
    - Update pane within 100 ms of `rr:article-selected`
    - _Requirements: 2.4, 2.6, 2.11_

- [x] 7. Dark theme and Kiroween accent CSS
  - Implement `css/style.css` with a full dark theme (HSL lightness ≤ 20% background) and an orange accent in the range #E05A00–#FF8C00 applied to active feed, active article highlight, and icon buttons
  - Three-pane flex layout: `#feed-list` left, `#article-list` centre, `#reading-pane` right; all three visible simultaneously on viewports ≥ 1024 px wide
  - No external fonts, images, or CSS frameworks — all styles self-contained
  - _Requirements: 2.1, 2.7, 2.8, 2.9_

- [x] 8. Keyboard handler
  - [x] 8.1 Implement `initKeyboard()` in `js/keyboard.js`
    - Attach a single `keydown` listener to `document`
    - Map `j` → `rr:navigate {direction:'next'}`, `k` → `rr:navigate {direction:'prev'}`, `o`/`Enter` → `rr:open {}`, `s` → `rr:star {}`, `m` → `rr:mark {}`, `r` → `rr:reload {}`, `?` → `rr:help {}`
    - Suppress navigation keys (`j`, `k`, `o`, `s`, `m`, `r`) when the Search_Box has focus, passing them through as text input
    - Map `/` (when no text input is focused) to focus the Search_Box without dispatching an event
    - Map `Escape` (Search_Box focused) to clear the search and return focus to the article list
    - Map `Escape` (Help_Overlay visible) to dispatch `rr:help {}`
    - Take no action for `j`, `k`, `o`, `s`, `m` when the article list is empty
    - _Requirements: 4.1–4.14_

  - [x] 8.2 Wire navigation events in `js/ui.js`
    - On `rr:navigate {direction:'next'}`, advance active article index; clamp at last article (no wrap)
    - On `rr:navigate {direction:'prev'}`, retreat active article index; clamp at first article (no wrap)
    - On `rr:open {}`, open the active article in the Reading Pane and set its Read_State to `true`
    - On `rr:star {}`, toggle the Starred_State of the active article
    - On `rr:mark {}`, toggle the Read_State of the active article without opening it
    - On `rr:reload {}`, call `state.resetAll()`, reload `DEMO_FEEDS`, and re-render Feed_List and Article_List
    - _Requirements: 4.1–4.9_

  - [ ]* 8.3 Write property test for keyboard navigation boundary clamping
    - **Property 8: Keyboard navigation boundary clamping**
    - Generate a list length N (1–100) and starting index; apply an arbitrary sequence of next/prev steps; assert resulting index is always in [0, N−1]
    - `// Feature: rereader, Property 8: keyboard navigation boundary clamping`
    - **Validates: Requirements 4.3, 4.4**

- [x] 9. Help overlay
  - [x] 9.1 Implement `showHelpOverlay()`, `hideHelpOverlay()`, and `isHelpVisible()` in `js/ui.js`
    - Render a modal panel listing every keyboard shortcut from Requirement 4 paired with a ≤ 10-word description
    - Toggle visibility on `rr:help {}`; close also on `Escape` while overlay is visible
    - _Requirements: 4.10, 4.12, 4.13_

- [x] 10. Mark all as read
  - [x] 10.1 Add "Mark all as read" button to the Article_List header in `js/ui.js`
    - Show the button only when the active feed has ≥ 1 unread article; disable (not hide) when all articles are read
    - On click, call `state.setRead(id, true)` for every article in the feed, persist to `localStorage`, apply read visual treatment to all rows within 100 ms, and update the Feed_List unread count to 0 within 100 ms
    - If `localStorage` write fails, display an error message and retain in-memory state
    - _Requirements: 7.1–7.7_

  - [ ]* 10.2 Write property test for mark-all-as-read
    - **Property 7: Mark-all-as-read sets every article**
    - Generate a feed with N articles and random initial read states; apply mark-all; assert `isRead` returns `true` for every article and the unread count is 0
    - `// Feature: rereader, Property 7: mark-all-as-read sets every article`
    - **Validates: Requirements 7.2, 7.3, 7.5**

- [x] 11. Checkpoint — core features complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Search and filter with highlight
  - [x] 12.1 Add Search_Box input element above `#article-list` and implement the filter function in `js/ui.js`
    - On `input` event, filter articles whose `title` or `body` contains the query as a case-insensitive substring; update the list within 150 ms per keystroke
    - When the query is empty, show all articles in the active feed
    - When the active feed changes, clear the Search_Box and show the unfiltered list
    - When no articles match, display an empty-state message
    - Reject characters beyond the 200th and display "Search limit reached (200 characters)" inline
    - Dispatch `rr:search { query }` on each update for other components to consume
    - _Requirements: 6.1–6.5, 6.7, 6.8_

  - [x] 12.2 Implement search result highlight in article row rendering
    - Wrap each occurrence of the matched substring in a highlight element (`<mark>`) in the rendered article title
    - Preserve total character count of the title across the split (no characters added or dropped)
    - _Requirements: 6.9_

  - [x] 12.3 Implement `/` shortcut to focus Search_Box (already mapped in `keyboard.js`; wire focus in `ui.js`)
    - When `/` is pressed with no text input focused, move keyboard focus into the Search_Box
    - When `Escape` is pressed while Search_Box has focus, clear the box and return focus to the Article_List
    - _Requirements: 6.6, 6.7_

  - [ ]* 12.4 Write property test for search filter completeness and soundness
    - **Property 3: Search filter completeness and soundness**
    - Generate arrays of articles with random titles/bodies and random query strings; assert every result contains the query (case-insensitive) in title or body, and no non-matching article appears
    - `// Feature: rereader, Property 3: search filter completeness and soundness`
    - **Validates: Requirements 6.2, 6.3**

  - [ ]* 12.5 Write property test for search highlight coverage
    - **Property 4: Search highlight coverage**
    - Generate title strings and query strings known to be substrings of those titles; assert the highlighted output wraps the match and that concatenating the plain-text parts equals the original title
    - `// Feature: rereader, Property 4: search highlight coverage`
    - **Validates: Requirements 6.9**

- [x] 13. OPML import parser
  - [x] 13.1 Implement `parseOPML(file)` in `js/opml.js`
    - Use `DOMParser` to parse the file content as XML; no network requests
    - Extract all `<outline xmlUrl="...">` elements; use `title` attribute (falling back to `text`) as feed title and `xmlUrl` as feed URL
    - Resolve with `{ feeds, added, skipped }` on success
    - Reject with `{ code: 'NOT_XML' }` if the file is not valid XML; reject with `{ code: 'NO_FEEDS' }` if valid XML contains zero `<outline xmlUrl>` elements
    - Silently skip outlines without `xmlUrl`; count them in `skipped`
    - _Requirements: 5.2, 5.6, 5.7, 5.8, 5.10_

  - [x] 13.2 Wire OPML import in `js/app.js` and `js/ui.js`
    - Add a visible file-chooser button in the Feed_List pane accepting `.opml` and `.xml` files
    - On successful parse, deduplicate feeds (case-insensitive URL comparison) against existing feeds, call `ui.appendFeeds(newFeeds)`, and populate each new feed with articles from a matching-domain bundled feed or the default bundled feed
    - Display confirmation: "Added N feed(s)." or "Added N feed(s). M outline(s) skipped (no feed URL)."
    - Display inline error messages for `NOT_XML` and `NO_FEEDS` rejection codes adjacent to the import button (not replacing the feed list)
    - _Requirements: 5.1, 5.3, 5.4, 5.5, 5.9, 5.11_

  - [ ]* 13.3 Write property test for OPML extraction completeness
    - **Property 5: OPML extraction completeness**
    - Generate N random `{ xmlUrl, title }` pairs; build a synthetic OPML XML string; parse with `parseOPML`; assert exactly N feeds with matching `url` and `title` values
    - `// Feature: rereader, Property 5: OPML extraction completeness`
    - **Validates: Requirements 5.2, 5.10**

  - [ ]* 13.4 Write property test for OPML deduplication
    - **Property 6: OPML deduplication**
    - Generate an existing feed list and an OPML file with a mix of new and duplicate URLs (varying case); assert the merged list contains no two entries with the same URL under case-insensitive comparison
    - `// Feature: rereader, Property 6: OPML deduplication`
    - **Validates: Requirements 5.5**

- [x] 14. App bootstrap and integration wiring
  - [x] 14.1 Implement `js/app.js` to bootstrap all modules in the correct order
    - Import all modules; call `state.initState(allArticleIds)` first; then `ui.renderFeedList(DEMO_FEEDS)`; select the first feed and call `ui.renderArticleList`; call `keyboard.initKeyboard()`
    - Wire OPML file-input `change` event → `opml.parseOPML` → deduplication → `ui.appendFeeds`
    - After `initState`, if `state.isStorageAvailable()` is `false`, render a dismissible session banner: "Your browser does not support persistent storage. Read and starred states will be lost on refresh."
    - _Requirements: 1.4, 1.5, 3.6, 8.3, 8.6_

  - [x] 14.2 Verify all empty states and error messages are rendered correctly
    - Confirm "Select a feed to see its articles." appears when no feed is selected
    - Confirm "This feed has no articles." appears when the active feed is empty
    - Confirm "Select an article to read it." appears when no article is selected
    - Confirm "No content is available for this article." appears for articles with empty body
    - Confirm OPML error messages appear inline and do not disrupt the feed list
    - _Requirements: 2.4, 2.10, 2.11, 5.6, 5.7_

  - [x] 14.3 Verify offline and static-hosting constraints
    - Confirm zero outbound network requests during normal operation using bundled feeds
    - Confirm the app opens correctly from a `file://` URL
    - Confirm no build step or package manager is required
    - _Requirements: 1.3, 1.6, 8.1–8.5_

- [x] 15. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use **fast-check** with a minimum of 100 iterations per property
- Tag each property test: `// Feature: rereader, Property {N}: {property_text}`
- Checkpoints ensure incremental validation at logical break points
- The design document contains the full public API signatures for each module; consult it during implementation

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["4.1"] },
    { "id": 5, "tasks": ["4.2", "5.1"] },
    { "id": 6, "tasks": ["5.2", "6.1"] },
    { "id": 7, "tasks": ["7"] },
    { "id": 8, "tasks": ["8.1"] },
    { "id": 9, "tasks": ["8.2"] },
    { "id": 10, "tasks": ["8.3", "9.1"] },
    { "id": 11, "tasks": ["10.1"] },
    { "id": 12, "tasks": ["10.2"] },
    { "id": 13, "tasks": ["11"] },
    { "id": 14, "tasks": ["12.1"] },
    { "id": 15, "tasks": ["12.2", "12.3"] },
    { "id": 16, "tasks": ["12.4", "12.5"] },
    { "id": 17, "tasks": ["13.1"] },
    { "id": 18, "tasks": ["13.2"] },
    { "id": 19, "tasks": ["13.3", "13.4"] },
    { "id": 20, "tasks": ["14.1"] },
    { "id": 21, "tasks": ["14.2", "14.3"] },
    { "id": 22, "tasks": ["15"] }
  ]
}
```
