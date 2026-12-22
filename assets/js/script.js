// Mobile menu toggle
document.addEventListener('DOMContentLoaded', function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Seamless carousel: the CSS animation scrolls by 50%, so the images
  // need to appear twice. The copies are hidden from screen readers.
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    document.querySelectorAll('.carousel-track').forEach(function (track) {
      Array.prototype.slice.call(track.children).forEach(function (img) {
        var copy = img.cloneNode(true);
        copy.setAttribute('alt', '');
        copy.setAttribute('aria-hidden', 'true');
        track.appendChild(copy);
      });
    });
  }
});

// Up / down buttons: jump to the previous or next section of the page
document.addEventListener('DOMContentLoaded', function () {
  var up = document.querySelector('.scroll-up');
  var down = document.querySelector('.scroll-down');
  if (!up || !down) return;
  var smooth = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  function stops() {
    var list = [0];
    document.querySelectorAll('main section, main > .page-title, footer').forEach(function (el) {
      var y = Math.round(el.getBoundingClientRect().top + window.scrollY - 16);
      if (y > 0) list.push(y);
    });
    return list.sort(function (a, b) { return a - b; });
  }
  function maxScroll() { return document.documentElement.scrollHeight - window.innerHeight; }

  down.addEventListener('click', function () {
    var y = window.scrollY, next = stops().filter(function (s) { return s > y + 24; })[0];
    window.scrollTo({ top: next === undefined ? maxScroll() : Math.min(next, maxScroll()), behavior: smooth });
  });
  up.addEventListener('click', function () {
    var y = window.scrollY, prev = stops().filter(function (s) { return s < y - 24; }).pop();
    window.scrollTo({ top: prev === undefined ? 0 : prev, behavior: smooth });
  });

  function update() {
    up.classList.toggle('is-hidden', window.scrollY < 80);
    down.classList.toggle('is-hidden', window.scrollY > maxScroll() - 40);
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

// Team gallery: one photo at a time with arrows, dots, swipe and a zoom viewer
document.addEventListener('DOMContentLoaded', function () {
  var gallery = document.querySelector('[data-gallery]');
  if (!gallery) return;
  var track = gallery.querySelector('.gallery-track');
  var slides = Array.prototype.slice.call(gallery.querySelectorAll('.gallery-slide'));
  var dotsBox = gallery.querySelector('.gallery-dots');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var index = 0, timer = null;

  var dots = slides.map(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Show photo ' + (i + 1));
    b.addEventListener('click', function () { go(i); restart(); });
    dotsBox.appendChild(b);
    return b;
  });

  function go(i) {
    index = (i + slides.length) % slides.length;
    track.style.transform = 'translateX(' + (-100 * index) + '%)';
    dots.forEach(function (d, k) { d.setAttribute('aria-current', k === index ? 'true' : 'false'); });
    slides.forEach(function (s, k) { s.setAttribute('aria-hidden', k === index ? 'false' : 'true'); });
  }
  function restart() {
    clearInterval(timer);
    if (!reduce) timer = setInterval(function () { go(index + 1); }, 5000);
  }

  gallery.querySelector('.gallery-prev').addEventListener('click', function () { go(index - 1); restart(); });
  gallery.querySelector('.gallery-next').addEventListener('click', function () { go(index + 1); restart(); });
  gallery.addEventListener('mouseenter', function () { clearInterval(timer); });
  gallery.addEventListener('mouseleave', restart);

  // swipe on touch screens
  var x0 = null;
  gallery.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  gallery.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); restart(); }
    x0 = null;
  });

  // zoom viewer
  var box = document.querySelector('.lightbox');
  var boxImg = box.querySelector('img'), boxCap = box.querySelector('figcaption');
  var lastFocus = null;
  function show(i) {
    go(i);
    var img = slides[index].querySelector('img');
    boxImg.src = img.src; boxImg.alt = img.alt;
    boxCap.textContent = slides[index].querySelector('figcaption').textContent;
    // restart the zoom-in effect
    boxImg.style.animation = 'none'; void boxImg.offsetWidth; boxImg.style.animation = '';
  }
  function open(i) {
    lastFocus = document.activeElement;
    clearInterval(timer);
    show(i);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    box.querySelector('.lightbox-close').focus();
  }
  function close() {
    box.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
    restart();
  }
  slides.forEach(function (s, i) {
    s.querySelector('.gallery-zoom').addEventListener('click', function () { open(i); });
  });
  box.querySelector('.lightbox-close').addEventListener('click', close);
  box.querySelector('.lightbox-prev').addEventListener('click', function () { show(index - 1); });
  box.querySelector('.lightbox-next').addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
  });

  go(0);
  restart();
});

// Click-to-enlarge viewer for any element with class "zoomable" (research pictures)
document.addEventListener('DOMContentLoaded', function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.zoomable'));
  if (!items.length) return;

  var box = document.createElement('div');
  box.className = 'lightbox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Picture viewer');
  box.innerHTML =
    '<button type="button" class="lightbox-close" aria-label="Close">&times;</button>' +
    '<button type="button" class="gallery-arrow lightbox-prev" aria-label="Previous picture">&#8249;</button>' +
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button type="button" class="gallery-arrow lightbox-next" aria-label="Next picture">&#8250;</button>';
  document.body.appendChild(box);
  var img = box.querySelector('img'), cap = box.querySelector('figcaption');
  var index = 0, lastFocus = null;

  function show(i) {
    index = (i + items.length) % items.length;
    var it = items[index], small = it.querySelector('img');
    img.src = it.getAttribute('data-full') || small.src;
    img.alt = small.alt;
    var fc = it.closest('figure') && it.closest('figure').querySelector('figcaption');
    cap.textContent = fc ? fc.textContent : small.alt;
    img.style.animation = 'none'; void img.offsetWidth; img.style.animation = '';
  }
  function open(i) {
    lastFocus = document.activeElement;
    show(i);
    box.hidden = false;
    document.body.style.overflow = 'hidden';
    box.querySelector('.lightbox-close').focus();
  }
  function close() {
    box.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  items.forEach(function (it, i) { it.addEventListener('click', function () { open(i); }); });
  box.querySelector('.lightbox-close').addEventListener('click', close);
  box.querySelector('.lightbox-prev').addEventListener('click', function () { show(index - 1); });
  box.querySelector('.lightbox-next').addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
  });
});

// News & Updates: NEW badges for this month's items, and a slow upward ticker
document.addEventListener('DOMContentLoaded', function () {
  var box = document.querySelector('.news-ticker');
  if (!box) return;
  var list = box.querySelector('.news');
  var items = Array.prototype.slice.call(list.children);

  // NEW badge: items dated within the last N calendar months (1 = this month only)
  var months = parseInt(box.getAttribute('data-new-months') || '1', 10);
  var now = new Date(), nowIdx = now.getFullYear() * 12 + now.getMonth();
  items.forEach(function (li) {
    var m = /^(\d{4})-(\d{2})/.exec(li.getAttribute('data-date') || '');
    if (!m) return;
    var idx = (+m[1]) * 12 + (+m[2] - 1);
    if (nowIdx - idx >= 0 && nowIdx - idx < months) {
      li.classList.add('is-new');
      var b = document.createElement('span');
      b.className = 'new-badge';
      b.textContent = 'NEW';
      li.insertBefore(b, li.firstChild);
    }
  });

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { box.classList.add('static'); return; }

  // Duplicate the items so the scroll loops without a gap; copies are hidden from screen readers.
  items.forEach(function (li) {
    var c = li.cloneNode(true);
    c.setAttribute('aria-hidden', 'true');
    list.appendChild(c);
  });

  var y = 0, last = null, hover = false, tapped = false, speed = 22; // pixels per second
  function loopLen() { return list.scrollHeight / 2; }
  function paused() { return hover || tapped || document.hidden; }
  function step(t) {
    if (last !== null && !paused()) {
      y += speed * (t - last) / 1000;
      if (y >= loopLen()) y -= loopLen();
      list.style.transform = 'translateY(' + (-y) + 'px)';
    }
    last = t;
    box.classList.toggle('is-paused', paused());
    requestAnimationFrame(step);
  }
  box.addEventListener('mouseenter', function () { hover = true; });
  box.addEventListener('mouseleave', function () { hover = false; });
  box.addEventListener('click', function (e) {
    if (e.target.closest('a')) return;      // let links work
    tapped = !tapped;
  });
  box.addEventListener('keydown', function (e) {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); tapped = !tapped; }
  });
  requestAnimationFrame(step);
});
