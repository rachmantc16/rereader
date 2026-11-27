# ReReader — Product Steering

## Purpose

ReReader is a modern resurrection of Google Reader, the RSS reader Google shut down in 2013. It brings back the experience that many readers still miss: a fast, keyboard-driven, three-pane interface where you can subscribe to feeds, scan article lists, and read without interruption.

The app is intentionally narrow in scope. It does not attempt to be a full-featured feed aggregator or a social reading platform. It is a personal, offline-capable reading tool that works from day one with no configuration, no account, and no network dependency.

## Audience

The primary user is someone who remembers Google Reader or who wants a distraction-free, keyboard-first reading experience. They are comfortable with single-key shortcuts (j/k for navigation, the same idiom used by Gmail, Vim, and Newsblur). They value speed, legibility, and stability over novelty.

## Design Philosophy

**Keyboard first.** Every action that a user performs regularly — moving between articles, opening, starring, marking read — must be reachable with a single key. Mouse interaction is a fallback, not a primary path.

**Works immediately.** The app ships with realistic bundled demo feeds so a first-time visitor can explore the full interface without configuration. There is no empty-state frustration on first load.

**Offline by default.** The app makes zero network requests during normal operation. It runs from a USB stick, a local folder, or a static CDN with equal reliability. Network availability is never a prerequisite.

**Minimal chrome.** The UI is a tool, not a product showcase. Three panes, clean typography, a dark theme with a single Halloween / Kiroween orange accent. No animations that add latency, no modals that interrupt flow, no onboarding wizards.

**State is personal.** Read and starred state are stored in the browser's localStorage. No account, no sync, no server. The user owns their reading history entirely.

## Tone

The app's name, "ReReader", is a quiet pun: it re-reads (resurrects) Google Reader, and it is a tool for re-readers — people who return to their feeds regularly. The Halloween / Kiroween accent colour is a nod to the Kiroween event context; it should feel festive without being garish.

## Non-Goals

- Real-time feed fetching from the internet (this is a static demo app)
- Multi-device sync
- Social features (sharing, comments, recommendations)
- Mobile-first layout (the three-pane layout targets desktop viewports ≥1024 px)
- Authentication or user accounts
