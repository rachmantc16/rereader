/**
 * ReReader — OPML parser module
 * Parses OPML file content in-browser using DOMParser. Zero network requests.
 */

/**
 * Parse an OPML file text and extract feed metadata.
 *
 * @param {string} fileText - Raw text content of the OPML file
 * @returns {Promise<{ feeds: Feed[], added: number, skipped: number }>}
 * @rejects {{ code: 'NOT_XML' | 'NO_FEEDS' }}
 */
export function parseOPML(fileText) {
  return new Promise((resolve, reject) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(fileText, 'text/xml');

    // DOMParser sets documentElement to <parsererror> on failure (Gecko)
    // or creates a parsererror element somewhere in the doc (WebKit)
    const parseError = doc.querySelector('parsererror');
    if (parseError || doc.documentElement.tagName === 'parsererror') {
      reject({ code: 'NOT_XML', message: 'File is not valid XML.' });
      return;
    }

    const outlines = Array.from(doc.querySelectorAll('outline[xmlUrl]'));
    const allOutlines = Array.from(doc.querySelectorAll('outline'));
    const skipped = allOutlines.length - outlines.length;

    if (outlines.length === 0) {
      reject({ code: 'NO_FEEDS', message: 'No feeds found in this file.' });
      return;
    }

    const feeds = outlines.map((el, i) => {
      const url = el.getAttribute('xmlUrl') || '';
      const title = el.getAttribute('title') || el.getAttribute('text') || url;
      // Generate a stable id from the URL
      const id = 'imported-' + slugify(url || title) + '-' + i;
      return { id, title, url, articles: [] };
    });

    resolve({ feeds, added: feeds.length, skipped });
  });
}

/**
 * Simple URL/string slugifier for id generation.
 * @param {string} str
 * @returns {string}
 */
function slugify(str) {
  return str
    .toLowerCase()
    .replace(/https?:\/\//g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}
