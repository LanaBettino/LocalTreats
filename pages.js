/* Controllers for the QR landing page and EFT payment page. */
(function () {
  'use strict';
  const { $, esc } = App;

  async function loadForPage() {
    const content = await SiteContent.get();
    App.setBusinessLinks(content.business || {});
    return content;
  }

  async function go() {
    const content = await loadForPage();
    App.bindSubscribe($('#subForm'), content.business || {});
  }

  async function pay() {
    const content = await loadForPage();
    const business = content.business || {};
    const payment = content.payment || {};
    $('#payInstr').textContent = payment.instructions || 'Check every detail below before you pay.';
    const rows = [
      ['Account name', payment.accountName], ['Bank', payment.bank],
      ['Account number', payment.accountNumber], ['Account type', payment.accountType],
      ['Branch code', payment.branchCode], ['Payment reference', payment.reference]
    ];
    const filled = rows.filter(row => row[1] !== undefined && row[1] !== null && String(row[1]).trim() !== '');
    if (!filled.length) {
      $('#bank').innerHTML = '<div class="f"><div><strong class="empty">Banking details have not been added yet. Please ask us in store or on WhatsApp.</strong></div></div>';
      $('#payHelp').textContent = business.phone ? 'Need help? Call ' + business.phone : 'Need help? Please contact us in store.';
      return;
    }
    $('#bank').innerHTML = filled.map(row =>
      '<div class="f"><div><small>' + esc(row[0]) + '</small><strong>' + esc(row[1]) + '</strong></div><button class="copy" type="button" data-v="' + esc(row[1]) + '" aria-label="Copy ' + esc(row[0]) + '">Copy</button></div>'
    ).join('');
    $('#bank').onclick = event => {
      const button = event.target.closest('.copy');
      if (!button) return;
      App.copy(button.dataset.v);
      button.textContent = 'Copied ✓';
      setTimeout(() => { button.textContent = 'Copy'; }, 1600);
    };
    const copyAll = $('#copyAll');
    copyAll.hidden = false;
    copyAll.onclick = () => App.copy(filled.map(row => row[0] + ': ' + row[1]).join('\n'));
    $('#payHelp').textContent = 'Sent your payment? Please show us the proof of payment.';
  }

  const page = document.body.dataset.page;
  const handlers = { go, pay };
  if (handlers[page]) {
    handlers[page]().catch(error => {
      console.error('Local Treats page error:', error);
      const main = $('main') || document.body;
      App.showError('This page could not load its content. Please refresh and try again.', main);
    });
  }
})();
