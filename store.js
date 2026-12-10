/* Loads the public website's static JSON content. No database or browser storage. */
(function () {
  'use strict';
  let contentPromise;

  async function getContent() {
    if (!contentPromise) {
      const load = path => fetch(new URL(path, document.baseURI).toString(), { cache: 'no-store' }).then(response => {
        if (!response.ok) throw new Error('Website content could not be loaded (' + response.status + ').');
        return response.json();
      });
      /* Saved content from the admin page first; the bundled file is the fallback. */
      contentPromise = load('api/content').catch(() => load('default-content.json')).then(content => {
        if (!content || typeof content !== 'object' || !content.business) {
          throw new Error('The website content file is incomplete.');
        }
        return content;
      }).catch(error => {
        contentPromise = null;
        throw error;
      });
    }
    return contentPromise;
  }

  window.SiteContent = { get: getContent };
})();
