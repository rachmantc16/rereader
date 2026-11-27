---
name: no-external-urls
description: >
  After any JavaScript or CSS file is saved, scan the changed file for
  external URL references (CDN links, http/https imports, remote fonts).
  Report any violations so the developer can remove them before they ship.
when:
  - event: file_saved
    pattern: "**/*.{js,css,html}"
then: |
  Scan the saved file for any external URL references that would break the
  offline-first constraint of ReReader. Specifically, look for:

  1. Any `import` or `require` statement loading from an http/https URL
     (e.g. `import x from 'https://cdn.example.com/...'`)
  2. Any `<link>`, `<script>`, or `<img>` tag whose `href` or `src`
     attribute points to an external domain (not a relative path)
  3. Any `@import url(...)` in CSS that loads from an http/https URL
  4. Any `fetch(...)` or `XMLHttpRequest` call targeting an external URL
     during normal (non-user-initiated) operation
  5. Any Google Fonts, CDN font, or icon-font import

  If you find a violation, respond with:
    ⚠️  EXTERNAL URL DETECTED in <filename>:
    Line <N>: <offending line>
    Fix: <brief suggestion to replace with a local file or inline equivalent>

  If no violations are found, respond with:
    ✅  <filename> — no external URL references detected.

  Do not modify any file; only report findings.
---
