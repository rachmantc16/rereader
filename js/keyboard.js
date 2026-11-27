/**
 * ReReader — keyboard handler module
 * Attaches a single keydown listener and dispatches semantic custom events.
 * Does not import ui.js or state.js directly.
 */

function dispatch(name, detail = {}) {
  document.dispatchEvent(new CustomEvent(name, { detail }));
}

function isTextInputFocused() {
  const el = document.activeElement;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable;
}

function isSearchBoxFocused() {
  return document.activeElement === document.getElementById('search-box');
}

function isHelpVisible() {
  const overlay = document.getElementById('help-overlay');
  return overlay ? !overlay.hidden : false;
}

/**
 * Initialise the global keyboard handler.
 * Call once from app.js after DOM is ready.
 */
export function initKeyboard() {
  document.addEventListener('keydown', (e) => {
    // Never intercept modifier combos (Ctrl, Alt, Meta)
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const key = e.key;

    // Help overlay takes priority: ? and Escape close it
    if (isHelpVisible()) {
      if (key === '?' || key === 'Escape') {
        e.preventDefault();
        dispatch('rr:help');
      }
      return;
    }

    // Search box focused: only Escape is handled; everything else types normally
    if (isSearchBoxFocused()) {
      if (key === 'Escape') {
        e.preventDefault();
        dispatch('rr:search-escape');
      }
      return;
    }

    // Any other text input focused (not search box): pass through
    if (isTextInputFocused()) return;

    switch (key) {
      case 'j':
        e.preventDefault();
        dispatch('rr:navigate', { direction: 'next' });
        break;
      case 'k':
        e.preventDefault();
        dispatch('rr:navigate', { direction: 'prev' });
        break;
      case 'o':
      case 'Enter':
        e.preventDefault();
        dispatch('rr:open');
        break;
      case 's':
        e.preventDefault();
        dispatch('rr:star');
        break;
      case 'm':
        e.preventDefault();
        dispatch('rr:mark');
        break;
      case 'r':
        e.preventDefault();
        dispatch('rr:reload');
        break;
      case '?':
        e.preventDefault();
        dispatch('rr:help');
        break;
      case '/':
        e.preventDefault();
        dispatch('rr:focus-search');
        break;
      default:
        break;
    }
  });
}
