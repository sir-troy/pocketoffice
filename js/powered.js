/* "Powered by useful-indeed.com" in the status bar of every editor (document, spreadsheet, presentation).
   It is part of the screen only: never printed, never in a downloaded file, not shown while presenting. */
'use strict';
{
  const app = document.getElementById('app');
  const add = () => app.querySelectorAll('.stat').forEach(bar => {
    if (bar.querySelector('.ui-pow')) return;
    const a = document.createElement('a'); a.className = 'ui-pow'; a.href = 'https://useful-indeed.com/'; a.target = '_blank'; a.rel = 'noopener'; a.title = 'More small, free tools (opens in a new tab)'; a.setAttribute('aria-label', 'Powered by useful-indeed.com, opens in a new tab');
    const t = document.createElement('span'); t.className = 'ui-pow-t'; t.textContent = 'Powered by';
    const i = document.createElement('img'); i.src = 'useful-indeed/logo.svg'; i.alt = ''; i.width = i.height = 20;
    const n = document.createElement('span'); n.className = 'ui-pow-n'; n.textContent = 'useful-indeed.com';
    a.append(t, i, n); bar.insertBefore(a, bar.querySelector(':scope > .zoom'));
  });
  new MutationObserver(add).observe(app, { childList: true, subtree: true }); add();
}
/* While presenting: a small mark at half strength in the lower right of the slide.
   Its text turns light or dark to suit what is behind it. If words, a table or a chart use that corner, it moves to the lower left, or leaves that slide alone. */
{
  const mk = (cls, big) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = (big ? '<b class="pe-t">End of presentation</b>' : '') + '<span class="pm-r"><span>Powered by</span><img src="useful-indeed/logo.svg" alt=""><strong>useful-indeed.com</strong></span>' + (big ? '<small>Click or press any arrow key to close</small>' : ''); return d };
  const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  /* boxes that hold something to read or see; plain shapes and full-slide pictures are only background */
  const busy = (slide, S) => { const o = []; slide.querySelectorAll('.tx').forEach(t => { if (!t.textContent.trim()) return; const r = document.createRange(); r.selectNodeContents(t); o.push(...r.getClientRects()) }); slide.querySelectorAll('table,text').forEach(t => o.push(t.getBoundingClientRect())); slide.querySelectorAll('img:not(.bgi)').forEach(t => { const r = t.getBoundingClientRect(); if (r.width * r.height < S.width * S.height * .6) o.push(r) }); return o };
  const behind = (slide, x, y) => { let c = getComputedStyle(slide).backgroundColor, pic = !!slide.querySelector('.bgi');
    slide.querySelectorAll('svg *,img:not(.bgi)').forEach(n => { if (n.tagName === 'IMG') { const r = n.getBoundingClientRect(); if (x > r.left && x < r.right && y > r.top && y < r.bottom) pic = true; return }
      if (!n.isPointInFill || !n.getScreenCTM) return; const f = getComputedStyle(n).fill; if (!f || f === 'none') return; const m = n.getScreenCTM(); if (!m) return; try { if (n.isPointInFill(new DOMPoint(x, y).matrixTransform(m.inverse()))) { c = f; pic = false } } catch { } }); return pic ? 'pic' : c };
  T.powMark = (box, slide) => {
    const m = mk('pmark'); box.append(m); const S = box.getBoundingClientRect(), k = S.height / 720; m.style.fontSize = Math.max(8.5, 15 * k) + 'px'; const used = busy(slide, S), pad = 6 * k;
    for (const side of ['right', 'left', '']) { if (!side) { m.remove(); return } m.style.left = m.style.right = 'auto'; m.style[side] = 22 * k + 'px'; m.style.bottom = 16 * k + 'px'; const r = m.getBoundingClientRect(), q = { left: r.left - pad, right: r.right + pad, top: r.top - pad, bottom: r.bottom + pad }; if (used.some(u => u.width && hit(u, q))) continue; const c = behind(slide, r.left + r.width * .6, r.top + r.height / 2); m.classList.add(c === 'pic' ? 'on-pic' : T.dark(c) ? 'on-dark' : 'on-light'); return }
  };
  T.powEnd = () => mk('pend', true);
  /* on unless the person turned it off; the choice is remembered on this device, in the browser and in the desktop apps */
  T.powOn = () => pref('powMark') !== false;
  T.powSet = on => { pref('powMark', on); T.powSync() };
  T.powSync = () => document.querySelectorAll('.present').forEach(w => { const on = T.powOn(), b = w.querySelector('.pow-b'), t = (on ? 'Hide' : 'Show') + ' the "Powered by" mark'; w.classList.toggle('nopow', !on); if (b) { b.setAttribute('aria-pressed', on); b.title = t; b.setAttribute('aria-label', t) } });
}
