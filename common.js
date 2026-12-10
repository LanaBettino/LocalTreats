/* Shared helpers and EmailJS subscription handling. No database or subscriber storage. */
(function () {
  'use strict';
  const CFG = window.APP_CONFIG || {};
  const EJ = CFG.emailjs || {};
  const EJ_READY = Boolean(EJ.publicKey && EJ.serviceId && EJ.confirmTemplateId);

  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
  const money = value => 'R' + (Number(value) || 0).toLocaleString('en-ZA', { maximumFractionDigits: 2 });
  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => [...(root || document).querySelectorAll(selector)];
  const validEmail = email => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && email.length <= 254;
  const pageUrl = (file, params) => {
    const url = new URL(file, location.href);
    url.search = '';
    url.hash = '';
    Object.entries(params || {}).forEach(([key, value]) => url.searchParams.set(key, value));
    return url.href;
  };

  function toast(message, kind) {
    let element = $('#toast');
    if (!element) {
      element = document.createElement('div');
      element.id = 'toast';
      element.setAttribute('role', 'status');
      element.setAttribute('aria-live', 'polite');
      document.body.appendChild(element);
    }
    element.textContent = message;
    element.className = 'show ' + (kind || '');
    clearTimeout(element._timer);
    element._timer = setTimeout(() => { element.className = ''; }, 2600);
  }

  async function copy(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(String(text));
      } else {
        const helper = document.createElement('textarea');
        helper.value = String(text);
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const copied = document.execCommand('copy');
        helper.remove();
        if (!copied) throw new Error('Copy was blocked by the browser.');
      }
      toast('Copied to clipboard');
    } catch (error) {
      toast('Could not copy automatically. Please select and copy the text.', 'err');
    }
  }

  /* Load and initialize the EmailJS browser SDK only when configuration exists. */
  let emailJsPromise;
  function loadEmailJs() {
    if (!EJ_READY) return Promise.reject(new Error('EmailJS has not been configured.'));
    if (window.emailjs) {
      if (!window.__localTreatsEmailJsInitialized) {
        window.emailjs.init({ publicKey: EJ.publicKey });
        window.__localTreatsEmailJsInitialized = true;
      }
      return Promise.resolve(window.emailjs);
    }
    if (!emailJsPromise) {
      emailJsPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4.4.1/dist/email.min.js';
        script.async = true;
        script.onload = () => {
          if (!window.emailjs) return reject(new Error('EmailJS loaded but its browser API was not found.'));
          window.emailjs.init({ publicKey: EJ.publicKey });
          window.__localTreatsEmailJsInitialized = true;
          resolve(window.emailjs);
        };
        script.onerror = () => reject(new Error('EmailJS could not load. Check your internet connection or CDN access.'));
        document.head.appendChild(script);
      }).catch(error => {
        emailJsPromise = null;
        throw error;
      });
    }
    return emailJsPromise;
  }

  const Mailer = {
    live: EJ_READY,
    async sendSubscription(params) {
      const emailJs = await loadEmailJs();
      return emailJs.send(EJ.serviceId, EJ.confirmTemplateId, params);
    }
  };

  function bindSubscribe(form, business) {
    if (!form || form.dataset.bound === 'true') return;
    form.dataset.bound = 'true';
    const message = $('.sub-msg', form);
    const button = $('button[type="submit"]', form);
    const say = (text, kind) => {
      if (!message) return;
      message.textContent = text;
      message.className = 'sub-msg ' + (kind || '');
    };

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const honeypot = $('[name="website"]', form);
      if (honeypot && honeypot.value.trim()) return;
      const emailInput = $('[name="email"]', form);
      const consentInput = $('[name="consent"]', form);
      const email = emailInput ? emailInput.value.trim() : '';
      if (!validEmail(email)) return say('Please enter a valid email address.', 'err');
      if (consentInput && !consentInput.checked) return say('Please tick the box to confirm you want our updates.', 'err');
      if (!Mailer.live) return say('Email subscriptions are not configured yet. Please contact us directly.', 'err');

      if (button) button.disabled = true;
      say('Sending your subscription…');
      try {
        await Mailer.sendSubscription({
          to_email: email,
          email: email,
          business_name: business && business.name ? business.name : 'Local Treats Ice Cream',
          reply_to: business && business.email ? business.email : '',
          site_url: location.origin + location.pathname.replace(/[^/]*$/, '')
        });
        form.reset();
        say('Thank you! Your subscription request has been sent. Please check your inbox for our email.', 'ok');
      } catch (error) {
        console.error('EmailJS subscription error:', error);
        say('We could not send your subscription. Please try again later or contact us on WhatsApp.', 'err');
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  function setBusinessLinks(business) {
    const b = business || {};
    $$('[data-b="phone"]').forEach(element => { element.textContent = b.phone || ''; });
    $$('[data-b="name"]').forEach(element => { element.textContent = b.name || 'Local Treats Ice Cream'; });
    $$('[data-b="address"]').forEach(element => { element.textContent = b.address || ''; });
    $$('[data-b="tagline"]').forEach(element => { element.textContent = b.tagline || ''; });
    const telephone = String(b.phone || '').replace(/[^+\d]/g, '');
    $$('a[data-b="call"]').forEach(anchor => { anchor.href = telephone ? 'tel:' + telephone : '#visit'; });
    const whatsapp = String(b.whatsapp || '').replace(/\D/g, '');
    $$('a[data-b="wa"]').forEach(anchor => { anchor.href = whatsapp ? 'https://wa.me/' + whatsapp : '#visit'; });
    if (b.name) document.title = document.title.replace('Local Treats Ice Cream', b.name);
  }

  function showError(message, target) {
    const parent = target || $('#main') || document.body;
    const notice = document.createElement('div');
    notice.className = 'site-error';
    notice.setAttribute('role', 'alert');
    notice.textContent = message;
    parent.insertBefore(notice, parent.firstChild);
  }

  window.App = { esc, money, $, $$, validEmail, pageUrl, toast, copy, Mailer, bindSubscribe, setBusinessLinks, showError };
})();
