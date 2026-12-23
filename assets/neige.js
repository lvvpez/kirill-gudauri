/* Kirill : la poudre. Une petite scène en WebGL (grains, bouffées, rideau de neige, portrait au masque-miroir). Aucune librairie.
   Sans ce fichier, sans WebGL ou en « animations réduites », la page reste complète et immobile. */
(function () {
  var R = document.documentElement, $ = function (s, c) { return (c || document).querySelector(s); }, $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  if (!R.classList.contains('pret')) return;
  var lim = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return a + (b - a) * t; };
  var pas = function (a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var cv = $('.relief-gl'); if (!cv) return;
  var IMG = (document.currentScript ? document.currentScript.src : $('script[src*="neige.js"]').src).replace(/assets\/neige\.js.*$/, 'img/');
  var petit = innerWidth < 760, S = petit ? '-s' : '';
  /* la scène dessine elle-même ces photos : elles sortent de la page (jamais chargées pour rien) et reviennent si la scène s'arrête */
  var photos = [], renonce = function () { photos.forEach(function (p) { p[1].replaceWith(p[0]); }); photos = []; R.classList.remove('pret'); };

  /* ================= moteur ================= */
  var opt = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' };
  var gl = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt); if (!gl) return renonce();
  var W2 = !!window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext;
  cv.addEventListener('webglcontextlost', renonce);
  $$('.hero picture,.me-img picture,.bio-img picture').forEach(function (p) {
    var c = document.createComment(''), i = $('img', p); cv.setAttribute('role', 'img'); cv.removeAttribute('aria-hidden');
    cv.setAttribute('aria-label', [cv.getAttribute('aria-label'), i.alt].filter(Boolean).join('. ')); p.replaceWith(c); photos.push([p, c]);
  });
  /* sans carte graphique : moins de points et 4 images par seconde, pour ne pas bloquer la page */
  var inf = gl.getExtension('WEBGL_debug_renderer_info'), mou = !!inf && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(inf.UNMASKED_RENDERER_WEBGL)); if (mou) R.classList.add('mou');
  var PROJ = 'precision highp float;uniform vec2 u_vp,u_cam;uniform vec3 u_piv;const float D=1100.;' +
    'vec4 proj(vec3 p){p-=u_piv;float a=cos(u_cam.x),b=sin(u_cam.x),c=cos(u_cam.y),d=sin(u_cam.y);p=vec3(p.x*a+p.z*b,p.y,-p.x*b+p.z*a);p=vec3(p.x,p.y*c-p.z*d,p.y*d+p.z*c);' +
    'float s=D/max(30.,D-p.z);return vec4(p.xy*s+u_piv.xy,s,p.z);}vec2 clip(vec2 q){return vec2(q.x/u_vp.x*2.-1.,1.-q.y/u_vp.y*2.);}\n';
  function prog(v, f) {
    var p = gl.createProgram(); [[gl.VERTEX_SHADER, PROJ + v], [gl.FRAGMENT_SHADER, 'precision highp float;\n' + f]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s);
    }); gl.linkProgram(p); var u = {}, a = {}, i, n;
    for (i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { var q = gl.getActiveUniform(p, i); u[q.name] = [gl.getUniformLocation(p, q.name), q.type]; }
    for (i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i < n; i++) { var r = gl.getActiveAttrib(p, i); a[r.name] = gl.getAttribLocation(p, r.name); }
    return { p: p, u: u, a: a };
  }
  function regle(P, o) {
    gl.useProgram(P.p); var t = 0;
    for (var k in o) {
      var u = P.u[k], v = o[k]; if (!u) continue;
      if (u[1] === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + t); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(u[0], t++); }
      else if (typeof v === 'number') gl.uniform1f(u[0], v); else gl['uniform' + v.length + 'f'].apply(gl, [u[0]].concat(v));
    }
  }
  function lie(P, buf, champs, pasO) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); var o = 0;
    champs.forEach(function (c) { var l = P.a[c[0]]; if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, c[1], gl.FLOAT, false, pasO * 4, o * 4); } o += c[1]; });
  }
  function texture(url, repete) {
    var T = { t: gl.createTexture(), ok: false, w: 1, h: 1 }; gl.bindTexture(gl.TEXTURE_2D, T.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    var i = new Image(); i.decoding = 'async'; i.src = IMG + url;
    T.pret = (i.decode ? i.decode() : new Promise(function (a, b) { i.onload = a; i.onerror = b; })).then(function () {
      gl.bindTexture(gl.TEXTURE_2D, T.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
      var m = W2 || repete; if (m) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE); }); T.w = i.naturalWidth; T.h = i.naturalHeight; T.ok = true;
    }).catch(function () {}); return T;
  }

  /* grains : la position se calcule sur la carte graphique, à l'instant t et juste avant ; entre les deux, la traînée */
  var pGrain = prog('attribute vec2 a_c;attribute vec4 a_s;attribute vec3 a_r;uniform float u_t,u_dt,u_b,u_db,u_passe,u_ray,u_L,u_om;uniform vec2 u_org,u_bo;uniform vec4 u_cal;varying vec2 v_q;varying vec3 v_i;' +
    'float w(float r,float v,float t){return r+v*t-floor(r+v*u_t);}' +
    'vec3 ou(float t,float b){if(a_r.x<.5)return vec3((w(a_s.x,-.30-.25*a_r.y,t)*1.7-.35)*u_vp.x,(w(a_s.y,.75+.6*a_s.w,t)*1.5-.25)*u_vp.y,mix(-560.,640.,a_s.z));' +
    'if(a_r.x<1.5){float g=max(0.,w(a_s.x,.85,t)),h=mix(2.35,4.45,a_s.y),v=u_L*(.25+1.25*a_s.w*a_s.w),d=(1.-exp(-3.*g))*.62;return vec3(u_org.x+(a_r.y-.55)*u_L*.55+cos(h)*v*d-u_L*.35*g,u_org.y+sin(h)*v*d+u_L*.62*g*g,(a_s.z-.5)*u_L*1.7*d);}' +
    'vec3 e=normalize(vec3((a_s.x-.5)*2.6,(a_s.y-.5)*2.,.15+a_s.z*1.1));return vec3(u_bo,0.)+e*(1.-exp(-3.4*b))*1500.*(.35+a_s.w);}' +
    'void main(){vec3 p=ou(u_t,u_b);vec4 A=proj(p),B=proj(ou(u_t-u_dt,max(0.,u_b-u_db)));float z=p.z,pr=smoothstep(180.,620.,z),k=a_r.z*a_r.z,al=1.;' +
    'float r=mix(.9,3.1,k)*u_ray;if(a_r.x<.5){r*=1.+pr*5.5;al=mix(.95,mix(.26,.42,u_om),pr);}else if(a_r.x<1.5){float g=w(a_s.x,.85,u_t);r*=1.15;al=smoothstep(0.,.05,g)*(1.-smoothstep(.7,1.,g));}else{r*=1.5;al=u_b>0.?(1.-smoothstep(.45,1.,u_b)):0.;}' +
    'r*=clamp(A.z,.4,4.);vec2 d=A.xy-B.xy;float l=min(length(d),u_vp.y*.5);d=l>.01?normalize(d):vec2(1.,0.);float ext=r+l*.5;vec2 q=A.xy-d*l*.5+d*a_c.x*ext+vec2(-d.y,d.x)*a_c.y*r;v_q=vec2(a_c.x*ext/r,a_c.y);v_i=vec3(l*.5/r,al,mix(.28,.95,a_r.x<.5?pr:.1));' +
    /* u_cal : un texte à laisser net (centre, demi-tailles) */
    'if(u_cal.z>0.){vec2 c=max(abs(A.xy-u_cal.xy)-u_cal.zw,0.);al*=smoothstep(4.,34.,length(c));v_i.y=al;}' +
    'bool non=al<.01||r<.05||(u_passe>.5?z<0.:(u_passe<-.5?z>=0.:false));gl_Position=non?vec4(2.,2.,2.,1.):vec4(clip(q),0.,1.);}',
    'uniform float u_om;varying vec2 v_q;varying vec3 v_i;void main(){float d=length(vec2(max(abs(v_q.x)-v_i.x,0.),v_q.y));if(d>1.)discard;float a=(1.-smoothstep(1.-v_i.z,1.,d))*v_i.y/(1.+v_i.x*.22);' +
    'float li=clamp(.62-v_q.y*.45+v_q.x*.12/(1.+v_i.x),0.,1.);vec3 c=mix(mix(vec3(1.),vec3(.50,.64,.76),u_om),vec3(1.),li);gl_FragColor=vec4(c*a,a);}');
  var NG = petit ? 760 : 1700, bGrain = gl.createBuffer(); (function () {
    var g = 7, al = function () { g = (g * 16807) % 2147483647; return g / 2147483647; }, t = new Float32Array(NG * 6 * 9), o = 0, C = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1];
    for (var i = 0; i < NG; i++) { var s = [al(), al(), al(), al(), i % 8 < 3 ? 0 : i % 8 < 6 ? 1 : 2, al(), al()]; for (var k = 0; k < 6; k++) { t[o++] = C[k * 2]; t[o++] = C[k * 2 + 1]; for (var j = 0; j < 7; j++) t[o++] = s[j]; } }
    gl.bindBuffer(gl.ARRAY_BUFFER, bGrain); gl.bufferData(gl.ARRAY_BUFFER, t, gl.STATIC_DRAW);
  })();
  function grains(o) { regle(pGrain, G); regle(pGrain, o); lie(pGrain, bGrain, [['a_c', 2], ['a_s', 4], ['a_r', 3]], 9); gl.drawArrays(gl.TRIANGLES, 0, NG * 6); }

  /* bouffées */
  var pBouf = prog('attribute vec4 a_p;attribute vec2 a_a;varying vec2 v_u,v_a;void main(){v_u=a_p.zw;v_a=a_a;gl_Position=vec4(clip(a_p.xy),0.,1.);}',
    'uniform sampler2D u_i;varying vec2 v_u,v_a;void main(){vec4 c=texture2D(u_i,v_u);c.rgb=mix(c.rgb,vec3(c.a),v_a.y);gl_FragColor=c*v_a.x;}');
  var bBouf = gl.createBuffer(), tBouf = new Float32Array(64 * 36);
  function bouffees(L) { /* [x, y, taille, angle, opacité, case, clarté] */
    var o = 0, n = 0; L.forEach(function (b) {
      if (b[4] < .01 || n > 63) return; n++; var c = Math.cos(b[3]) * b[2] / 2, s = Math.sin(b[3]) * b[2] / 2, u = (b[5] % 2) / 2, v = (b[5] >> 1) / 2;
      [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]].forEach(function (k) { tBouf[o++] = b[0] + k[0] * c - k[1] * s; tBouf[o++] = b[1] + k[0] * s + k[1] * c; tBouf[o++] = u + (k[0] + 1) / 4 * .992 + .002; tBouf[o++] = v + (k[1] + 1) / 4 * .992 + .002; tBouf[o++] = b[4]; tBouf[o++] = b[6] || 0; });
    }); if (!n) return; regle(pBouf, { u_vp: G.u_vp, u_i: TX.poudre }); gl.bindBuffer(gl.ARRAY_BUFFER, bBouf); gl.bufferData(gl.ARRAY_BUFFER, tBouf.subarray(0, o), gl.DYNAMIC_DRAW); lie(pBouf, bBouf, [['a_p', 4], ['a_a', 2]], 6); gl.drawArrays(gl.TRIANGLES, 0, n * 6);
  }

  /* carré plein écran, rider, nuit, rideau, portrait : même tampon de 6 points */
  var bCar = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bCar); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW);
  function carre(P, o) { regle(P, G); regle(P, o); lie(P, bCar, [['a_c', 2]], 2); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  var VB = 'attribute vec2 a_c;uniform vec4 u_box;varying vec2 v_u,v_p;void main(){v_u=a_c;v_p=u_box.xy+a_c*u_box.zw;gl_Position=vec4(clip(v_p),0.,1.);}';
  var pRider = prog('attribute vec2 a_c;uniform vec4 u_box;varying vec2 v_u;void main(){v_u=a_c;vec4 q=proj(vec3(u_box.xy+a_c*u_box.zw,0.));float w=1./q.z;gl_Position=vec4(clip(q.xy)*w,0.,w);}',
    'uniform sampler2D u_i,u_d;uniform vec2 u_rel,u_tr;uniform float u_a;varying vec2 v_u;vec4 px(vec2 u){float d=texture2D(u_d,u).r-.55;return texture2D(u_i,clamp(u-u_rel*d,.001,.999));}' +
    'void main(){vec4 c;if(dot(u_tr,u_tr)<1e-7)c=px(v_u);else{c=vec4(0.);for(int i=0;i<12;i++){float k=float(i)/11.;c+=px(v_u+u_tr*k)*(1.-.55*k);}c/=8.7;}gl_FragColor=c*u_a;}');
  var pNuit = prog(VB, 'uniform vec2 u_c,u_vp;uniform float u_a;uniform sampler2D u_n;varying vec2 v_p;void main(){float d=distance(v_p,u_c)/max(u_vp.x,u_vp.y);vec3 c=mix(vec3(.165,.385,.310),vec3(.071,.149,.122),smoothstep(0.,.62,d));c+=(texture2D(u_n,v_p/97.).r-.5)*.012;gl_FragColor=vec4(c*u_a,u_a);}');
  var pRideau = prog(VB, 'uniform sampler2D u_n;uniform vec2 u_vp,u_c;uniform float u_t,u_o,u_m,u_f,u_bk,u_ba;uniform vec3 u_sol;varying vec2 v_p;' +
    'void main(){float m=min(min(u_vp.x,u_vp.y)*1.15,900.);vec2 p=v_p/m,q=v_p/u_vp;vec2 d2=p*1.35+vec2(.37-u_t*.16,.11+u_t*.08);float n1=texture2D(u_n,p*.42+vec2(-u_t*.10,u_t*.05)).r,n2=texture2D(u_n,d2).r,n3=texture2D(u_n,d2+vec2(.010,-.013)).r,n=n1*.62+n2*.38,a=0.;' +
    'if(u_o<3.4)a=max(a,smoothstep(-.04,.34,distance(v_p,u_c)/m-u_o+(n-.5)*1.5));' +
    'if(u_m>0.){float e=smoothstep(-.05,.26,-.8+u_m*2.7-.95*q.x-.2*(1.-q.y)+(n-.5)*1.05);if(u_f>0.){float nv=texture2D(u_n,vec2(p.x*.62,p.y*.30-u_f*.40)).r*.7+n2*.3;e*=smoothstep(-.04,.30,q.y-mix(-.50,1.55,u_f)+(nv-.5)*.85);}a=max(a,e);}' +
    'float y=(v_p.y-u_bk)/max(26.,u_vp.y*.075),b=u_ba*smoothstep(-.1,.75,y+(n-.5)*2.1);a=max(a,b);float ha=fract(sin(dot(floor(v_p/1.6),vec2(12.9898,78.233)))*43758.5453);a=clamp(a+(ha-.5)*2.6*a*(1.-a),0.,1.);if(a<.004)discard;' +
    'float gr=texture2D(u_n,p*7.3+vec2(u_t*.9,-u_t*.3)).r,n4=texture2D(u_n,p*.42+vec2(-u_t*.10,u_t*.05)+vec2(.030,-.040)).r;float li=clamp(.60+(n1-n4)*1.1+(n2-n3)*1.0+(n1-.5)*.22+(gr-.5)*.42+(ha-.5)*.10,0.,1.);vec3 c=mix(vec3(.835,.895,.945),vec3(1.),smoothstep(0.,1.,li));c=mix(c,u_sol,u_ba*smoothstep(.9,2.6,y));gl_FragColor=vec4(c*a,a);}');
  var pPort = prog(VB, 'uniform sampler2D u_i,u_d,u_v,u_r;uniform vec4 u_len;uniform vec2 u_rel,u_foc,u_dec,u_som;uniform float u_ech,u_bul,u_e,u_gl,u_a;varying vec2 v_u,v_p;' +
    'void main(){float d=texture2D(u_d,v_u).r;vec2 u=v_u-u_rel*(d-.84);d=texture2D(u_d,u).r;u=v_u-u_rel*(d-.84);vec4 c=texture2D(u_i,clamp(u,.001,.999));vec2 l=(u-u_len.xy)/u_len.zw;' +
    'if(l.x>0.&&l.x<1.&&l.y>0.&&l.y<1.){vec4 v=texture2D(u_v,l);float m=v.a;vec3 g=v.rgb/max(m,.02);vec2 q=(l-.5)*vec2(1.,.5333);float r2=dot(q,q);vec2 k=u_foc+(q-u_dec)*(1.+u_bul*r2)*vec2(1.,1.948)*u_ech;' +
    'vec3 f=texture2D(u_r,clamp(k,.003,.997)).rgb;f=mix(f,f*f*(3.-2.*f),.35);float bo=g.r;f*=mix(1.,mix(.16,1.02,smoothstep(0.,.75,bo)),.35+.65*u_e);' +
    'float s=q.x+q.y*.55-u_gl;f+=u_e*(.34*exp(-s*s*260.)+.16*exp(-(s-.085)*(s-.085)*2600.))*smoothstep(.1,.6,bo);f+=u_e*vec3(.10,.05,-.02)*smoothstep(.10,.5,l.y)*(1.-smoothstep(.5,1.,l.y))*.6;c.rgb=mix(c.rgb,f,m);c.a=max(c.a,m);}' +
    'float bas=smoothstep(.55,.80,v_u.y);c*=mix(1.,smoothstep(0.,.09,v_u.x)*smoothstep(0.,.05,1.-v_u.x),bas);c*=1.-smoothstep(u_som.x,u_som.y,v_p.y)*.93;gl_FragColor=c*u_a;}');

  var TX = { bruit: texture('bruit.jpg', true), poudre: texture('poudre' + S + '.webp') };
  var W = 1, H = 1, G = { u_vp: [1, 1], u_cam: [0, 0], u_piv: [0, 0, 0] }, qual = mou ? .55 : Math.min(devicePixelRatio || 1, petit ? 1.35 : 1.5), apres = [];
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  function taille() { W = cv.clientWidth || 1; H = cv.clientHeight || 1; var q = Math.min(qual, Math.sqrt((mou ? 6e5 : 5e6) / (W * H))), a = Math.round(W * q), b = Math.round(H * q); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } gl.viewport(0, 0, a, b); G.u_vp = [W, H]; apres.forEach(function (f) { f(); }); }
  function proj(x, y, z) { var p = G.u_piv, a = Math.cos(G.u_cam[0]), b = Math.sin(G.u_cam[0]), c = Math.cos(G.u_cam[1]), d = Math.sin(G.u_cam[1]); x -= p[0]; y -= p[1]; z -= p[2]; var x1 = x * a + z * b, z1 = -x * b + z * a, y1 = y * c - z1 * d, z2 = y * d + z1 * c, s = 1100 / Math.max(30, 1100 - z2); return [x1 * s + p[0], y1 * s + p[1], s]; }

  /* souris, doigt, inclinaison du téléphone */
  var tx = 0, ty = 0, mx = 0, my = 0;
  addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') tx = ty = 0; }, { passive: true }); addEventListener('pointercancel', function () { tx = ty = 0; }, { passive: true });
  addEventListener('deviceorientation', function (e) { if (e.gamma == null) return; tx = lim(e.gamma / 28, -1, 1); ty = lim((e.beta - 45) / 40, -1, 1); }, { passive: true });

  /* horloge : part quand les images du premier écran sont prêtes, 2,5 s au plus tard ; s'arrête hors écran et onglet caché */
  function joue(boite, images, scene) {
    var t0 = 0, marche = false, visible = true, der = 0, lent = 0, bouge = 0; if (mou) addEventListener('scroll', function () { bouge = performance.now(); }, { passive: true });
    function part() { if (!t0) { t0 = performance.now(); R.classList.add('parti'); } }
    function tour(n) {
      if (!visible || document.hidden || !R.classList.contains('pret')) { marche = false; der = 0; return; }
      if (mou && der && n - der < (n - bouge < 700 || n - t0 < 4200 ? 230 : 900)) { requestAnimationFrame(tour); return; }
      var dt = der ? Math.min(mou ? .9 : .05, (n - der) / 1000) : .016; der = n; mx += (tx - mx) * (1 - Math.exp(-dt * 3.2)); my += (ty - my) * (1 - Math.exp(-dt * 3.2));
      if (t0) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); scene((n - t0) / 1000, dt); }
      lent += ((dt > .026 ? 1 : 0) - lent) * .03; if (!mou && lent > .7 && qual > .8 && n - t0 > 3000) { qual = Math.max(.75, qual * .72); lent = 0; taille(); }
      requestAnimationFrame(tour);
    }
    function lance() { if (!marche) { marche = true; requestAnimationFrame(tour); } }
    new IntersectionObserver(function (l) { visible = l[l.length - 1].isIntersecting; if (visible) lance(); }, { rootMargin: '10% 0px' }).observe(boite);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) lance(); });
    addEventListener('resize', taille); taille(); lance(); Promise.all(images.map(function (i) { return i.pret; })).then(part); setTimeout(part, 2500);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(taille);
  }
  /* temps qui se fige : rapide au départ, presque arrêté ensuite */
  var fige = function (t, reste) { return .62 * (1 - Math.exp(-t * 2.1)) + t * reste; };

  /* portrait : boîte de la photo, verre du masque (en part de la photo) */
  var KW = 1338, KH = 1364, LEN = [424 / KW, 8 / KH, 540 / KW, 288 / KH], LX = 690, LY = 116;
  function chargePortrait() { TX.port = texture('portrait' + S + '.webp'); TX.portd = texture('portrait-d.jpg'); TX.verre = texture('verre.webp'); TX.reflet = texture('reflet' + S + '.jpg'); return [TX.port, TX.portd, TX.verre, TX.reflet]; }
  function portrait(o) { /* e : 0 = dans le verre, 1 = portrait posé ; o.x, o.y, o.s = place finale */
    var e = o.e, S0 = Math.max(W / 262, H / 146) * 1.02, s = Math.exp(mix(Math.log(S0), Math.log(o.s), e)), fx = o.x + LX * o.s, fy = o.y + LY * o.s, k = (S0 - s) / (S0 - o.s), cx = mix(W / 2, fx, k), cy = mix(H / 2, fy, k);
    var et = pas(.25, 1, e), L0 = [cx + (424 - LX) * s, cy + (8 - LY) * s, 540 * s, 288 * s], xa = Math.max(0, L0[0]), xb = Math.min(W, L0[0] + L0[2]), ya = Math.max(0, L0[1]), yb = Math.min(H, L0[1] + L0[3]);
    var vw = Math.max(.05, (xb - xa) / L0[2]), vh = Math.max(.05, (yb - ya) / L0[2]), ec = mix(.95, .84, et) / Math.max(vw, vh * 1.948) / (1 + .9 * et * .16), dqx = ((xa + xb) / 2 - L0[0]) / L0[2] - .5, dqy = ((ya + yb) / 2 - L0[1]) / L0[2] - .2667;
    var li = .5 * vw * ec * (1 + .9 * et * .2), F = lim(mix(W < H ? .38 : .5, .48, e), Math.min(.5, li), Math.max(.5, 1 - li)), vx = mx * mix(.012, .055, e) + Math.sin(o.t * .4) * mix(.004, .012, e), vy = my * mix(.008, .03, e) - (o.gl || 0);
    carre(pPort, { u_box: [cx - LX * s, cy - LY * s, KW * s, KH * s], u_i: TX.port, u_d: TX.portd, u_v: TX.verre, u_r: TX.reflet, u_len: LEN, u_rel: [(mx * .062 + Math.sin(o.t * .55) * .010) * et, (my * .030 + Math.sin(o.t * .8) * .004) * et], u_foc: [F + vx, .5 + vy], u_dec: [dqx, dqy], u_ech: ec, u_bul: .9 * et, u_e: et, u_gl: mx * .32 - .10 + Math.sin(o.t * .33) * .05, u_som: o.som || [1e5, 2e5], u_a: o.a == null ? 1 : o.a });
    return [cx, cy, s];
  }
  var BLANC = [1, 1, 1], NEIGE = [.937, .953, .957];

  /* ================= accueil ================= */
  var scene = $('.scene'); if (scene) (function () {
    TX.saut = texture('saut' + S + '.webp'); TX.sautd = texture('saut-d.jpg'); var kp = null, kt = 0, p = -1, B = {};
    var h1 = $('.hero h1'), mot = $('.h-g', h1), petitT = $('.h-p', h1), sous = $('.sous', scene), hero = $('.hero', scene), moi = $('.me-t', scene), enf = $$('.me-t>*', scene), va = $('.va', scene), lettres = [];
    h1.setAttribute('aria-label', h1.textContent.replace(/\s+/g, ' ').trim()); mot.innerHTML = mot.textContent.split('').map(function (l) { return '<i aria-hidden="true">' + l + '</i>'; }).join(''); lettres = $$('i', mot);
    apres.push(function () {
      var g = W < 760, PW = g ? Math.min(W * 2.02, H * 1.06) : Math.min(W * .885, H * 1.47), PH = PW / 1.5; B.g = g; B.PW = PW; B.PH = PH;
      B.x = g ? W * .97 - PW * .84 : W * .945 - PW * .84; var bm = mot.getBoundingClientRect(), hc = h1.getBoundingClientRect(), base = h1.offsetTop + (bm.bottom - hc.top);
      B.y = g ? base - bm.height * .30 - PH * .285 : H * 1.045 - PH; B.bas = B.y + PH; B.banc = g ? B.bas - PH * .13 : H * .965;
      B.org = [B.x + PW * .60, B.y + PH * .86]; B.tete = [B.x + PW * .70, B.y + PH * .45]; G.u_piv = [B.tete[0], B.tete[1], 0];
      if (g) { var hm = moi.offsetTop; B.s = Math.max((hm * .97 - 18) / 850, (W + 16) / KW); B.kx = W / 2 - 690 * B.s; B.ky = Math.max(14, hm * .97 - 850 * B.s); B.som = [hm - H * .06, hm + H * .10]; }
      else { B.s = H * 1.03 / KH; B.kx = Math.min(W - KW * B.s * .985, W * .74 - 690 * B.s); if (B.kx + KW * B.s < W) B.kx = W - KW * B.s * .985; B.ky = H * 1.0 - KH * B.s + H * .035; B.som = [1e5, 2e5]; }
    });
    var bas = []; [-.02, .13, .27, .40, .52, .64, .76, .90, 1.02].forEach(function (x, i) { bas.push([x, i % 2 ? .03 : -.005, .30 + (i * 7 % 5) * .035, 60 + (i * 53 % 200), i % 4]); });
    var ouv = []; for (var i = 0, no = petit ? 9 : 14; i < no; i++) ouv.push([i / no * 6.283 + (i % 3) * .3, .35 + (i * 7 % 10) / 14, i % 4]);
    joue(scene, [TX.bruit, TX.poudre, TX.saut, TX.sautd], function (t, dt) {
      var r = scene.getBoundingClientRect(), c = lim(-r.top / Math.max(1, r.height - H), 0, 1); if (p < 0) p = c; var av = p; p += (c - p) * (Math.abs(c - p) > .6 ? 1 : 1 - Math.exp(-dt * 9));
      /* v = défilement en écrans : poudre pleine à 0,23, Kirill parle dès 0,45, tout est lu à 0,80 */
      var ec = Math.max(1, r.height - H) / H, v = p * ec, dp = Math.abs(p - av) * ec / Math.max(dt, .008);
      if (!kp && (t > 1 || c > .01)) { kp = chargePortrait(); kt = t; } var la = !!kp && (kp.every(function (i) { return i.ok; }) || t - kt > 4);
      var tau = fige(t, .034) + v * 2.6, vit = 1.302 * Math.exp(-t * 2.1) + .034 + dp * 2.6, traine = Math.min(.05, vit * .030), dtr = Math.max(.0006, traine);
      var x1 = lim((v - .015) / .21, 0, 1), sort = x1 * x1 * (1.6 - .6 * x1), m = lim((v - .09) / .135, 0, 1), f = la ? lim((v - .228) / .17, 0, 1) : 0, e = pas(.35, .76, v), nuit = v > .227, b = lim(t / 1.5, 0, 1);
      G.u_cam = [mx * .10 + Math.sin(t * .42) * .022 - .34 * Math.exp(-t * 1.75), my * .045 + Math.sin(t * .31) * .008 - .05 * Math.exp(-t * 1.6)];
      var ray = B.g ? .82 : 1, com = { u_t: tau, u_dt: dtr, u_b: b, u_db: .016, u_org: B.org, u_L: B.PW * .52, u_bo: B.tete, u_ray: ray };
      if (!nuit) {
        /* le rider sort du nuage, se fige, puis repart */
        var q = 1 - Math.exp(-t * 3.1), k = .66 + .34 * q + .012 * Math.sin(t * .5) + sort * .95, dx = -(1 - q) * W * .42 + t * .0 + Math.sin(t * .37) * 5 + sort * W * 1.25, dy = (1 - q) * H * .10 + Math.sin(t * .53) * 3 - sort * H * .16;
        var bx = B.x + .02 * B.PW, by = B.y + .26 * B.PH, bw = .84 * B.PW, bh = .74 * B.PH, ax = B.tete[0], ay = B.y + B.PH * mix(.95, .6, x1), box = [ax + (bx - ax) * k + dx, ay + (by - ay) * k + dy, bw * k, bh * k];
        com.u_org = [ax + (B.org[0] - ax) * k + dx, ay + (B.org[1] - ay) * k + dy];
        grains(Object.assign({ u_passe: -1, u_om: .85 }, com));
        carre(pRider, { u_box: box, u_i: TX.saut, u_d: TX.sautd, u_rel: [mx * .030, my * .016], u_tr: [(1 - q) * .10 + (x1 > 0 ? .16 * x1 * (1 - .2 * x1) : 0), -.02 * x1], u_a: TX.saut.ok ? pas(0, .16, t) : 0 });
        var L = []; bas.forEach(function (n, i) { var z = n[3], w = Math.sin(tau * 2.4 + i * 2.1) * .012, o = proj(B.g ? n[0] * W * 1.05 : n[0] * W + w * W, B.bas + n[1] * B.PH + w * 60, z), l = n[2] * B.PW * (B.g ? .74 : 1) * o[2]; L.push([o[0] + sort * W * .5, o[1] - l * .06, l, i * 1.7 + w * 5, .92 * pas(.1, .9, t) * (1 - .0 * p), n[4], .28]); });
        [[.30, .66, .55, 40, .55], [.14, .80, .60, 140, .75], [.46, .80, .40, 160, .5]].forEach(function (n, i) { var w = Math.sin(tau * 1.7 + i) * .02, o = proj(B.x + n[0] * B.PW + w * 200, B.y + n[1] * B.PH - w * 90, n[3]); L.push([o[0] + sort * W * .3, o[1], n[2] * B.PW * .8 * o[2], i * 2 + w * 3 + tau * .1, n[4] * pas(.2, 1.4, t), i, .2]); });
        if (b < 1) ouv.forEach(function (n) { var u = 1 - Math.pow(1 - lim(t / (1.1 + n[1] * .7), 0, 1), 2.2), R0 = Math.max(W, H) * (.10 + u * .95), l = Math.max(W, H) * (.42 + u * 1.0) * n[1] * 1.3; L.push([B.tete[0] + Math.cos(n[0]) * R0, B.tete[1] + Math.sin(n[0]) * R0 * .8, l, n[0] + u * 1.2, (1 - u) * .95, n[2], .35]); });
        if (x1 > 0) for (var i = 0; i < (petit ? 10 : 14); i++) { var ph = lim((v - .03 - i * .007) / .14, 0, 1), y = ((i * 37) % 100) / 100; if (ph > 0) L.push([mix(-.35, .30 + ((i * 53) % 90) / 90, 1 - Math.pow(1 - ph, 1.6)) * W, H * mix(.98, y * .95, ph), Math.max(W, H) * mix(.35, .75, ph), i + ph * 1.4, Math.min(1, ph * 3) * .95, i % 4, .15]); }
        bouffees(L);
        var yb = t < 2.6 || m > 0 ? 0 : B.banc - H * .16; carre(pRideau, { u_box: [0, yb, W, H - yb], u_n: TX.bruit, u_t: tau, u_c: B.tete, u_o: t < 2.4 ? -.74 + 4.2 * Math.pow(lim(t / 1.55, 0, 1), 1.05) : 4, u_m: m, u_f: 0, u_bk: B.banc, u_ba: 1, u_sol: BLANC });
        grains(Object.assign({ u_passe: 1, u_om: .85 }, com));
        /* le titre, pris entre le rider et le fond */
        var ry = G.u_cam[0], par = -170 * Math.sin(ry); h1.style.transform = 'perspective(1100px) translate3d(' + (par - mx * 6).toFixed(1) + 'px,' + (-my * 7).toFixed(1) + 'px,0) rotateY(' + (ry * 38).toFixed(2) + 'deg)';
        lettres.forEach(function (l, i) { var a = lim((t - .30 - i * .055) / .85, 0, 1), s = 1 - Math.pow(1 - a, 3.6), o = lim((v - .03 - i * .009) / .12, 0, 1), v2 = o * o; l.style.transform = 'translate3d(' + (v2 * W * (.35 + .1 * (i % 3))).toFixed(1) + 'px,' + ((1 - s) * 92 - v2 * (26 + 34 * (i * 5 % 4))).toFixed(1) + '%,0) rotate(' + ((1 - s) * (i % 2 ? 14 : -10) + v2 * (i % 2 ? 46 : -30)).toFixed(1) + 'deg)'; l.style.opacity = (pas(0, .35, a) * (1 - pas(.45, 1, o))).toFixed(3); });
        var a0 = pas(.35, .95, t); petitT.style.opacity = (a0 * (1 - pas(.03, .11, v))).toFixed(3); petitT.style.transform = 'translate3d(' + ((1 - a0) * -40 + pas(.02, .14, v) * W * .25).toFixed(1) + 'px,0,0)';
        var fs = pas(.05, .13, v); sous.style.opacity = (1 - fs).toFixed(3); sous.style.transform = 'translate3d(' + (fs * W * .12).toFixed(1) + 'px,0,0)'; sous.style.pointerEvents = fs > .5 ? 'none' : '';
        hero.style.visibility = ''; moi.style.visibility = 'hidden'; va.style.opacity = (pas(2.2, 3, t) * (1 - pas(.01, .05, v))).toFixed(3);
      } else {
        /* la poudre retombe : la montagne, le verre du masque, Kirill */
        hero.style.visibility = 'hidden'; G.u_cam = [mx * .06, my * .03]; var tete = [mix(W / 2, B.kx + 690 * B.s, e), mix(H / 2, B.ky + 420 * B.s, e)];
        com.u_b = 0; com.u_org = [-W, H * 2]; com.u_bo = [W / 2, H / 2];
        carre(pNuit, { u_box: [0, 0, W, H], u_c: tete, u_a: 1, u_n: TX.bruit });
        if (e > .02) grains(Object.assign({ u_passe: -1, u_om: .1 }, com));
        var so = (1 - pas(.36, .50, v)) * H * .6; if (la && TX.port.ok && TX.verre.ok && TX.reflet.ok) portrait({ x: B.kx, y: B.ky, s: B.s, e: e, t: t, som: [B.som[0] + so, B.som[1] + so], gl: (1 - f) * .02 });
        var yb = f < 1 ? 0 : H * .78; carre(pRideau, { u_box: [0, yb, W, H - yb], u_n: TX.bruit, u_t: tau, u_c: tete, u_o: 4, u_m: f < 1 ? 1 : 0, u_f: Math.max(.001, f), u_bk: H * mix(1.12, B.g ? .982 : .958, pas(.5, .8, v)), u_ba: pas(.46, .6, v), u_sol: NEIGE });
        if (f > .05) grains(Object.assign({ u_passe: 1, u_om: mix(.6, .1, e) }, com));
        moi.style.visibility = v > .36 ? 'visible' : 'hidden'; moi.parentNode.style.setProperty('--v', (pas(.38, .47, v) * (1 - pas(.8, 1, e))).toFixed(3)); enf.forEach(function (n, i) { var a = pas(.38 + i * .06, .52 + i * .07, v); n.style.opacity = a.toFixed(3); n.style.transform = 'translate3d(' + (B.g ? 0 : (1 - a) * -46).toFixed(1) + 'px,' + (B.g ? (1 - a) * 34 : 0).toFixed(1) + 'px,0)'; });
        va.style.opacity = 0;
      }
    });
  })();

  /* ================= « Обо мне » : la neige tombe du masque ================= */
  var bio = $('.bio'); if (bio) (function () {
    var im = $('.bio-img', bio), B = {}, kp = chargePortrait(); $('.bio-img', bio).classList.add('gl');
    apres.push(function () { var a = im.getBoundingClientRect(), b = cv.getBoundingClientRect(); B.x = a.left - b.left; B.y = a.top - b.top; B.w = a.width; B.h = a.height; B.s = Math.max((B.h - (W < 760 ? 4 : 96)) / KH * (W < 760 ? 1.12 : 1), (B.w + 6) / KW); B.kx = B.x + B.w / 2 - 690 * B.s; B.ky = B.y + (W < 760 ? 6 : 92); if (B.ky + KH * B.s < B.y + B.h) B.ky = B.y + B.h - KH * B.s; G.u_piv = [B.x + B.w / 2, B.y + B.h / 2, 0]; });
    joue(bio, kp.concat([TX.bruit, TX.poudre]), function (t) {
      var tau = fige(t, .034), e = 1 - Math.pow(1 - lim((t - .1) / 2.3, 0, 1), 3), g = W < 760; G.u_cam = [mx * .06, my * .03];
      var com = { u_t: tau, u_dt: Math.max(.0006, Math.min(.05, (1.3 * Math.exp(-t * 2.1) + .034) * .03)), u_b: lim(t / 1.6, 0, 1), u_db: .014, u_org: [-W, H * 3], u_L: 10, u_bo: [B.x + B.w / 2, B.y + B.h * .4], u_ray: g ? .8 : 1, u_om: .1 };
      grains(Object.assign({ u_passe: -1 }, com));
      var ga = B.s, s = ga * mix(1.42, 1, e), fx = B.kx + 690 * ga, fy = B.ky + 300 * ga; portrait({ x: fx - 690 * s, y: fy - 300 * s, s: s, e: 1, t: t, a: TX.port.ok ? 1 : 0, gl: -.10 * (1 - e), som: g ? [B.y + B.h * .86, B.y + B.h * 1.02] : [1e5, 2e5] });
      var yb = t < 2 ? 0 : H * .82; if (t < 2 || !g) carre(pRideau, { u_box: [0, yb, W, H - yb], u_n: TX.bruit, u_t: tau, u_c: com.u_bo, u_o: 4, u_m: t < 2 ? 1 : 0, u_f: .10 + .90 * lim(t / 1.35, 0, 1), u_bk: H * .975, u_ba: g ? 0 : 1, u_sol: NEIGE });
      grains(Object.assign({ u_passe: 1 }, com));
    });
  })();

  /* ================= « Цены » : le prix sort de la poudre ================= */
  var prix = $('.price'); if (prix) (function () {
    var n = $('h1 b', prix), B = {}; n.innerHTML = '<i>' + n.innerHTML + '</i>'; var it = $('i', n);
    apres.push(function () { var a = n.getBoundingClientRect(), b = cv.getBoundingClientRect(); B.x = a.left - b.left; B.w = it.offsetWidth || a.width; B.b = a.bottom - b.top; B.h = a.height; G.u_piv = [B.x + B.w / 2, B.b, 0]; var l = $('.lead', prix).getBoundingClientRect(), z = $('.btns', prix).getBoundingClientRect(), y0 = l.top - b.top, y1 = z.bottom - b.top; B.cal = [l.left - b.left + l.width / 2, (y0 + y1) / 2, l.width / 2 + 8, (y1 - y0) / 2]; });
    var P = []; for (var i = 0; i < 13; i++) P.push([i / 12, .5 + (i * 7 % 5) / 9, i % 4]);
    joue(prix, [TX.bruit, TX.poudre], function (t) {
      var tau = fige(t, .034), q = lim((t - .25) / 1.25, 0, 1), s = 1 - Math.pow(1 - q, 3.2), g = W < 760; G.u_cam = [mx * .07 + Math.sin(t * .4) * .015, my * .03];
      it.style.transform = 'translate3d(' + (-mx * 7).toFixed(1) + 'px,' + ((1 - s) * 96).toFixed(1) + '%,0) rotate(' + ((1 - s) * -3).toFixed(2) + 'deg)';
      var com = { u_t: tau, u_dt: Math.max(.0006, Math.min(.05, (1.3 * Math.exp(-t * 2.1) + .034) * .03)), u_b: lim((t - .2) / 1.7, 0, 1), u_db: .014, u_org: [B.x + B.w * .62, B.b], u_L: B.w * .5, u_bo: [B.x + B.w * .5, B.b - B.h * .2], u_ray: g ? .8 : 1, u_om: .2, u_cal: B.cal };
      grains(Object.assign({ u_passe: -1 }, com));
      var L = []; P.forEach(function (p, i) { var l = B.h * (g ? 1.05 : .95) * p[1], w = Math.sin(tau * 3 + i * 2) * 6, u = pas(0, 1.5, t), j = Math.pow(1 - lim(t / 1.5, 0, 1), 2), x = B.x + B.w * mix(-.05, 1.04, p[0]) + w; L.push([x, B.b + l * .10 - j * B.h * .25, l * (1 + j * .9), i * 1.9 + w * .02, .96 * pas(0, .2, t), p[2], .35]); var o = 1 - Math.pow(1 - lim((t - .15) / 1.5, 0, 1), 2.4); if (o < 1 && t > .15) L.push([x + (p[0] - .5) * o * B.w * .7, B.b - o * B.h * (1.1 + p[1]), l * (1.1 + o * 1.8), i + o, (1 - o) * .9, (p[2] + 1) % 4, .4]); });
      bouffees(L); grains(Object.assign({ u_passe: 1 }, com));
    });
  })();
})();
