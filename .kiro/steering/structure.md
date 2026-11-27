# ReReader — Project File Structure Steering

## Intended Layout

```
rereader/
├── index.html                  # Single entry point — the complete app
├── css/
│   └── style.css               # All styles; no external CSS loaded
├── js/
│   ├── app.js                  # Entry point: imports all modules, bootstraps on DOMContentLoaded
│   ├── data.js                 # Static demo feed and article data
│   ├── state.js                # localStorage adapter for read/starred state
│   ├── ui.js                   # DOM rendering: Feed_List, Article_List, Reading_Pane
│   ├── keyboard.js             # Global keydown handler and shortcut dispatch
│   └── opml.js                 # OPML file reader and in-browser XML parser
├── .kiro/
│   ├── specs/
│   │   └── rereader/
│   │       ├── requirements.md
│   │       ├── design.md
│   │       └── tasks.md
│   └── steering/
│       ├── product.md          # Product purpose and philosophy
│       ├── tech.md             # Technical constraints
│       └── structure.md        # This file
└── README.md                   # Optional: brief description and usage instructions
```

## Rules for Each File

### `index.html`
- One file; contains the full HTML skeleton for all three panes
- Loads `css/style.css` via a `<link>` tag
- Loads `js/app.js` as `<script type="module">` — the only script tag needed
- No inline `<script>` blocks other than the module entry point
- No external resources (no CDN links, no Google Fonts)

### `css/style.css`
- One file; all styles live here
- No `@import` rules that load from a URL
- Variables for the accent colour and background defined as CSS custom properties at `:root`

### `js/app.js`
- Imports from all other JS modules
- Calls `init()` or equivalent bootstrap on `DOMContentLoaded`
- Wires module-to-module communication via custom DOM events on `document`
- Contains no rendering or business logic itself — delegates entirely to other modules

### `js/data.js`
- Exports: `FEEDS` (array of Feed objects) and `ARTICLES` (array of Article objects), or a single `DEMO_DATA` object
- No async code — all data is synchronous static literals
- Each Feed has at least 2 articles; total article count is at least 12 across at least 3 feeds
- Article bodies should be realistic prose (100–300 words), not lorem ipsum

### `js/state.js`
- Exports: `loadState()`, `saveState()`, `getReadState(id)`, `setReadState(id, bool)`, `getStarredState(id)`, `setStarredState(id, bool)`, `markAllRead(feedId, articleIds)`
- Handles `localStorage` unavailability by falling back to a module-level in-memory Map
- Storage key: `rr:state`

### `js/ui.js`
- Exports: `renderFeedList(feeds, state)`, `renderArticleList(articles, state, query)`, `renderReadingPane(article, state)`
- Each render function is pure relative to the DOM: it replaces the target element's children and returns nothing
- Empty-state messages are rendered by these functions when inputs are null or empty

### `js/keyboard.js`
- Exports: `initKeyboard(handlers)` where `handlers` is an object mapping shortcut names to callbacks
- Listens on `document` keydown; suppresses shortcuts when a text input has focus
- Does not import `ui.js` or `state.js` directly — communicates only via the callbacks passed to it

### `js/opml.js`
- Exports: `parseOPML(fileText)` → `{ feeds: Feed[], skipped: number }` or throws a typed error
- Uses `DOMParser` (available in all target browsers without a flag)
- No side effects; callers (app.js) handle the returned data and display messages

## What Does Not Belong Here

- No `node_modules/` directory
- No `package.json`, `package-lock.json`, or `yarn.lock`
- No `webpack.config.js`, `vite.config.js`, `rollup.config.js`, or any build config
- No `.babelrc`, `tsconfig.json`, or transpiler config
- No `dist/` or `build/` output directories
- No server files (`server.js`, `Dockerfile`, etc.)

The project root should stay flat and readable. A new contributor should be able to open `index.html` in a browser and have a fully working app within two seconds.
