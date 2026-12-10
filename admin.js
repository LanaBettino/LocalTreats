/* No-login static editor: imports, validates and downloads the site's JSON content. */
(function () {
  'use strict';
  const editor = document.getElementById('contentEditor');
  const status = document.getElementById('editorStatus');
  const fileInput = document.getElementById('openFile');
  const setStatus = (message, kind) => {
    status.textContent = message;
    status.className = 'status' + (kind ? ' ' + kind : '');
  };
  const requiredFields = ['business', 'menu', 'flavours', 'media', 'payment'];

  async function loadPublished() {
    setStatus('Loading the current website content…');
    try {
      const response = await fetch(new URL('data/default-content.json', document.baseURI).toString(), { cache: 'no-cache' });
      if (!response.ok) throw new Error('The content file could not be loaded (' + response.status + ').');
      const value = await response.json();
      editor.value = JSON.stringify(value, null, 2);
      setStatus('Website content loaded. You can edit the JSON below.', 'ok');
    } catch (error) {
      console.error(error);
      setStatus(error.message + ' You can use “Open JSON file” to load a local copy.', 'error');
    }
  }

  function parseAndValidate() {
    let data;
    try { data = JSON.parse(editor.value); }
    catch (error) { throw new Error('JSON syntax error: ' + error.message); }
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('The file must contain a JSON object.');
    for (const key of requiredFields) {
      if (!(key in data)) throw new Error('Required section is missing: ' + key);
    }
    if (!data.business || typeof data.business !== 'object') throw new Error('The business section must be an object.');
    if (!Array.isArray(data.menu) || !Array.isArray(data.flavours) || !Array.isArray(data.media)) {
      throw new Error('Menu, flavours and media must each be JSON arrays.');
    }
    for (const [index, item] of data.menu.entries()) {
      if (!item || typeof item !== 'object' || !Array.isArray(item.items)) throw new Error('Menu item ' + (index + 1) + ' must include an items array.');
    }
    return data;
  }

  document.getElementById('validateButton').addEventListener('click', () => {
    try {
      parseAndValidate();
      setStatus('JSON is valid and contains the required website sections.', 'ok');
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });

  document.getElementById('downloadButton').addEventListener('click', () => {
    try {
      const data = parseAndValidate();
      const blob = new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'default-content.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setStatus('Updated default-content.json downloaded. Replace data/default-content.json on your web host to publish your changes.', 'ok');
    } catch (error) {
      setStatus(error.message, 'error');
    }
  });

  document.getElementById('reloadButton').addEventListener('click', loadPublished);
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    try {
      editor.value = await file.text();
      parseAndValidate();
      setStatus('Your JSON file has been opened and validated.', 'ok');
    } catch (error) {
      setStatus(error.message, 'error');
    } finally {
      fileInput.value = '';
    }
  });

  loadPublished();
})();
