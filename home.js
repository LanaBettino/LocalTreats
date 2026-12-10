/* Main public website renderer. */
(function () {
  'use strict';
  const { esc, money, $, $$ } = App;

  async function load() {
    return SiteContent.get();
  }

  function render(content) {
    const c = content || {};
    const b = c.business || {};
    const menu = Array.isArray(c.menu) ? c.menu : [];
    const flavours = Array.isArray(c.flavours) ? c.flavours : [];
    const media = Array.isArray(c.media) ? c.media : [];

    App.setBusinessLinks(b);
    const year = $('#yr');
    if (year) year.textContent = new Date().getFullYear();
    const about = $('#aboutText');
    if (about) about.textContent = b.about || '';

    if (c.banner && c.banner.active && c.banner.text) {
      const banner = $('#banner');
      if (banner) { banner.textContent = c.banner.text; banner.hidden = false; }
    }

    const prices = menu.flatMap(size => Array.isArray(size.items) ? size.items.map(item => Number(item.price)) : []).filter(Number.isFinite);
    const minimum = prices.length ? Math.min(...prices) : 0;
    if ($('#fromPrice')) $('#fromPrice').textContent = money(minimum);
    if ($('#heroFacts')) {
      $('#heroFacts').innerHTML = '<div><b>' + flavours.length + '</b>signature flavours</div><div><b>' + menu.length + '</b>sizes to choose</div><div><b>' + money(minimum) + '</b>starting price</div>';
    }

    $('#flavourGrid').innerHTML = flavours.map((flavour, index) =>
      '<article class="fl tone-' + esc(flavour.tone || 'pink') + ' rv" style="transition-delay:' + (index * 70) + 'ms">' +
      '<img src="' + esc(flavour.image || '') + '" alt="' + esc(flavour.name || 'Ice cream') + ' ice cream cup" loading="lazy">' +
      '<div class="tx"><h3 class="d">' + esc(flavour.name || '') + '</h3><p>' + esc(flavour.toppings || '') + '</p></div></article>'
    ).join('');

    $('#sizeGrid').innerHTML = menu.map((size, index) =>
      '<article class="size rv" style="transition-delay:' + (index * 80) + 'ms"><header class="d" style="background:' + esc(size.color || '#0656c5') + '">' + esc(size.name || 'Size') + '</header>' +
      '<div class="rows">' + (Array.isArray(size.items) ? size.items : []).map(item =>
        '<div class="row"><span>' + esc(item.label || '') + '<small>' + esc(item.note || '') + '</small></span><b style="color:' + esc(size.color || '#0656c5') + '">' + money(item.price) + '</b></div>'
      ).join('') + '</div><div class="foot"><small style="color:var(--muted)">Choose any of the four flavours.</small></div></article>'
    ).join('');

    const images = media.filter(item => item && item.type === 'image');
    $('#gallerySlot').innerHTML = images.map((item, index) =>
      '<button type="button" data-i="' + index + '" aria-label="Open photo: ' + esc(item.title || 'ice cream') + '"><img src="' + esc(item.url || '') + '" alt="' + esc(item.title || 'Ice cream cups') + '" loading="lazy"><span class="cap">' + esc(item.title || '') + '</span></button>'
    ).join('');
    if (!images.length) $('#gallery').hidden = true;
    initLightbox(images);

    if (images[0] && $('#heroImg')) $('#heroImg').src = images[0].url;
    const storyPhoto = images[7] || images[images.length - 1];
    if (storyPhoto && $('#storyImg')) $('#storyImg').src = storyPhoto.url;

    const videos = media.filter(item => item && item.type === 'video');
    $('#reel').innerHTML = videos.map(video =>
      '<button type="button" class="clip rv" aria-label="Play or pause: ' + esc(video.title || 'video') + '"><video muted loop playsinline preload="metadata" poster="' + esc(video.poster || '') + '" src="' + esc(video.url || '') + '"></video><span class="pp" aria-hidden="true">❚❚</span><span class="lbl">' + esc(video.title || '') + '</span></button>'
    ).join('');
    if (!videos.length) $('#videos').hidden = true;
    initVideos();

    const hours = Array.isArray(b.hours) ? b.hours.filter(item => item && item.day) : [];
    $('#hoursList').innerHTML = hours.map(item => '<li><span>' + esc(item.day) + '</span><span>' + esc(item.hours || '') + '</span></li>').join('');
    $('#hoursNote').textContent = hours.length ? '' : (b.hoursNote || 'Message us to confirm today’s opening hours.');
    if (b.mapEmbed) {
      $('#mapBox').innerHTML = '<iframe src="' + esc(b.mapEmbed) + '" title="Map to ' + esc(b.name || 'Local Treats') + '" loading="lazy" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    } else {
      $('#mapBox').hidden = true;
    }

    App.bindSubscribe($('#subForm'), b);
    reveal();
  }

  function reveal() {
    const elements = $$('.rv');
    document.documentElement.classList.add('animations-ready');
    if (!('IntersectionObserver' in window)) {
      elements.forEach(element => element.classList.add('in'));
      return;
    }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    }), { threshold: .12 });
    elements.forEach(element => observer.observe(element));
  }

  function initLightbox(images) {
    if (!images.length) return;
    let dialog = $('#lb');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'lb';
      dialog.className = 'lightbox';
      dialog.setAttribute('aria-label', 'Photo viewer');
      dialog.innerHTML = '<div class="in"><img alt=""><div class="cap"></div></div><button class="lb-btn lb-x" aria-label="Close">✕</button><button class="lb-btn lb-p" aria-label="Previous photo">‹</button><button class="lb-btn lb-n" aria-label="Next photo">›</button>';
      document.body.appendChild(dialog);
    }
    let index = 0;
    const show = next => {
      index = (next + images.length) % images.length;
      $('img', dialog).src = images[index].url;
      $('img', dialog).alt = images[index].title || '';
      $('.cap', dialog).textContent = images[index].title || '';
    };
    $('#gallerySlot').onclick = event => {
      const button = event.target.closest('button[data-i]');
      if (!button) return;
      show(Number(button.dataset.i));
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    };
    dialog.onclick = event => {
      if (event.target.closest('.lb-x') || event.target === dialog) dialog.close();
      else if (event.target.closest('.lb-p')) show(index - 1);
      else if (event.target.closest('.lb-n')) show(index + 1);
    };
    dialog.onkeydown = event => {
      if (event.key === 'ArrowLeft') show(index - 1);
      if (event.key === 'ArrowRight') show(index + 1);
    };
  }

  function initVideos() {
    const clips = $$('.clip');
    if (!clips.length) return;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    clips.forEach(clip => {
      const video = $('video', clip);
      if (!video) return;
      if (reduceMotion) clip.classList.add('paused');
      clip.addEventListener('click', () => {
        if (video.paused) {
          video.play().then(() => { clip.classList.remove('paused'); }).catch(() => clip.classList.add('paused'));
          clip._manual = false;
        } else {
          video.pause();
          clip.classList.add('paused');
          clip._manual = true;
        }
      });
    });
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      const clip = entry.target;
      const video = $('video', clip);
      if (!video) return;
      if (entry.isIntersecting && entry.intersectionRatio > .6 && !clip._manual) {
        video.play().then(() => clip.classList.remove('paused')).catch(() => clip.classList.add('paused'));
      } else if (!entry.isIntersecting) {
        video.pause();
      }
    }), { threshold: [0, .6] });
    clips.forEach(clip => observer.observe(clip));
  }

  const header = $('.site-header');
  const toggle = $('#menuToggle');
  if (header && toggle) {
    toggle.addEventListener('click', () => {
      const open = header.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    $$('.nav a').forEach(anchor => anchor.addEventListener('click', () => {
      header.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    }));
  }

  load().then(render).catch(error => {
    console.error('Local Treats page load error:', error);
    App.showError('Some website content could not be loaded. Please refresh the page. If this continues, check that data/default-content.json is present on the website.');
  });
})();
