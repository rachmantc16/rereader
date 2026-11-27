# ReReader — Technical Constraints Steering

## Stack

ReReader is a **dependency-free vanilla web app**. The complete technology stack is:

- HTML5 (single `index.html` entry point)
- CSS3 (a single `css/style.css` file; no preprocessors)
- Vanilla JavaScript ES2020+ (native ES modules via `<script type="module">`)

That is the entire stack. No exceptions.

## Hard Constraints

These constraints are non-negotiable and must be enforced at every implementation task:

### No External Dependencies
- Zero npm packages, CDN imports, or third-party libraries
- No CSS frameworks (no Tailwind, Bootstrap, or similar)
- No JavaScript frameworks or libraries (no React, Vue, Alpine, htmx, or similar)
- No icon font CDN imports (use inline SVG or Unicode characters for icons)
- No web fonts loaded from a network (use the system font stack)

### No Build Step
- The source files must be directly loadable by the browser as written
- No transpilation (no Babel, TypeScript compilation, or esbuild)
- No bundling (no Webpack, Vite, Rollup, or similar)
- No minification step required for the app to function
- `index.html` opening in a browser tab must be the complete, working app

### No Backend
- No server-side code, no API endpoints, no databases
- No server-side rendering
- No authentication layer
- No WebSockets or server-sent events

### No Outbound Network Requests
- The app must not make any HTTP/HTTPS requests during normal operation with bundled feeds
- All data is static JavaScript objects defined in `js/data.js`
- OPML import is parsed entirely in the browser DOM parser; no feed URLs are fetched

### localStorage for Persistence
- Read state and starred state are persisted using `window.localStorage`
- Key schema: `rr:state` → JSON object keyed by article ID
- The app must handle `localStorage` being unavailable (private browsing, storage quota exceeded) by falling back to in-memory state without crashing
- No IndexedDB, sessionStorage, or cookies

## Module Structure

```
js/
  app.js       — entry point: wires modules together, bootstraps on DOMContentLoaded
  data.js      — static demo feed/article data, exported as named constants
  state.js     — localStorage adapter: get/set read state, starred state
  ui.js        — DOM rendering for all three panes plus empty states
  keyboard.js  — global keydown handler, shortcut dispatch
  opml.js      — OPML file reader and parser
```

Modules communicate via custom DOM events dispatched on `document`. No shared mutable global variables. No circular imports.

## Browser Targets

The app must function correctly in the current stable versions of:
- Google Chrome
- Mozilla Firefox
- Apple Safari

It is not required to support Internet Explorer or legacy Edge. ES2020 features (optional chaining, nullish coalescing, `Promise.allSettled`, `globalThis`) may be used freely.

## Performance Expectations

- Feed list → article list update: within 100 ms of feed selection
- Article list → reading pane update: within 100 ms of article selection
- Search filter: within 150 ms of each keystroke
- State restore on reload: within 200 ms, before first render

## Testing

Property-based tests are written as plain JavaScript functions that run in the browser console or in a minimal test harness (no Jest, Vitest, or Mocha). Tests import the same ES modules as the app. The fast-check library may be loaded as a local file copy placed in `js/vendor/fast-check.min.js` if the team chooses to use PBT — no CDN import.

## Styling Rules

- Background colour: HSL lightness ≤ 20% (enforces dark theme requirement)
- Accent colour: orange in the range #E05A00–#FF8C00 (Halloween / Kiroween palette)
- All CSS in `css/style.css`; no inline `style` attributes except for dynamically computed values
- System font stack: `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
