/* Eva Dive Tulum — interactions (no dependencies) */
(function () {
  var doc = document.documentElement;
  doc.classList.remove('no-js');

  /* header: transparent over the hero, solid once scrolled */
  var header = document.querySelector('.site-header');
  var sticky = document.querySelector('.sticky-book');
  var gauge = document.querySelector('.gauge');
  var hero = document.querySelector('.hero');
  function onScroll() {
    var y = window.scrollY;
    var limit = hero ? hero.offsetHeight - 90 : 10;
    if (header) header.classList.toggle('solid', y > Math.min(limit, 60) || !hero);
    if (sticky) sticky.classList.toggle('show', y > (hero ? hero.offsetHeight * 0.6 : 200));
    if (gauge) {
      var max = document.body.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, y / max) : 0;
      gauge.style.setProperty('--p', (p * 100).toFixed(1) + '%');
      gauge.classList.toggle('on', y > (hero ? hero.offsetHeight - 200 : 0));
      var v = gauge.querySelector('.val');
      if (v) v.textContent = Math.round(p * (+gauge.dataset.max || 30)) + ' m';
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mobile navigation */
  var burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    });
    document.querySelectorAll('.mobile-nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        document.body.style.overflow = '';
        burger.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) burger.click();
    });
  }

  /* reveal on scroll */
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add('in'); });
  }

  /* booking form: builds a WhatsApp (or e-mail) message, no server needed */
  var form = document.getElementById('book-form');
  if (form) {
    var params = new URLSearchParams(location.search);
    var pre = params.get('dive');
    if (pre) {
      var opt = form.querySelector('#f-dive option[data-id="' + pre.replace(/[^a-z0-9-]/gi, '') + '"]');
      if (opt) opt.selected = true;
    }
    function message() {
      var f = new FormData(form);
      var lines = ['Hi Eva! I would like to book a dive.', ''];
      [['dive', 'Dive / course'], ['date', 'Preferred date'], ['people', 'Number of divers'], ['level', 'Certification level'], ['stay', 'Staying in'], ['name', 'Name']].forEach(function (k) {
        var v = (f.get(k[0]) || '').toString().trim();
        if (v) lines.push(k[1] + ': ' + v);
      });
      var msg = (f.get('message') || '').toString().trim();
      if (msg) lines.push('', msg);
      return lines.join('\n');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      window.open('https://wa.me/' + form.dataset.wa + '?text=' + encodeURIComponent(message()), '_blank', 'noopener');
    });
    var mail = form.querySelector('[data-mail]');
    if (mail) mail.addEventListener('click', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      location.href = 'mailto:' + form.dataset.mail + '?subject=' + encodeURIComponent('Dive booking request') + '&body=' + encodeURIComponent(message());
    });
  }
})();
