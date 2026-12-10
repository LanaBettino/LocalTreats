/* Loads the public website's static JSON content. No database or browser storage. */
(function () {
  'use strict';
  let contentPromise;

  async function getContent() {
    if (!contentPromise) {
      const url = new URL('data/default-content.json', document.baseURI);
      contentPromise = fetch(url.toString(), { cache: 'no-cache' }).then(response => {
        if (!response.ok) throw new Error('Website content could not be loaded (' + response.status + ').');
        return response.json();
      }).then(content => {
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
