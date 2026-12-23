/* Le petit rider dessiné : il tombe, s'assoit, se relève et repart avec le doigt ; puis le trucomètre. Et les arrivées de la page. Aucune librairie. */
(function () {
  var R = document.documentElement, $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var lim = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return a + (b - a) * t; }, pas = function (a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

  /* bouton rond : seulement quand aucun bouton de contact n'est à l'écran */
  var fab = $('.fab'), vus = new Set();
  if (fab && 'IntersectionObserver' in window) {
    var maj = function () { fab.classList.toggle('vu', !vus.size && scrollY > innerHeight * .9); };
    var oeil = new IntersectionObserver(function (l) { l.forEach(function (e) { e.isIntersecting ? vus.add(e.target) : vus.delete(e.target); }); maj(); }, { threshold: .2 });
    $$('a.btn,.ways a,.f1 p a').forEach(function (b) { oeil.observe(b); }); addEventListener('scroll', maj, { passive: true });
  }
  /* bouton collé (téléphone) : il s'efface avant de toucher le jeu ou un autre contact */
  var gene = new Set();
  if ('IntersectionObserver' in window) {
    var oeil2 = new IntersectionObserver(function (l) { l.forEach(function (e) { e.isIntersecting ? gene.add(e.target) : gene.delete(e.target); }); R.classList.toggle('jeu', !!gene.size); }, { rootMargin: '0px 0px 24px 0px' });
    $$('.tr-b,.ways a,.f1 a,main a.btn').forEach(function (b) { if (!b.closest('.sous')) oeil2.observe(b); });
  }
  if (!R.classList.contains('pret')) return;

  /* ---------- le dessin ---------- */
  var NUIT = '#12261f', JAUNE = '#ffd21f', AMBRE = '#eeb400', EAU = '#1a9cc0', PEAU = '#f0bf9b', BARBE = '#7b4f30';
  function membre(c, x1, y1, x2, y2, l1, l2, sens, ep, coul) {
    var dx = x2 - x1, dy = y2 - y1, d = Math.min(Math.sqrt(dx * dx + dy * dy), l1 + l2 - .1) || .1, a = Math.atan2(dy, dx), k = Math.acos(lim((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), x = x1 + Math.cos(a + sens * k) * l1, y = y1 + Math.sin(a + sens * k) * l1;
    c.strokeStyle = coul; c.lineWidth = ep; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x, y); c.lineTo(x1 + Math.cos(a) * d, y1 + Math.sin(a) * d); c.stroke();
  }
  var POSE = {
    debout: { hx: 0, hy: -60, nx: 1, ny: -102, ax: -31, ay: -54, bx: 32, by: -56, t: .02, pl: 0, y: 0, m: 0 },
    glisse: { hx: -3, hy: -50, nx: 5, ny: -90, ax: -50, ay: -80, bx: 48, by: -66, t: .06, pl: 0, y: 0, m: 0 },
    bas: { hx: -3, hy: -36, nx: 7, ny: -73, ax: -42, ay: -46, bx: 40, by: -42, t: .10, pl: 0, y: 0, m: 0 },
    panique: { hx: 5, hy: -55, nx: -9, ny: -95, ax: -56, ay: -118, bx: 44, by: -120, t: -.20, pl: -.10, y: 0, m: 0 },
    chute: { hx: -20, hy: -34, nx: -40, ny: -68, ax: -84, ay: -92, bx: 6, by: -112, t: -.30, pl: -.32, y: -3, m: .2 },
    assis: { hx: 0, hy: -13, nx: -3, ny: -54, ax: -43, ay: -3, bx: 42, by: -4, t: -.05, pl: -.05, y: -2, m: 1 },
    salut: { hx: 0, hy: -13, nx: -2, ny: -54, ax: -43, ay: -3, bx: 44, by: -92, t: .10, pl: -.05, y: -2, m: 1 },
    prise: { hx: 2, hy: -36, nx: 12, ny: -70, ax: -44, ay: -104, bx: 20, by: -12, t: .16, pl: .06, y: 0, m: 0 },
    joie: { hx: 0, hy: -58, nx: 0, ny: -100, ax: -40, ay: -142, bx: 42, by: -140, t: 0, pl: 0, y: 0, m: 0 }
  };
  function entre(a, b, t) { var r = {}; for (var k in a) r[k] = a[k] + (b[k] - a[k]) * t; return r; }
  function rider(c, p, s, o) {
    o = o || {}; c.save(); c.scale(s, s); c.lineCap = c.lineJoin = 'round';
    var pc = Math.cos(p.pl), ps = Math.sin(p.pl), pied = function (x) { return [x * pc + 8 * ps, p.y + x * ps - 8 * pc]; }, g = pied(-25), d = pied(25);
    /* planche */
    c.save(); c.translate(0, p.y); c.rotate(p.pl); c.beginPath(); c.moveTo(-74, -10); c.quadraticCurveTo(-64, -1, -48, -1); c.lineTo(48, -1); c.quadraticCurveTo(64, -1, 74, -10); c.lineWidth = 8; c.strokeStyle = '#0d5a72'; c.stroke(); c.translate(0, -1.8); c.lineWidth = 6; c.strokeStyle = EAU; c.stroke();
    c.lineWidth = 5; c.strokeStyle = JAUNE; c.beginPath(); c.moveTo(-9, -1); c.lineTo(9, -1); c.stroke(); c.restore();
    /* jambes, chaussures */
    var gen = p.m > .5 ? [1, -1] : [1, -1]; membre(c, p.hx - 9, p.hy, g[0], g[1], 30, 30, gen[0], 18, '#25463a'); membre(c, p.hx + 9, p.hy, d[0], d[1], 30, 30, gen[1], 18, '#1d392f');
    [g, d].forEach(function (f) { c.save(); c.translate(f[0], f[1]); c.rotate(p.pl); c.fillStyle = NUIT; c.beginPath(); c.moveTo(-11, 4); c.lineTo(-10, -9); c.quadraticCurveTo(0, -14, 10, -9); c.lineTo(11, 4); c.closePath(); c.fill(); c.fillStyle = '#dfe8ea'; c.fillRect(-12, -3, 24, 3.4); c.restore(); });
    /* blouson */
    var an = Math.atan2(p.nx - p.hx, p.hy - p.ny), L = Math.sqrt((p.nx - p.hx) * (p.nx - p.hx) + (p.hy - p.ny) * (p.hy - p.ny)), ca = Math.cos(an), sa = Math.sin(an), ep = function (x, y) { return [p.hx + x * ca - y * sa, p.hy + x * sa + y * ca]; };
    var eg = ep(-16, -L + 9), ed = ep(16, -L + 9);
    membre(c, eg[0], eg[1], p.ax, p.ay, 25, 25, p.ay > eg[1] ? 1 : -1, 14.5, AMBRE);
    c.save(); c.translate(p.hx, p.hy); c.rotate(an); c.beginPath(); c.moveTo(-15, 9); c.lineTo(-17, -L + 12); c.quadraticCurveTo(-12, -L + 3, 0, -L + 3); c.quadraticCurveTo(12, -L + 3, 17, -L + 12); c.lineTo(15, 9); c.closePath(); c.lineWidth = 9; c.strokeStyle = c.fillStyle = JAUNE; c.stroke(); c.fill();
    c.beginPath(); c.moveTo(-15, 11); c.lineTo(15, 11); c.lineWidth = 6; c.strokeStyle = AMBRE; c.stroke(); c.beginPath(); c.moveTo(0, -L + 8); c.lineTo(0, 9); c.lineWidth = 2.4; c.strokeStyle = NUIT; c.stroke(); c.beginPath(); c.moveTo(7, -L + 22); c.lineTo(14, -L + 20); c.stroke(); c.restore();
    membre(c, ed[0], ed[1], p.bx, p.by, 25, 25, p.by > ed[1] ? -1 : 1, 14.5, '#fbc90a');
    c.fillStyle = NUIT; [[p.ax, p.ay], [p.bx, p.by]].forEach(function (m) { c.beginPath(); c.arc(m[0], m[1], 8.6, 0, 7); c.fill(); });
    /* tête : boucles, barbe, sourire, casque vert nuit, masque */
    c.save(); c.translate(p.nx, p.ny); c.rotate(p.t); c.fillStyle = BARBE; [[-14, -9, 6], [14, -9, 6], [-13, -2, 5], [13, -2, 5]].forEach(function (b) { c.beginPath(); c.arc(b[0], b[1], b[2], 0, 7); c.fill(); });
    c.fillStyle = '#0c1a15'; c.beginPath(); c.ellipse(0, 1, 12, 6, 0, 0, 7); c.fill(); c.fillStyle = PEAU; c.beginPath(); c.arc(0, -17, 15.4, 0, 7); c.fill();
    c.fillStyle = BARBE; c.beginPath(); c.moveTo(-15.4, -17); c.quadraticCurveTo(-9, -10, 0, -12.5); c.quadraticCurveTo(9, -10, 15.4, -17); c.arc(0, -17, 15.4, 0, Math.PI); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2.8; c.beginPath(); if (o.aie) c.arc(0, -3.6, 3.6, Math.PI * 1.15, Math.PI * 1.85); else c.arc(0, -11, 5.2, .5, Math.PI - .5); c.stroke();
    if (p.m > .4) { c.fillStyle = NUIT; var cl = o.cligne ? .25 : 1; [-5.6, 5.6].forEach(function (x) { c.beginPath(); c.ellipse(x, -18.5, 1.9, 2.3 * cl, 0, 0, 7); c.fill(); }); }
    c.fillStyle = '#1f4a3a'; c.beginPath(); c.arc(0, -21, 18.4, Math.PI * .98, Math.PI * 2.02); c.quadraticCurveTo(0, -27, -18.4, -20); c.fill(); c.strokeStyle = '#3d7a63'; c.lineWidth = 2; c.beginPath(); c.arc(0, -21, 15, Math.PI * 1.25, Math.PI * 1.55); c.stroke();
    c.translate(0, mix(-18, -31, pas(.2, .8, p.m))); c.strokeStyle = '#0c1a15'; c.lineWidth = 5; c.beginPath(); c.moveTo(-17, 0); c.lineTo(17, 0); c.stroke();
    var gr = c.createLinearGradient(-13, -6, 13, 6); gr.addColorStop(0, '#ffe14a'); gr.addColorStop(.45, '#ff7a1a'); gr.addColorStop(.8, '#e0331f'); gr.addColorStop(1, '#6b2bbd'); c.fillStyle = gr; c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-10, -6.5); c.lineTo(10, -6.5); c.quadraticCurveTo(14.5, -6, 14, 0); c.quadraticCurveTo(13, 6.5, 8, 6.3); c.quadraticCurveTo(3, 6, 0, 3); c.quadraticCurveTo(-3, 6, -8, 6.3); c.quadraticCurveTo(-13, 6.5, -14, 0); c.quadraticCurveTo(-14.5, -6, -10, -6.5); c.closePath(); c.stroke(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-9, -2.5); c.lineTo(-5, -4); c.stroke(); c.restore();
    if (o.neige) { c.fillStyle = '#fff'; [[p.nx - 6, p.ny - 41, 6], [p.nx + 3, p.ny - 43, 7], [p.nx + 10, p.ny - 38, 4.5], [p.ax, p.ay - 5, 5], [p.hx - 14, p.hy - 2, 5]].forEach(function (n) { c.globalAlpha = o.neige; c.beginPath(); c.arc(n[0], n[1], n[2], 0, 7); c.fill(); }); }
    c.restore();
  }
  function flocon(c, x, y, r, a) { if (r < .3 || a < .02) return; c.globalAlpha = a; c.fillStyle = '#a9c4d6'; c.beginPath(); c.arc(x - r * .10, y + r * .12, r, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * .93, 0, 7); c.fill(); c.globalAlpha = 1; }
  /* un sapin se dessine une fois, puis se recopie */
  var SAP = {}; function sapin(c, x, y, h, a, b) { var k = a + b, m = SAP[k]; if (!m) { m = SAP[k] = document.createElement('canvas'); m.width = 200; m.height = 260; trace(m.getContext('2d'), 100, 252, 240, a, b); } var e = h / 240; c.drawImage(m, x - 100 * e, y - 252 * e, 200 * e, 260 * e); }
  function trace(c, x, y, h, a, b) { [[0, .50, 1], [.26, .40, .78], [.50, .28, .52]].forEach(function (e, i) { var y0 = y - h * e[0], w = h * e[1] * .5; c.fillStyle = a; c.beginPath(); c.moveTo(x - w, y0); c.lineTo(x, y0 - h * .5); c.lineTo(x + w, y0); c.closePath(); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(x - w * .62, y0 - h * .19); c.lineTo(x, y0 - h * .5); c.lineTo(x + w * .5, y0 - h * .25); c.lineTo(x + w * .16, y0 - h * .20); c.lineTo(x - w * .12, y0 - h * .27); c.closePath(); c.fill(); }); }
  function crete(c, W, y, h, dec, pasX, coul, bas) { c.fillStyle = coul; c.beginPath(); c.moveTo(0, bas); for (var x = 0; x <= W + pasX; x += pasX) { var u = (x + dec) * .0021; c.lineTo(x, y - h * (.5 + .28 * Math.sin(u * 1.9) + .20 * Math.sin(u * 4.7 + 1) + .11 * Math.abs(Math.sin(u * 13.0)) + .06 * Math.sin(u * 29))); } c.lineTo(W, bas); c.fill(); }
  function toile(cv, boite, dessine) {
    var mou = R.classList.contains('mou'), c = cv.getContext('2d', mou ? { willReadFrequently: true } : undefined), W, H, dpr, marche = false, vis = false, der = 0;
    function taille() { dpr = Math.min(devicePixelRatio || 1, innerWidth < 760 ? 1.5 : 1.75); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    function tour(n) { if (!vis || document.hidden) { marche = false; der = 0; return; } if (mou && der && n - der < 300) { requestAnimationFrame(tour); return; } var dt = der ? Math.min(mou ? .32 : .05, (n - der) / 1000) : .016; der = n; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); dessine(c, W, H, n / 1000, dt); requestAnimationFrame(tour); }
    function lance() { if (!marche && vis) { marche = true; requestAnimationFrame(tour); } }
    new IntersectionObserver(function (l) { vis = l[l.length - 1].isIntersecting; lance(); }, { rootMargin: '5% 0px' }).observe(boite); document.addEventListener('visibilitychange', lance); addEventListener('resize', taille); taille();
  }
  function cle(q, K) { if (q <= K[0][0]) return K[0][1]; for (var i = 1; i < K.length; i++) if (q <= K[i][0]) { var a = K[i - 1], b = K[i], t = (q - a[0]) / (b[0] - a[0]); if (b[2] !== 'l') t = t * t * (3 - 2 * t); return mix(a[1], b[1], t); } return K[K.length - 1][1]; }

  /* ---------- « Сначала все сидят на снегу » : il tombe, se relève, repart ---------- */
  var lv = $('.levels'); if (lv) (function () {
    var LI = $$('.rows li', lv), cadre = $('.lv-cadre', lv), q = -1, LEVRE = 2260, ATT = 2760;
    var sol = function (x) { return 20 * Math.sin(x * .0026 + .6) + 9 * Math.sin(x * .0071) + x * .055; };
    var bosse = function (x) { return x < LEVRE - 330 || x > LEVRE + 10 ? 0 : x > LEVRE ? 74 * (1 - (x - LEVRE) / 10) : 74 * Math.pow((x - LEVRE + 330) / 330, 2); };
    var terre = function (x) { return sol(x) - bosse(x); };
    var X = [[0, -150], [.12, 640], [.15, 700], [.38, 706], [.56, 1500], [.68, 1800], [.79, LEVRE, 'l'], [.91, ATT, 'l'], [1, 3010]];
    toile($('.lv-c', lv), lv, function (c, W, H, tps, dt) {
      var r = lv.getBoundingClientRect(), b = lim((-r.top + H * .40) / Math.max(1, r.height - H * .68), 0, 1); q = q < 0 || Math.abs(b - q) > .3 ? b : q + (b - q) * (1 - Math.exp(-dt * 9));
      var g = W < 760, s = g ? Math.min(1.5, H / 590) : Math.min(1.8, H / 530), Y0 = H * (g ? .655 : .62), wx = cle(q, X);
      var fx = g ? cle(q, [[0, -.3], [.13, .46], [.38, .46], [.6, .5], [.79, .44], [.91, .5], [1, .5]]) : cle(q, [[0, -.08], [.13, .185], [.38, .185], [.6, .49], [.68, .54], [.79, .66], [.91, .77], [1, .8]]);
      var z = g ? .8 : 1, cx = wx - fx * W / z, cy = .055 * (cx + W / z * .5), ex = function (x) { return (x - cx) * z; }, ey = function (y) { return Y0 + (y - cy) * z; };
      /* lointain */
      crete(c, W, Y0 + 24, g ? 190 : 300, cx * .10 + 400, 7, '#bfd8e8', H); crete(c, W, Y0 + 40, g ? 110 : 170, cx * .22 + 2100, 7, '#d3e5ef', H);
      for (var i = 0; i < 26; i++) { var px = i * 173 + (i * i * 37 % 90), dx = (px - cx * .55); dx = ((dx % 4500) + 4500) % 4500 - 200; if (dx < W + 100) sapin(c, dx, Y0 + 26 + (i * 29 % 14), (g ? 46 : 70) + (i * 31 % 40), '#7fa5a6', '#f4fafc'); }
      /* piste */
      c.beginPath(); c.moveTo(0, H); for (var x = 0; x <= W + 6; x += 6) c.lineTo(x, ey(terre(cx + x / z))); c.lineTo(W, H); c.closePath(); var gr = c.createLinearGradient(0, Y0 - 40, 0, H); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.55, '#f3f7f9'); gr.addColorStop(1, '#eff3f4'); c.fillStyle = gr; c.fill();
      c.strokeStyle = '#c4d6e0'; c.lineWidth = 2.5; c.beginPath(); for (x = 0; x <= W + 6; x += 6) c.lineTo(x, ey(terre(cx + x / z)) + 1); c.stroke();
      /* sa trace */
      c.strokeStyle = '#9fbdce'; c.lineWidth = 4 * z; c.lineCap = 'round'; c.beginPath(); var leve = true; for (x = Math.max(cx - 10, -300); x <= Math.min(wx, cx + W / z); x += 8) { if (x > LEVRE - 6 && x < ATT) { leve = true; continue; } c[leve ? 'moveTo' : 'lineTo'](ex(x), ey(terre(x)) + 7 + 2.5 * Math.sin(x * .05)); leve = false; } c.stroke();
      [[330, 92], [1180, 118], [1960, 96], [3330, 124]].forEach(function (a) { var x = ex(a[0]); if (x > -80 && x < W + 80) sapin(c, x, ey(terre(a[0])) + 4, a[1] * (g ? .95 : 1.35), '#1b4436', '#ffffff'); });
      /* lui */
      var vol = q > .79 && q < .91 ? (q - .79) / .12 : 0, y = vol ? mix(terre(LEVRE - 1), terre(ATT), vol) - 4 * (g ? 150 : 190) * vol * (1 - vol) : terre(wx), pente = Math.atan2(terre(wx + 26) - terre(wx - 26), 52), rot = vol ? mix(Math.atan2(-74, 170), .05, vol) - Math.PI * 2 * pas(.06, .94, vol) : wx > LEVRE - 26 && wx < LEVRE + 30 ? -.40 : pente, P, tr = Math.sin(tps * 13), P2, o = {};
      if (q < .115) { P = entre(POSE.debout, POSE.panique, pas(.02, .075, q)); P.ax += tr * 7; P.bx -= tr * 6; P.ay += Math.cos(tps * 11) * 8; P.nx += tr * 2.5; P.pl += tr * .035; }
      else if (q < .15) P = q < .133 ? entre(POSE.panique, POSE.chute, pas(.115, .133, q)) : entre(POSE.chute, POSE.assis, pas(.133, .15, q));
      else if (q < .37) { var on = pas(.21, .235, q) * (1 - pas(.32, .345, q)); P = entre(POSE.assis, POSE.salut, on); P.bx += on * Math.sin(tps * 7) * 11; P.t += Math.sin(tps * 1.7) * .07; o.cligne = (tps % 3.1) < .13; o.aie = q < .2; o.neige = 1 - pas(.355, .37, q); }
      else if (q < .44) P = q < .405 ? entre(POSE.assis, POSE.bas, pas(.37, .405, q)) : entre(POSE.bas, POSE.debout, pas(.405, .44, q));
      else if (q < .69) { P = entre(POSE.debout, POSE.glisse, pas(.44, .50, q)); var ca = Math.sin((q - .5) * 46) * pas(.5, .54, q); P.nx += ca * 11; P.hx -= ca * 5; P.ay -= ca * 14; P.by += ca * 12; P.hy += Math.abs(ca) * 7; P.pl += ca * .04; }
      else if (q < .80) P = q < .775 ? entre(POSE.glisse, POSE.bas, pas(.69, .75, q)) : entre(POSE.bas, POSE.joie, pas(.775, .80, q) * .5);
      else if (q < .92) P = vol < .72 ? entre(entre(POSE.bas, POSE.joie, .5), POSE.prise, pas(.0, .22, vol)) : entre(POSE.prise, POSE.glisse, pas(.72, .98, vol));
      else { P = q < .94 ? entre(POSE.glisse, POSE.bas, pas(.92, .93, q)) : entre(POSE.bas, POSE.joie, pas(.94, .975, q)); if (q > .97) { P.ay += Math.sin(tps * 9) * 5; P.by -= Math.sin(tps * 9) * 5; } }
      var sx = ex(wx), sy = ey(y) - 1; if (vol) { c.globalAlpha = .16; c.fillStyle = '#48748c'; c.beginPath(); c.ellipse(sx, ey(terre(wx)) + 4, 56 * s * (1 - vol * (1 - vol) * 1.6), 6 * s, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
      c.save(); c.translate(sx, sy); if (vol) { c.translate(0, -48 * s); c.rotate(rot); c.translate(0, 48 * s); } else c.rotate(rot); rider(c, P, s, o); c.restore();
      /* la poudre qu'il soulève */
      var nuage = function (xx, k, n, l) { if (k <= 0 || k >= 1) return; for (var i = 0; i < n; i++) { var a = Math.PI * (1.02 + .96 * ((i * 61 % 100) / 100)), v = l * (.35 + (i * 37 % 100) / 100), e = 1 - Math.pow(1 - k, 2.4); flocon(c, ex(xx) + Math.cos(a) * v * e * 1.35, ey(terre(xx)) + Math.sin(a) * v * e + l * .8 * k * k, (3 + (i * 13 % 11)) * s * (1 - k * .55), 1 - pas(.55, 1, k)); } };
      nuage(690, (q - .137) / .075, 34, 120 * s); nuage(ATT, (q - .905) / .07, 34, 130 * s);
      var vit = q > .36 && q < .79 || q > .91 && q < .985 ? Math.min(1, Math.abs(b - q) * 60 + .35) : q < .13 ? .8 : 0; if (vit && !vol) for (i = 0; i < 12; i++) { var u = (tps * 1.7 + i / 12) % 1; flocon(c, sx - (30 + u * 95) * s, sy - (Math.sin(u * 3.1) * 26 * ((i * 7 % 5) / 4 + .3)) * s, (6 - u * 4.6) * s * vit, (1 - u) * .95); }
      /* les trois niveaux s'allument à son passage */
      var ici = q < .40 ? 0 : q < .68 ? 1 : 2; LI.forEach(function (l, i) { l.classList.toggle('ici', i === ici); l.classList.toggle('vu', i <= ici); });
    });
  })();

  /* ---------- le trucomètre ---------- */
  var tr = $('.tricks'); if (tr) (function () {
    var cv = $('.tr-c', tr), va = $('.tr-v', tr), go = $('.tr-go', tr), re = $('.tr-r', tr), T = JSON.parse(tr.dataset.mots), W0, H0, s0 = 1, etat = 'attend', t = 0, h = 0, rot = 0, vit = 0, vh = 0, G = 1500, deg = 0, rec = 0, choc = 0, joue = false, demo = 0, flocs = [], ruban = [], pre = null, cam = 0, cible = 0, rate = false, X = 0, der = null, pt = null, sens = 1;
    function lance(force, dir, auto) {
      if (etat === 'vol') return; if (!auto) joue = true; force = lim(force, .12, 1); sens = dir < 0 ? -1 : 1; var du = .85 + 1.35 * force; vh = G * du / 2; vit = 300 + 430 * force; var tot = vit * du, n = Math.max(1, Math.round(tot / 360)), ec = tot - n * 360; rate = !auto && Math.abs(ec) > 128;
      cible = rate ? tot : n * 360; vit = cible / du; etat = 'vol'; t = 0; h = 0; rot = 0; deg = 0; va.textContent = ''; ruban = []; eclat(26, 1); 
    }
    function eclat(n, f) { for (var i = 0; i < n; i++) { var a = -Math.PI * Math.random(), v = (120 + Math.random() * 430) * f; flocs.push({ x: (Math.random() - .5) * 90, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .95, r: 2.5 + Math.random() * 9, t: 0, d: .7 + Math.random() * .8 }); } if (flocs.length > 160) flocs.splice(0, flocs.length - 160); }
    toile(cv, tr, function (c, W, H, tps, dt) {
      W0 = W; H0 = H; var g = W < 760, s = s0 = g ? Math.min(1.25, H / 560) : Math.min(1.75, H / 470), Y0 = H * (g ? .66 : .74), x0 = W * (g ? .5 : .60), P, o = {}; t += dt; choc *= Math.exp(-dt * 5);
      if (etat === 'vol') { h += vh * dt; vh -= G * dt; rot += vit * dt; deg = Math.min(cible, rot); if (h <= 0) { h = 0; etat = rate ? 'rate' : 'pose'; t = 0; choc = 1; eclat(rate ? 60 : 44, 1.15); if (joue) { if (!rate && cible > rec) rec = cible; va.textContent = rate ? T.rate : cible >= 1080 ? T.fou : cible >= 720 ? T.bien : T.ok; if (rec) re.textContent = T.rec + ' ' + rec + '°'; } deg = cible; rot = rate ? 0 : 0; } }
      else if (etat === 'pose' && t > 1.7 || etat === 'rate' && t > 2.6) { etat = 'attend'; t = 0; }
      if (!joue && etat === 'attend' && !demo && t > .7 && tr.getBoundingClientRect().top < H * .35) { demo = 1; lance(.12, 1, true); }
      var haut = Math.max(0, h - H * (g ? .30 : .34)); cam += (haut - cam) * (1 - Math.exp(-dt * 12)); var yg = Y0 + cam;
      /* décor : montagnes, sapins, piste */
      crete(c, W, yg * .30 + Y0 * .70 + 10, H * .42, 900, 7, 'rgba(255,255,255,.20)', H + cam + 50); crete(c, W, yg * .5 + Y0 * .5 + 20, H * .24, 2600, 7, 'rgba(255,255,255,.34)', H + cam + 50);
      /* les degrés, en géant derrière lui */
      var txt = Math.round(deg / 10) * 10 + '°', F = H * (g ? .30 : .37), za = 1 + choc * .14 + (etat === 'vol' ? .03 : 0); c.save(); c.translate(x0, H * (g ? .37 : .49)); c.scale(za, za); c.font = '400 100px "Dela Gothic One",Impact,sans-serif'; F = Math.min(F, (g ? W * .80 : W * .60) / c.measureText(txt.length < 4 ? '360°' : txt).width * 100); c.font = '400 ' + F + 'px "Dela Gothic One",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(8,50,66,.28)'; c.fillText(txt, F * .022, F * .035); c.fillStyle = JAUNE; c.fillText(txt, 0, 0); c.restore();
      for (var i = 0; i < 9; i++) { var xs = ((i * 211 + 60) % (W + 160)) - 60; if (Math.abs(xs - x0) > 110) sapin(c, xs, yg + 8, (g ? 58 : 92) + (i * 41 % 60), '#12463f', '#ffffff'); }
      c.beginPath(); c.moveTo(-8, H + 8); for (var x = -8; x <= W + 16; x += 8) { var u = (x - x0) / W; c.lineTo(x, yg + 26 * u * u * 2 - 7 * Math.cos(u * 9) + 7 + (Math.abs(x - x0) < 80 ? 0 : 3 * Math.sin(x * .03))); } c.lineTo(W + 16, H + 8); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#b9dbe6'; c.lineWidth = 2.5; c.stroke();
      if (h > 4) { c.globalAlpha = .20 * (1 - lim(h / 900, 0, .7)); c.fillStyle = '#0d5a72'; c.beginPath(); c.ellipse(x0, yg + 5, 62 * s * (1 - lim(h / 1400, 0, .5)), 7 * s, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
      if (etat === 'vol') { var av = h / Math.max(1, h + 120); P = t < .16 ? entre(POSE.bas, POSE.joie, pas(0, .16, t)) : vh > -G * .28 ? entre(POSE.joie, POSE.prise, pas(.12, .34, t)) : entre(POSE.prise, POSE.glisse, pas(-G * .28, -G * .42, -(-vh))); if (vh < -G * .28) P = entre(POSE.prise, POSE.glisse, pas(G * .28, G * .46, -vh)); }
      else if (etat === 'pose') { P = t < .16 ? entre(POSE.glisse, POSE.bas, pas(0, .10, t)) : entre(POSE.bas, POSE.joie, pas(.16, .42, t)); if (t > .42) P.ay += Math.sin(tps * 13) * 5, P.by -= Math.sin(tps * 13) * 5; if (t > 1.35) P = entre(P, POSE.debout, pas(1.35, 1.7, t)); }
      else if (etat === 'rate') { P = t < .22 ? entre(POSE.chute, POSE.assis, pas(.04, .22, t)) : entre(POSE.assis, POSE.salut, pas(.9, 1.1, t) * (1 - pas(1.9, 2.1, t))); if (t > .9 && t < 2) P.bx += Math.sin(tps * 8) * 10; if (t > 2.2) P = entre(POSE.assis, POSE.debout, pas(2.2, 2.6, t)); o.aie = t < .9; o.neige = 1 - pas(2.2, 2.5, t); o.cligne = tps % 2.7 < .12; }
      else { P = entre(POSE.debout, POSE.glisse, .5 + .5 * Math.sin(tps * 2.4)); if (pt) P = entre(P, POSE.bas, pt.f); P.t += Math.sin(tps * 1.3) * .05; }
      var ang = etat === 'vol' ? sens * rot * Math.PI / 180 : 0, yr = yg - h * 1 + (choc > .3 && etat === 'pose' ? 3 : 0);
      if (etat === 'vol') { var c1 = Math.cos(ang), s1 = Math.sin(ang), k = 50 * s; av = ruban.length && pre ? pre : [ang, yr]; var nb = Math.max(1, Math.ceil(Math.abs(ang - av[0]) / .14)); for (i = 1; i <= nb; i++) { var an = mix(av[0], ang, i / nb), yj = mix(av[1], yr, i / nb); c1 = Math.cos(an); s1 = Math.sin(an); ruban.push([x0 + 74 * s * c1 - k * s1, yj - k + 74 * s * s1 + k * c1, x0 - 74 * s * c1 - k * s1, yj - k - 74 * s * s1 + k * c1, cam]); } pre = [ang, yr]; while (ruban.length > 22) ruban.shift(); } else if (ruban.length) ruban.shift();
      [0, 2].forEach(function (d) { for (var i = 1; i < ruban.length; i++) { var a = ruban[i - 1], b = ruban[i]; c.globalAlpha = i / ruban.length * .75; c.strokeStyle = d ? '#ffffff' : JAUNE; c.lineWidth = 9 * s * i / ruban.length; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[d], a[d + 1] + cam - a[4]); c.lineTo(b[d], b[d + 1] + cam - b[4]); c.stroke(); } }); c.globalAlpha = 1;
      c.save(); c.translate(x0, yr - 50 * s); c.rotate(ang); c.translate(0, 50 * s); rider(c, P, s, o); c.restore();
      flocs = flocs.filter(function (f) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 760 * dt; f.vx *= 1 - dt * 1.2; if (f.y > 14) return false; flocon(c, x0 + f.x * s * .8, yg + f.y * s * .8, f.r * s * (1 - f.t / f.d * .4), 1 - pas(.6, 1, f.t / f.d)); return f.t < f.d; });
      /* invitation : une flèche qui tourne, jusqu'au premier geste */
      if (!joue && etat === 'attend' && t > .4) { var a0 = pas(.4, .9, t), k2 = (tps * .55) % 1; c.save(); c.translate(x0, yg - 62 * s); c.globalAlpha = a0; c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; var rr = 104 * s, de = -.1 + k2 * .5, fi = de - 1.5; c.beginPath(); c.arc(0, 0, rr, fi, de - .0); c.stroke(); c.translate(Math.cos(fi) * rr, Math.sin(fi) * rr); c.rotate(fi - Math.PI / 2); c.beginPath(); c.moveTo(14, 0); c.lineTo(-7, -11); c.lineTo(-7, 11); c.closePath(); c.fill(); c.restore(); }
    });
    /* le geste : partout en travers, dans tous les sens sur lui */
    var prise = $('.tr-p', tr);
    [cv, prise].forEach(function (e) {
      e.addEventListener('pointerdown', function (v) { pt = { x: v.clientX, y: v.clientY, t: v.timeStamp, f: 0, l: [[v.clientX, v.clientY, v.timeStamp]] }; try { e.setPointerCapture(v.pointerId); } catch (x) {} });
      e.addEventListener('pointermove', function (v) { if (!pt) return; pt.l.push([v.clientX, v.clientY, v.timeStamp]); if (pt.l.length > 7) pt.l.shift(); pt.f = lim(Math.hypot(v.clientX - pt.x, v.clientY - pt.y) / 90, 0, 1); });
      e.addEventListener('pointerup', function (v) { if (!pt) return; var a = pt.l[0], dx = v.clientX - a[0], dy = v.clientY - a[1], tot = Math.hypot(v.clientX - pt.x, v.clientY - pt.y), d = Math.hypot(dx, dy), ms = Math.max(16, v.timeStamp - a[2]); if (tot < 10) { if (e === prise) lance(.15 + Math.random() * .25, 1); } else lance(.15 + d / ms / 2.6 * .85, Math.abs(dx) > 12 ? dx : 1); pt = null; });
      e.addEventListener('pointercancel', function () { pt = null; });
    });
    go.addEventListener('click', function () { lance(.25 + Math.random() * .75, Math.random() < .7 ? 1 : -1); });
  })();

  /* ---------- arrivées, lumière du jour, planche du pied de page ---------- */
  var pl = $('.place'), pi = pl && $('img', pl), pf = $('.planche'), prevu = false;
  function defile() {
    prevu = false; var h = innerHeight, r;
    if (pl) { r = pl.getBoundingClientRect(); if (r.top < h && r.bottom > 0) { var k = lim((h - r.top) / (h + r.height), 0, 1); pi.style.transform = 'translate3d(0,' + ((k - .5) * 13).toFixed(2) + '%,0) scale(1.16)'; pl.style.setProperty('--j', pas(.18, .82, k).toFixed(3)); } }
    if (pf) { r = pf.parentElement.getBoundingClientRect(); if (r.top < h) { var d = 1 - lim((h - r.top) / Math.min(h * .62, r.height * .8), 0, 1); pf.style.setProperty('--g', (d * d).toFixed(4)); if (d < .16) pf.classList.add('la'); else if (d > .8) pf.classList.remove('la'); } }
  }
  addEventListener('scroll', function () { if (!prevu) { prevu = true; requestAnimationFrame(defile); } }, { passive: true }); addEventListener('resize', defile); defile();
  var arr = new IntersectionObserver(function (l) { l.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('la'); arr.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
  $$('.levels h2,.levels .sub,.tr-h>*,.place h2,.place p,.call h2,.call p,.ways li,.story p,.pano img,.who h2,.who li,.facts h2,.facts dl>div,.facts li,.msg h2,.msg h2+p,.msg .btns,.bubble,.bubble p').forEach(function (e) {
    if (e.getBoundingClientRect().top < innerHeight) return; var f = [].indexOf.call(e.parentElement.children, e); if (/^(LI|DIV)$/.test(e.tagName) || e.parentElement.matches('.bubble')) e.style.setProperty('--d', Math.min(f, 6) * .07 + 's'); e.classList.add('av'); arr.observe(e);
  });
})();
