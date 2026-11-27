/**
 * ReReader — UI module
 * Owns DOM rendering for all three panes plus overlays.
 * Reads state from state.js synchronously; communicates via custom events.
 */

import * as state from './state.js';

// ─── Module state ────────────────────────────────────────────────────────────

let _feeds = [];          // all feeds currently in the feed list
let _currentFeedId = null;
let _currentArticleId = null;
let _articleIndex = -1;   // index within the filtered list
let _searchQuery = '';
let _filteredArticles = [];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function dispatch(name, detail = {}) {
  document.dispatchEvent(new CustomEvent(name, { detail }));
}

function esc(str) {
  // Escape HTML special characters for safe text insertion
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Highlight query occurrences in a plain-text string.
 * Returns an HTML string with matches wrapped in <mark>.
 */
function highlightText(text, query) {
  if (!query) return esc(text);
  const escaped = esc(text);
  const escapedQuery = esc(query);
  if (!escapedQuery) return escaped;
  // Case-insensitive replace, preserving original case
  const re = new RegExp(escapedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  return escaped.replace(re, (match) => `<mark>${match}</mark>`);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  // Accept YYYY-MM-DD or ISO 8601; return YYYY-MM-DD
  return String(dateStr).slice(0, 10);
}

function getUnreadCount(feed) {
  return feed.articles.filter(a => !state.isRead(a.id)).length;
}

function formatUnread(n) {
  if (n > 9999) return '9999+';
  return String(n);
}

function getActiveFeedArticles() {
  const feed = _feeds.find(f => f.id === _currentFeedId);
  if (!feed) return [];
  return feed.articles;
}

function applySearch(articles, query) {
  if (!query) return articles;
  const q = query.toLowerCase();
  return articles.filter(a =>
    a.title.toLowerCase().includes(q) ||
    (a.body || '').toLowerCase().includes(q)
  );
}

// ─── Feed List ────────────────────────────────────────────────────────────────

/**
 * Render the left-pane feed list.
 * @param {Feed[]} feeds
 */
export function renderFeedList(feeds) {
  _feeds = feeds;
  const container = document.getElementById('feed-list-items');
  if (!container) return;

  container.innerHTML = '';
  feeds.forEach(feed => {
    const unread = getUnreadCount(feed);
    const li = document.createElement('li');
    li.className = 'feed-item' + (feed.id === _currentFeedId ? ' rr-active' : '');
    li.dataset.feedId = feed.id;
    li.setAttribute('tabindex', '0');
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', feed.id === _currentFeedId ? 'true' : 'false');

    const titleSpan = document.createElement('span');
    titleSpan.className = 'feed-title';
    titleSpan.textContent = feed.title;

    const badgeSpan = document.createElement('span');
    badgeSpan.className = 'feed-unread' + (unread === 0 ? ' zero' : '');
    badgeSpan.textContent = formatUnread(unread);
    badgeSpan.setAttribute('aria-label', `${unread} unread`);

    li.append(titleSpan, badgeSpan);

    li.addEventListener('click', () => {
      dispatch('rr:feed-selected', { feedId: feed.id });
    });
    li.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dispatch('rr:feed-selected', { feedId: feed.id });
      }
    });

    container.appendChild(li);
  });
}

/**
 * Update unread badges without full re-render.
 */
function refreshUnreadBadges() {
  const container = document.getElementById('feed-list-items');
  if (!container) return;
  _feeds.forEach(feed => {
    const li = container.querySelector(`[data-feed-id="${feed.id}"]`);
    if (!li) return;
    const badge = li.querySelector('.feed-unread');
    if (!badge) return;
    const unread = getUnreadCount(feed);
    badge.textContent = formatUnread(unread);
    badge.className = 'feed-unread' + (unread === 0 ? ' zero' : '');
  });
}

/**
 * Append imported feeds to the existing feed list.
 * @param {Feed[]} newFeeds
 */
export function appendFeeds(newFeeds) {
  _feeds = [..._feeds, ...newFeeds];
  renderFeedList(_feeds);
}

// ─── Article List ─────────────────────────────────────────────────────────────

/**
 * Render the centre-pane article list for the current feed.
 * @param {Feed|null} feed
 */
export function renderArticleList(feed) {
  const container = document.getElementById('article-list-items');
  const header = document.getElementById('article-list-header');
  if (!container) return;

  if (!feed) {
    container.innerHTML = '<li class="empty-state">Select a feed to see its articles.</li>';
    if (header) header.innerHTML = '';
    renderMarkAllButton(null);
    return;
  }

  _currentFeedId = feed.id;

  // Sync search box label
  const searchBox = document.getElementById('search-box');
  if (searchBox) {
    searchBox.setAttribute('placeholder', `Search ${feed.title}…`);
  }

  const articles = applySearch(feed.articles, _searchQuery);
  _filteredArticles = articles;

  container.innerHTML = '';

  if (feed.articles.length === 0) {
    container.innerHTML = '<li class="empty-state">This feed has no articles.</li>';
    renderMarkAllButton(feed);
    return;
  }

  if (articles.length === 0) {
    container.innerHTML = '<li class="empty-state">No results for that search.</li>';
    renderMarkAllButton(feed);
    return;
  }

  articles.forEach((article, idx) => {
    const li = buildArticleRow(article, idx);
    container.appendChild(li);
  });

  renderMarkAllButton(feed);

  // Re-select active article if still in filtered list
  const newIdx = articles.findIndex(a => a.id === _currentArticleId);
  if (newIdx >= 0) {
    _articleIndex = newIdx;
    highlightArticleRow(newIdx);
  } else {
    _articleIndex = -1;
    _currentArticleId = null;
  }
}

function buildArticleRow(article, idx) {
  const isRead = state.isRead(article.id);
  const isStarred = state.isStarred(article.id);

  const li = document.createElement('li');
  li.className = 'article-item' + (isRead ? ' read' : ' unread');
  if (article.id === _currentArticleId) li.classList.add('rr-active');
  li.dataset.articleId = article.id;
  li.dataset.idx = String(idx);
  li.setAttribute('tabindex', '0');
  li.setAttribute('role', 'option');
  li.setAttribute('aria-selected', article.id === _currentArticleId ? 'true' : 'false');

  const titleHtml = highlightText(article.title, _searchQuery);

  li.innerHTML = `
    <span class="article-title">${titleHtml}</span>
    <span class="article-meta">
      <span class="article-date">${esc(formatDate(article.date))}</span>
      ${isStarred ? '<span class="article-star" aria-label="Starred">★</span>' : ''}
    </span>
  `;

  li.addEventListener('click', () => {
    dispatch('rr:article-selected', { feedId: article.feedId, articleId: article.id });
  });
  li.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      dispatch('rr:article-selected', { feedId: article.feedId, articleId: article.id });
    }
  });

  return li;
}

/** Highlight the article row at index idx and ensure it's visible. */
function highlightArticleRow(idx) {
  const container = document.getElementById('article-list-items');
  if (!container) return;
  Array.from(container.querySelectorAll('.article-item')).forEach((el, i) => {
    el.classList.toggle('rr-active', i === idx);
    el.setAttribute('aria-selected', i === idx ? 'true' : 'false');
  });
  const active = container.querySelector('.article-item.rr-active');
  if (active) active.scrollIntoView({ block: 'nearest' });
}

/** Update a single article row's read/star styling without full re-render. */
function refreshArticleRow(articleId) {
  const container = document.getElementById('article-list-items');
  if (!container) return;
  const li = container.querySelector(`[data-article-id="${articleId}"]`);
  if (!li) return;

  const isRead = state.isRead(articleId);
  const isStarred = state.isStarred(articleId);
  li.classList.toggle('read', isRead);
  li.classList.toggle('unread', !isRead);

  const meta = li.querySelector('.article-meta');
  if (meta) {
    const existingStar = meta.querySelector('.article-star');
    if (isStarred && !existingStar) {
      const star = document.createElement('span');
      star.className = 'article-star';
      star.setAttribute('aria-label', 'Starred');
      star.textContent = '★';
      meta.appendChild(star);
    } else if (!isStarred && existingStar) {
      existingStar.remove();
    }
  }
}

// ─── Mark All as Read button ───────────────────────────────────────────────────

function renderMarkAllButton(feed) {
  const headerEl = document.getElementById('article-list-header');
  if (!headerEl) return;

  if (!feed) {
    headerEl.innerHTML = '';
    return;
  }

  const unread = getUnreadCount(feed);

  let btn = headerEl.querySelector('#mark-all-btn');
  if (!btn) {
    headerEl.innerHTML = `<button id="mark-all-btn" class="mark-all-btn" type="button">Mark all as read</button>`;
    btn = headerEl.querySelector('#mark-all-btn');
    btn.addEventListener('click', () => {
      dispatch('rr:mark-all', { feedId: feed.id });
    });
  }
  btn.disabled = unread === 0;
  btn.setAttribute('aria-disabled', unread === 0 ? 'true' : 'false');
}

// ─── Reading Pane ─────────────────────────────────────────────────────────────

/**
 * Render the right-pane reading pane.
 * @param {Article|null} article
 */
export function renderReadingPane(article) {
  const pane = document.getElementById('reading-pane-content');
  if (!pane) return;

  if (!article) {
    pane.innerHTML = '<p class="empty-state">Select an article to read it.</p>';
    return;
  }

  const body = article.body
    ? article.body
    : '<p class="empty-state">No content is available for this article.</p>';

  const urlHtml = article.url
    ? `<a class="article-external-link" href="${esc(article.url)}" target="_blank" rel="noopener noreferrer">View original ↗</a>`
    : '';

  pane.innerHTML = `
    <article class="reading-article">
      <h1 class="reading-title">${esc(article.title)}</h1>
      <div class="reading-meta">
        <span class="reading-date">${esc(formatDate(article.date))}</span>
        ${urlHtml}
      </div>
      <div class="reading-body">${body}</div>
    </article>
  `;
}

// ─── Help Overlay ─────────────────────────────────────────────────────────────

export function showHelpOverlay() {
  const overlay = document.getElementById('help-overlay');
  if (!overlay) return;
  overlay.hidden = false;
  overlay.focus();
}

export function hideHelpOverlay() {
  const overlay = document.getElementById('help-overlay');
  if (!overlay) return;
  overlay.hidden = true;
}

export function isHelpVisible() {
  const overlay = document.getElementById('help-overlay');
  return overlay ? !overlay.hidden : false;
}

// ─── Accessors / mutators ─────────────────────────────────────────────────────

export function getCurrentFeed() {
  return _feeds.find(f => f.id === _currentFeedId) ?? null;
}

export function getCurrentArticle() {
  if (_articleIndex < 0 || _articleIndex >= _filteredArticles.length) return null;
  return _filteredArticles[_articleIndex] ?? null;
}

export function getArticleIndex() {
  return _articleIndex;
}

export function setArticleIndex(n) {
  _articleIndex = n;
  if (n >= 0 && n < _filteredArticles.length) {
    _currentArticleId = _filteredArticles[n].id;
  }
  highlightArticleRow(n);
}

export function clearSearch() {
  _searchQuery = '';
  const searchBox = document.getElementById('search-box');
  if (searchBox) searchBox.value = '';
  hideSearchLimitMsg();
}

// ─── Search ───────────────────────────────────────────────────────────────────

function hideSearchLimitMsg() {
  const msg = document.getElementById('search-limit-msg');
  if (msg) msg.hidden = true;
}

function showSearchLimitMsg() {
  const msg = document.getElementById('search-limit-msg');
  if (msg) msg.hidden = false;
}

/**
 * Wire the search box input event. Called from app.js.
 */
export function initSearch() {
  const searchBox = document.getElementById('search-box');
  if (!searchBox) return;

  searchBox.addEventListener('input', () => {
    const MAX = 200;
    let val = searchBox.value;

    if (val.length > MAX) {
      searchBox.value = val.slice(0, MAX);
      val = searchBox.value;
      showSearchLimitMsg();
    } else {
      hideSearchLimitMsg();
    }

    _searchQuery = val;
    dispatch('rr:search', { query: val });

    const feed = getCurrentFeed();
    if (feed) renderArticleList(feed);
  });
}

// ─── Event wiring (called from app.js) ────────────────────────────────────────

/**
 * Wire all document-level custom events that ui.js needs to handle.
 * Called once from app.js.
 */
export function wireEvents() {

  // Feed selected
  document.addEventListener('rr:feed-selected', (e) => {
    const { feedId } = e.detail;
    _currentFeedId = feedId;
    _currentArticleId = null;
    _articleIndex = -1;
    clearSearch();

    const feed = _feeds.find(f => f.id === feedId);

    // Update active class in feed list
    const feedListItems = document.getElementById('feed-list-items');
    if (feedListItems) {
      Array.from(feedListItems.querySelectorAll('.feed-item')).forEach(li => {
        const active = li.dataset.feedId === feedId;
        li.classList.toggle('rr-active', active);
        li.setAttribute('aria-selected', active ? 'true' : 'false');
      });
    }

    renderArticleList(feed ?? null);
    renderReadingPane(null);
  });

  // Article selected
  document.addEventListener('rr:article-selected', (e) => {
    const { articleId } = e.detail;
    _currentArticleId = articleId;

    const idx = _filteredArticles.findIndex(a => a.id === articleId);
    if (idx >= 0) _articleIndex = idx;

    // Mark read
    state.setRead(articleId, true);
    refreshArticleRow(articleId);
    refreshUnreadBadges();
    renderMarkAllButton(getCurrentFeed());

    highlightArticleRow(_articleIndex);

    // Find full article object (may be in any feed)
    let article = null;
    for (const feed of _feeds) {
      article = feed.articles.find(a => a.id === articleId);
      if (article) break;
    }
    renderReadingPane(article ?? null);
  });

  // Keyboard navigation
  document.addEventListener('rr:navigate', (e) => {
    const { direction } = e.detail;
    if (_filteredArticles.length === 0) return;

    let next = _articleIndex;
    if (direction === 'next') {
      next = Math.min(_articleIndex + 1, _filteredArticles.length - 1);
      if (_articleIndex < 0) next = 0;
    } else if (direction === 'prev') {
      next = Math.max(_articleIndex - 1, 0);
    }

    if (next === _articleIndex && _articleIndex >= 0) return; // already at boundary

    if (_articleIndex < 0 && direction === 'prev') return; // nothing selected yet

    _articleIndex = next;
    _currentArticleId = _filteredArticles[next].id;
    highlightArticleRow(next);
  });

  // Open / Enter
  document.addEventListener('rr:open', () => {
    if (_filteredArticles.length === 0) return;
    if (_articleIndex < 0) {
      // Auto-select first if nothing selected
      _articleIndex = 0;
    }
    const article = _filteredArticles[_articleIndex];
    if (!article) return;
    dispatch('rr:article-selected', { feedId: article.feedId, articleId: article.id });
  });

  // Star
  document.addEventListener('rr:star', () => {
    if (_filteredArticles.length === 0 || _articleIndex < 0) return;
    const article = _filteredArticles[_articleIndex];
    if (!article) return;
    state.setStarred(article.id, !state.isStarred(article.id));
    refreshArticleRow(article.id);
  });

  // Mark toggle
  document.addEventListener('rr:mark', () => {
    if (_filteredArticles.length === 0 || _articleIndex < 0) return;
    const article = _filteredArticles[_articleIndex];
    if (!article) return;
    state.setRead(article.id, !state.isRead(article.id));
    refreshArticleRow(article.id);
    refreshUnreadBadges();
    renderMarkAllButton(getCurrentFeed());
  });

  // Mark all as read
  document.addEventListener('rr:mark-all', (e) => {
    const { feedId } = e.detail;
    const feed = _feeds.find(f => f.id === feedId);
    if (!feed) return;
    feed.articles.forEach(a => state.setRead(a.id, true));
    refreshArticleRow; // force each row refresh
    // Re-render article list to update all rows
    renderArticleList(feed);
    refreshUnreadBadges();
  });

  // Help overlay
  document.addEventListener('rr:help', () => {
    if (isHelpVisible()) hideHelpOverlay();
    else showHelpOverlay();
  });

  // Search escape
  document.addEventListener('rr:search-escape', () => {
    clearSearch();
    const feed = getCurrentFeed();
    if (feed) renderArticleList(feed);
    // Return focus to article list
    const container = document.getElementById('article-list-items');
    if (container) {
      const active = container.querySelector('.article-item.rr-active') || container.querySelector('.article-item');
      if (active) active.focus();
    }
  });

  // Focus search
  document.addEventListener('rr:focus-search', () => {
    const searchBox = document.getElementById('search-box');
    if (searchBox) searchBox.focus();
  });
}
