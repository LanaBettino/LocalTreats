/* EmailJS subscription sender for Local Treats Ice Cream.
   Sends a welcome/acknowledgement email only; it does not create a confirmation link.
   Keep this file loaded after config.js and before common.js.
*/
(function () {
  'use strict';

  const config = (window.APP_CONFIG && window.APP_CONFIG.emailjs) || {};
  // confirmTemplateId remains as a fallback for older config files.
  const templateId = config.subscriptionTemplateId || config.confirmTemplateId || '';
  const configured = Boolean(config.publicKey && config.serviceId && templateId);
  let sdkPromise = null;

  function loadEmailJs() {
    if (!configured) {
      return Promise.reject(new Error('EmailJS is not fully configured.'));
    }

    if (window.emailjs) {
      if (!window.__localTreatsEmailJsInitialized) {
        window.emailjs.init({ publicKey: config.publicKey });
        window.__localTreatsEmailJsInitialized = true;
      }
      return Promise.resolve(window.emailjs);
    }

    if (!sdkPromise) {
      sdkPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4.4.1/dist/email.min.js';
        script.async = true;
        script.onload = () => {
          if (!window.emailjs) {
            reject(new Error('EmailJS loaded but its browser API was not found.'));
            return;
          }
          window.emailjs.init({ publicKey: config.publicKey });
          window.__localTreatsEmailJsInitialized = true;
          resolve(window.emailjs);
        };
        script.onerror = () => reject(new Error('EmailJS could not load. Check your internet connection or CDN access.'));
        document.head.appendChild(script);
      }).catch(error => {
        sdkPromise = null;
        throw error;
      });
    }

    return sdkPromise;
  }

  async function sendSubscription(details) {
    const data = details || {};
    const email = String(data.to_email || data.email || '').trim();
    if (!email) throw new Error('A recipient email address is required.');

    const emailJs = await loadEmailJs();
    const templateParams = {
      to_email: email,
      email: email,
      business_name: String(data.business_name || 'Local Treats Ice Cream'),
      reply_to: String(data.reply_to || ''),
      site_url: String(data.site_url || window.location.origin)
    };

    return emailJs.send(config.serviceId, templateId, templateParams);
  }

  window.EmailService = {
    live: configured,
    sendSubscription: sendSubscription
  };
})();
