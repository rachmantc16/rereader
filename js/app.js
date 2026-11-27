/**
 * ReReader — application entry point
 * Imports all modules, bootstraps on DOMContentLoaded, wires events.
 */

import { DEMO_FEEDS } from './data.js';
import * as state from './state.js';
import * as ui from './ui.js';
import { initKeyboard } from './keyboard.js';
import { parseOPML } from './opml.js';

// Collect all article ids from demo data for state initialisation
function collectArticleIds(feeds) {
  return feeds.flatMap(f => f.articles.map(a => a.id));
}

// Deep-clone demo feeds so reloading restores the original data
function cloneFeeds(feeds) {
  return feeds.map(f => ({
    ...f,
    articles: f.articles.map(a => ({ ...a }))
  }));
}

// Assign sample articles to an imported feed
function populateImportedFeed(feed, allFeeds) {
  if (feed.articles && feed.articles.length > 0) return feed;

  // Try domain match
  let donor = null;
  try {
    const importedHost = new URL(feed.url).hostname;
    donor = allFeeds.find(f => {
      try { return new URL(f.url).hostname === importedHost; } catch { return false; }
    });
  } catch { /* ignore malformed urls */ }

  // Fall back to first bundled feed
  if (!donor) donor = allFeeds[0];

  if (donor && donor.articles.length > 0) {
    feed.articles = donor.articles.map((a, i) => ({
      ...a,
      id: `${feed.id}-sample-${i}`,
      feedId: feed.id,
      title: `[Sample] ${a.title}`
    }));
  }

  return feed;
}

let _currentFeeds = cloneFeeds(DEMO_FEEDS);

function getAllFeeds() { return _currentFeeds; }

// ─── Storage banner ───────────────────────────────────────────────────────────

function showStorageBanner() {
  const banner = document.getElementById('storage-banner');
  if (!banner) return;
  banner.hidden = false;
  const dismiss = banner.querySelector('#storage-banner-dismiss');
  if (dismiss) {
    dismiss.addEventListener('click', () => { banner.hidden = true; }, { once: true });
  }
}

// ─── OPML import ──────────────────────────────────────────────────────────────

function handleOPMLImport(file) {
  const statusEl = document.getElementById('opml-status');

  const reader = new FileReader();
  reader.onload = async (evt) => {
    const text = evt.target.result;
    try {
      const { feeds, added, skipped } = await parseOPML(text);

      // Deduplicate against existing feeds (case-insensitive URL)
      const existingUrls = new Set(_currentFeeds.map(f => f.url.toLowerCase()));
      const newFeeds = feeds
        .filter(f => !existingUrls.has(f.url.toLowerCase()))
        .map(f => populateImportedFeed(f, DEMO_FEEDS));

      const actualAdded = newFeeds.length;
      const duplicates = added - actualAdded;

      newFeeds.forEach(f => _currentFeeds.push(f));

      if (newFeeds.length > 0) {
        ui.renderFeedList(_currentFeeds);
      }

      let msg = `Added ${actualAdded} feed(s).`;
      if (skipped > 0) msg += ` ${skipped} outline(s) skipped (no feed URL).`;
      if (duplicates > 0) msg += ` ${duplicates} duplicate(s) ignored.`;

      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.className = 'opml-status success';
        statusEl.hidden = false;
      }
    } catch (err) {
      let msg = 'Could not import file.';
      if (err && err.code === 'NOT_XML') {
        msg = 'Error: file is not valid XML.';
      } else if (err && err.code === 'NO_FEEDS') {
        msg = 'Error: no feeds found in this file.';
      }
      if (statusEl) {
        statusEl.textContent = msg;
        statusEl.className = 'opml-status error';
        statusEl.hidden = false;
      }
    }
  };
  reader.onerror = () => {
    if (statusEl) {
      statusEl.textContent = 'Error: could not read file.';
      statusEl.className = 'opml-status error';
      statusEl.hidden = false;
    }
  };
  reader.readAsText(file);
}

// ─── Reload handler ───────────────────────────────────────────────────────────

function handleReload() {
  state.resetAll();
  _currentFeeds = cloneFeeds(DEMO_FEEDS);
  state.initState(collectArticleIds(_currentFeeds));
  ui.renderFeedList(_currentFeeds);
  document.dispatchEvent(new CustomEvent('rr:feed-selected', { detail: { feedId: _currentFeeds[0].id } }));
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialise state from localStorage
  state.initState(collectArticleIds(_currentFeeds));

  // 2. Wire UI events before rendering
  ui.wireEvents();
  ui.initSearch();

  // 3. Render feed list
  ui.renderFeedList(_currentFeeds);

  // 4. Auto-select first feed
  if (_currentFeeds.length > 0) {
    document.dispatchEvent(new CustomEvent('rr:feed-selected', {
      detail: { feedId: _currentFeeds[0].id }
    }));
  }

  // 5. Init keyboard
  initKeyboard();

  // 6. Wire reload
  document.addEventListener('rr:reload', handleReload);

  // 7. Wire OPML import
  const opmlInput = document.getElementById('opml-input');
  if (opmlInput) {
    opmlInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        handleOPMLImport(file);
        // Reset input so the same file can be re-imported
        opmlInput.value = '';
      }
    });
  }

  const opmlBtn = document.getElementById('opml-btn');
  if (opmlBtn) {
    opmlBtn.addEventListener('click', () => {
      const statusEl = document.getElementById('opml-status');
      if (statusEl) statusEl.hidden = true;
      opmlInput && opmlInput.click();
    });
  }

  // 8. Storage availability notice
  if (!state.isStorageAvailable()) {
    showStorageBanner();
  }

  // 9. Help overlay close button
  const helpClose = document.getElementById('help-close');
  if (helpClose) {
    helpClose.addEventListener('click', () => {
      ui.hideHelpOverlay();
    });
  }
});
