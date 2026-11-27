/**
 * ReReader — state module
 * Manages read/starred state in localStorage with in-memory fallback.
 * Key: rr:state → JSON object keyed by article id.
 */

const STORAGE_KEY = 'rr:state';

// In-memory store (always the source of truth; localStorage is a mirror)
let _state = {};
let _storageAvailable = true;

function _tryWrite() {
  if (!_storageAvailable) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(_state));
  } catch {
    _storageAvailable = false;
  }
}

/**
 * Load persisted state from localStorage. Must be called before rendering.
 * Falls back to empty state on parse error or missing storage.
 * @param {string[]} [articleIds] - optional list of known ids (unused, kept for API compat)
 */
export function initState(articleIds) {
  // Check availability with a probe write
  try {
    const probe = '__rr_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    _storageAvailable = true;
  } catch {
    _storageAvailable = false;
  }

  if (_storageAvailable) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          _state = parsed;
        }
      }
    } catch {
      _state = {};
    }
  }
}

/** @returns {boolean} */
export function isRead(articleId) {
  return !!(_state[articleId]?.read);
}

/** @returns {boolean} */
export function isStarred(articleId) {
  return !!(_state[articleId]?.starred);
}

/**
 * @param {string} articleId
 * @param {boolean} bool
 */
export function setRead(articleId, bool) {
  if (!_state[articleId]) _state[articleId] = { read: false, starred: false };
  _state[articleId].read = bool;
  _tryWrite();
}

/**
 * @param {string} articleId
 * @param {boolean} bool
 */
export function setStarred(articleId, bool) {
  if (!_state[articleId]) _state[articleId] = { read: false, starred: false };
  _state[articleId].starred = bool;
  _tryWrite();
}

/**
 * Clear all persisted and in-memory state.
 */
export function resetAll() {
  _state = {};
  if (_storageAvailable) {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      _storageAvailable = false;
    }
  }
}

/**
 * @returns {{ [articleId: string]: { read: boolean, starred: boolean } }}
 */
export function getAllState() {
  return { ..._state };
}

/** @returns {boolean} */
export function isStorageAvailable() {
  return _storageAvailable;
}
