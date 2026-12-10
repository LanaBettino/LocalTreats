/* Form-based editor. Loads default-content.json, lets the owner edit it with simple fields,
   and downloads the updated file. */
(function () {
  'use strict';
  const app = document.getElementById('app');
  const msg = document.getElementById('msg');
  let data = null;

  const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dirty = () => { msg.textContent = 'You have unsaved changes'; msg.className = 'dirty'; };

  function field(label, path, opts) {
    opts = opts || {};
    const v = path.reduce((o, k) => (o == null ? o : o[k]), data);
    const tag = opts.area ? 'textarea' : 'input';
    const attrs = opts.area ? 'rows="3"' : 'type="' + (opts.type || 'text') + '"' + (opts.type === 'number' ? ' min="0" step="1"' : '');
    const hint = opts.hint ? '<small>' + esc(opts.hint) + '</small>' : '';
    const node = el('<label class="fld' + (opts.wide ? ' wide' : '') + '"><span>' + esc(label) + '</span><' + tag + ' ' + attrs + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + '>' + (opts.area ? esc(v) : '') + (opts.area ? '</textarea>' : '') + hint + '</label>');
    const input = node.querySelector(tag);
    if (!opts.area) input.value = v == null ? '' : v;
    input.addEventListener('input', () => {
      let val = input.value;
      if (opts.type === 'number') val = val === '' ? 0 : Number(val);
      let o = data; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
      o[path[path.length - 1]] = val; dirty();
    });
    return node;
  }

  function card(title, help) {
    return el('<section class="editor-card"><div class="editor-heading"><div><h2>' + esc(title) + '</h2>' + (help ? '<p>' + esc(help) + '</p>' : '') + '</div></div><div class="grid"></div></section>');
  }
  const grid = (c) => c.querySelector('.grid');
  const btn = (text, cls, fn) => { const b = el('<button type="button" class="button ' + cls + '">' + esc(text) + '</button>'); b.addEventListener('click', fn); return b; };

  function render() {
    app.innerHTML = '';
    const b = data.business, pay = data.payment;
    data.banner = data.banner || { active: false, text: '' };
    b.hours = Array.isArray(b.hours) ? b.hours : [];

    // Payment
    let c = card('Payment details', 'Shown when a customer taps “I want to pay”. Leave a box empty to hide that line.');
    [['Account name', 'accountName'], ['Bank', 'bank'], ['Account number', 'accountNumber'], ['Account type', 'accountType', 'e.g. Cheque, Savings'], ['Branch code', 'branchCode'], ['Payment reference', 'reference', 'What customers should write as the reference']]
      .forEach(r => grid(c).appendChild(field(r[0], ['payment', r[1]], { ph: r[2] })));
    grid(c).appendChild(field('Message above the details', ['payment', 'instructions'], { area: true, wide: true }));
    app.appendChild(c);

    // Menu
    c = card('Menu and prices', 'Prices are in Rand.');
    data.menu.forEach((size, si) => {
      const box = el('<div class="sub"><h3>' + esc(size.name) + '</h3><div class="rows"></div></div>');
      const rows = box.querySelector('.rows');
      grid(c).classList.add('stack');
      const top = el('<div class="grid"></div>');
      top.appendChild(field('Section name', ['menu', si, 'name']));
      box.insertBefore(top, rows);
      size.items.forEach((it, ii) => {
        const row = el('<div class="row3"></div>');
        row.appendChild(field('Item', ['menu', si, 'items', ii, 'label']));
        row.appendChild(field('Note', ['menu', si, 'items', ii, 'note']));
        row.appendChild(field('Price (R)', ['menu', si, 'items', ii, 'price'], { type: 'number' }));
        row.appendChild(btn('Remove', 'danger', () => { size.items.splice(ii, 1); dirty(); render(); }));
        rows.appendChild(row);
      });
      box.appendChild(btn('+ Add item', 'secondary', () => { size.items.push({ label: 'New item', note: '', price: 0 }); dirty(); render(); }));
      grid(c).appendChild(box);
    });
    app.appendChild(c);

    // Flavours
    c = card('Flavours', 'The flavour cards on the website.');
    grid(c).classList.add('stack');
    const photos = data.media.filter(m => m.type === 'image');
    data.flavours.forEach((f, i) => {
      const box = el('<div class="sub"><h3>' + esc(f.name) + '</h3><div class="grid"></div></div>');
      const g = box.querySelector('.grid');
      g.appendChild(field('Flavour name', ['flavours', i, 'name']));
      g.appendChild(field('Toppings', ['flavours', i, 'toppings'], { wide: true }));
      const sel = el('<label class="fld"><span>Photo</span><select></select></label>');
      const s = sel.querySelector('select');
      photos.forEach(p => { const o = document.createElement('option'); o.value = p.url; o.textContent = p.title; if (p.url === f.image) o.selected = true; s.appendChild(o); });
      s.addEventListener('change', () => { f.image = s.value; dirty(); });
      g.appendChild(sel);
      box.appendChild(btn('Remove flavour', 'danger', () => { data.flavours.splice(i, 1); dirty(); render(); }));
      grid(c).appendChild(box);
    });
    c.appendChild(btn('+ Add flavour', 'secondary', () => {
      data.flavours.push({ id: 'f' + Date.now(), name: 'New flavour', tone: 'pink', toppings: '', image: photos[0] ? photos[0].url : '' }); dirty(); render();
    }));
    app.appendChild(c);

    // Business
    c = card('Business details', 'Contact details and the text on the main page.');
    grid(c).appendChild(field('Business name', ['business', 'name']));
    grid(c).appendChild(field('Tagline', ['business', 'tagline']));
    grid(c).appendChild(field('Phone number', ['business', 'phone']));
    grid(c).appendChild(field('WhatsApp number', ['business', 'whatsapp'], { hint: 'Digits only, with country code, e.g. 27602055386' }));
    grid(c).appendChild(field('Email', ['business', 'email'], { type: 'email' }));
    grid(c).appendChild(field('Address', ['business', 'address']));
    grid(c).appendChild(field('About us', ['business', 'about'], { area: true, wide: true }));
    app.appendChild(c);

    // Hours
    c = card('Opening hours', 'If you add none, the note below is shown instead.');
    grid(c).classList.add('stack');
    const hr = el('<div class="rows"></div>');
    b.hours.forEach((h, i) => {
      const row = el('<div class="row3 two"></div>');
      row.appendChild(field('Day', ['business', 'hours', i, 'day'], { ph: 'e.g. Monday – Friday' }));
      row.appendChild(field('Hours', ['business', 'hours', i, 'hours'], { ph: 'e.g. 10:00 – 18:00' }));
      row.appendChild(btn('Remove', 'danger', () => { b.hours.splice(i, 1); dirty(); render(); }));
      hr.appendChild(row);
    });
    grid(c).appendChild(hr);
    grid(c).appendChild(btn('+ Add opening hours', 'secondary', () => { b.hours.push({ day: '', hours: '' }); dirty(); render(); }));
    grid(c).appendChild(field('Note (shown when no hours are added)', ['business', 'hoursNote'], { wide: true }));
    app.appendChild(c);

    // Banner
    c = card('Announcement banner', 'A message across the top of the website, e.g. “Closed on Sunday”.');
    const chk = el('<label class="chk"><input type="checkbox"> Show the banner on the website</label>');
    const ci = chk.querySelector('input'); ci.checked = !!data.banner.active;
    ci.addEventListener('change', () => { data.banner.active = ci.checked; dirty(); });
    grid(c).appendChild(chk);
    grid(c).appendChild(field('Banner text', ['banner', 'text'], { wide: true }));
    app.appendChild(c);

    // Photos & videos
    c = card('Photo and video names', 'You can rename or remove items. To add new photos or videos, send the files to your web developer.');
    grid(c).classList.add('stack');
    data.media.forEach((m, i) => {
      const row = el('<div class="row3 two"></div>');
      row.appendChild(el('<div class="thumb">' + (m.type === 'video' ? '🎬 Video' : '🖼️ Photo') + ' · <code>' + esc(m.url) + '</code></div>'));
      row.appendChild(field('Title', ['media', i, 'title']));
      row.appendChild(btn('Remove', 'danger', () => {
        if (confirm('Remove this ' + m.type + ' from the website?')) { data.media.splice(i, 1); dirty(); render(); }
      }));
      grid(c).appendChild(row);
    });
    app.appendChild(c);
  }

  const pw = document.getElementById('pw');
  try { pw.value = sessionStorage.getItem('lt_pw') || ''; } catch (e) {}
  const saveBtn = document.getElementById('save');

  saveBtn.addEventListener('click', async () => {
    if (!data) return;
    if (!pw.value) { msg.textContent = 'Please type the admin password first.'; msg.className = 'err'; pw.focus(); return; }
    data.business.hours = (data.business.hours || []).filter(h => h && h.day);
    saveBtn.disabled = true; msg.textContent = 'Saving…'; msg.className = '';
    try {
      const r = await fetch('api/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + pw.value },
        body: JSON.stringify(data)
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Save failed (' + r.status + ').');
      try { sessionStorage.setItem('lt_pw', pw.value); } catch (e) {}
      msg.textContent = '✓ Saved! Your website is updated.'; msg.className = 'ok';
    } catch (e) {
      msg.textContent = e.message; msg.className = 'err';
    } finally { saveBtn.disabled = false; }
  });

  const load = p => fetch(new URL(p, document.baseURI), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  load('api/content').catch(() => load('default-content.json'))
    .then(j => { data = j; render(); })
    .catch(e => { app.innerHTML = '<p class="helper">Could not load the website content (' + esc(e.message) + '). Make sure you opened this page from your website.</p>'; });
})();
