import sys, json
from playwright.sync_api import sync_playwright

URL = sys.argv[1]
def run(p, w, h, tag):
    b = p.chromium.launch(channel="chrome")
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
    pg.goto(URL, wait_until="networkidle")
    out = pg.evaluate("""() => {
      const r = s => { const e = document.querySelector(s); if(!e) return null;
        const b = e.getBoundingClientRect(); return {t:Math.round(b.top+scrollY), b:Math.round(b.bottom+scrollY),
          l:Math.round(b.left), r:Math.round(b.right), w:Math.round(b.width), h:Math.round(b.height)}; };
      const hdr = r('header.site-header, header');
      const hero = document.querySelector('section.hero, .hero, section:first-of-type');
      const eyebrow = document.querySelector('.eyebrow, .subtitle, .overline');
      const h1 = document.querySelector('h1');
      const sticky = document.querySelector('.sticky-book, .sticky-cta, .fixed-cta');
      return {
        header: hdr,
        eyebrow: eyebrow ? {...r('.eyebrow, .subtitle, .overline'), text: (eyebrow||'').textContent?.trim().slice(0,40)} : null,
        h1: h1 ? {...r('h1'), text: h1.textContent?.trim().slice(0,40)} : null,
        heroPadTop: hero ? getComputedStyle(hero).paddingTop : null,
        sticky: sticky ? r('.sticky-book, .sticky-cta, .fixed-cta') : null,
        docW: document.documentElement.scrollWidth, cliW: document.documentElement.clientWidth,
        over: [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right > innerWidth+1)
              .slice(0,8).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,34)+' r='+Math.round(e.getBoundingClientRect().right))
      };
    }""")
    print(f"=== {tag} ({w}px) ===")
    for k, v in out.items(): print(f"  {k}: {json.dumps(v, ensure_ascii=False)}")
    b.close()

with sync_playwright() as p:
    run(p, 1440, 900, "DESKTOP")
    run(p, 390, 844, "MOBILE")
