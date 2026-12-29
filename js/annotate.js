/* Pointer and drawing tools for presenting. deck.js asks for one with T.annotate(wrap, bar).
   Drawings are kept per slide until the presentation ends. They never change the slides or the downloaded file. */
'use strict';
{
  const NS = 'http://www.w3.org/2000/svg', svg = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e };
  Object.assign(ICONS, {
    'an-cursor': '<path d="M5 3l14 8-6.2 1.6L10 19z"/>', 'an-laser': '<circle cx="12" cy="12" r="3.2" fill="currentColor"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', 'an-spot': '<circle cx="12" cy="12" r="5"/><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/>',
    'an-pen': '<path d="M4 20l1-4L16.5 4.500a2.100 2.100 0 0 1 3 3L8 19z"/><path d="M14.500 6.500l3 3"/>', 'an-mark': '<path d="M9 14l-3 3v3h5l2-2"/><path d="M9 14l8.500-9.500 3 3L13 18z"/>', 'an-arrow': '<path d="M5 19L19 5M10 5h9v9"/>', 'an-box': '<rect x="4" y="6" width="16" height="12" rx="1.500"/>', 'an-ring': '<ellipse cx="12" cy="12" rx="9" ry="6.500"/>',
    'an-erase': '<path d="M8.500 19.500l-4.300-4.300a1.500 1.500 0 0 1 0-2.100l8.600-8.600a1.500 1.500 0 0 1 2.100 0l4.600 4.600a1.500 1.500 0 0 1 0 2.100l-8.300 8.300z"/><path d="M8 9.500l6.500 6.500M8.500 19.500H20"/>', 'an-undo': '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', 'an-clear': '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'
  });
  const TOOLS = [['none', 'Normal cursor', 'V', 'an-cursor'], ['laser', 'Laser pointer', 'L', 'an-laser'], ['spot', 'Spotlight', 'O', 'an-spot'], ['pen', 'Pen', 'D', 'an-pen'], ['mark', 'Highlighter', 'H', 'an-mark'], ['arrow', 'Arrow', 'A', 'an-arrow'], ['box', 'Box', 'R', 'an-box'], ['ring', 'Circle', 'C', 'an-ring'], ['erase', 'Eraser', 'E', 'an-erase']];
  const DRAW = ['pen', 'mark', 'arrow', 'box', 'ring', 'erase'], COLORS = [['Red', '#ff2d55'], ['Orange', '#ff8a00'], ['Yellow', '#ffd60a'], ['Green', '#1fc36a'], ['Blue', '#2f7bff'], ['White', '#ffffff'], ['Black', '#14161c']];
  const SIZE = { laser: [8, 60, 18], spot: [80, 420, 190], pen: [2, 24, 5], mark: [12, 60, 28], arrow: [3, 20, 7], box: [2, 20, 6], ring: [2, 20, 6], erase: [12, 90, 34] };
  const DEF = { laser: '#ff2d55', pen: '#ff2d55', mark: '#ffd60a', arrow: '#ff2d55', box: '#2f7bff', ring: '#2f7bff' };

  T.annotate = (wrap, bar) => {
    const P = Object.assign({ size: {}, color: {}, style: 'dot', trail: true, fade: false }, pref('present-tools')), save = () => pref('present-tools', P);
    P.size = P.size || {}; P.color = P.color || {};
    const size = t => clamp(P.size[t] || SIZE[t][2], SIZE[t][0], SIZE[t][1]), color = t => /^#[0-9a-f]{6}$/i.test(P.color[t] || '') ? P.color[t] : DEF[t] || '#ff2d55';
    let tool = 'none', last = 'laser', board = null, slide = null, now = null, dead = false, pt = null, raf = 0; const ink = new Map, tail = [];
    const cur = h('div.an-cur', { hidden: true }), spot = h('div.an-spot', { hidden: true }), cv = h('canvas.an-tail'), cx = cv.getContext('2d'); wrap.append(cv, spot, cur);
    const list = () => { if (!ink.has(slide)) ink.set(slide, []); return ink.get(slide) }, k = () => board ? board.getBoundingClientRect().height / 720 || 1 : 1;

    /* ----- what is drawn ----- */
    const smooth = p => { if (p.length < 3) return `M${p[0]}L${p.at(-1)[0] + .01} ${p.at(-1)[1]}`; let d = `M${p[0]}`; for (let i = 1; i < p.length - 1; i++) d += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`; return d + `L${p.at(-1)}` };
    const shape = s => { const [a, b] = [s.p[0], s.p.at(-1)];
      if (s.t === 'arrow') { const g = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.min(s.w * 4 + 10, Math.hypot(b[0] - a[0], b[1] - a[1]) * .6), q = x => `${b[0] - L * Math.cos(g + x)} ${b[1] - L * Math.sin(g + x)}`; return `M${a}L${b}M${q(.5)}L${b}L${q(-.5)}` }
      if (s.t === 'box') return `M${a}H${b[0]}V${b[1]}H${a[0]}Z`;
      if (s.t === 'ring') { const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, rx = Math.abs(b[0] - a[0]) / 2 + .01, ry = Math.abs(b[1] - a[1]) / 2 + .01; return `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z` }
      return smooth(s.p) };
    const paint = s => { if (!s.el) s.el = svg('path', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', stroke: s.c, 'stroke-width': s.w, opacity: s.t === 'mark' ? .42 : 1 }); s.el.setAttribute('d', shape(s)); return s.el };
    const refresh = () => { board?.replaceChildren(...list().map(paint)); buttons() };
    const drop = (s, l = list()) => { const i = l.indexOf(s); if (i >= 0) l.splice(i, 1); s.el?.remove(); buttons() };
    const fadeLater = s => { if (!P.fade) return; const l = list(); setTimeout(() => { if (dead) return; s.el?.classList.add('an-gone'); setTimeout(() => drop(s, l), 700) }, 3000) };

    /* ----- drawing with mouse, pen or finger ----- */
    const at = e => { const r = board.getBoundingClientRect(); return [+((e.clientX - r.left) / r.height * 720).toFixed(1), +((e.clientY - r.top) / r.height * 720).toFixed(1)] };
    const rub = ([x, y]) => { const R = size('erase') / 2 / k(); for (const s of [...list()]) { const L = s.el.getTotalLength(), n = Math.min(400, Math.ceil(L / 6) + 1); for (let i = 0; i <= n; i++) { const q = s.el.getPointAtLength(L * i / n); if (Math.hypot(q.x - x, q.y - y) < R + s.w / 2) { drop(s); break } } } };
    const down = e => { if (e.button) return; e.preventDefault(); e.stopPropagation(); try { board.setPointerCapture(e.pointerId) } catch { } wrap.classList.add('an-busy'); move(e); if (tool === 'erase') { now = 'rub'; return rub(at(e)) } now = { t: tool, c: color(tool), w: size(tool), p: [at(e)] }; list().push(now); board.append(paint(now)) };
    const drag = e => { if (!now) return; e.preventDefault(); const es = e.getCoalescedEvents?.() || []; for (const q of es.length ? es : [e]) { const a = at(q); if (now === 'rub') { rub(a); continue } if (now.t === 'pen' || now.t === 'mark') { const z = now.p.at(-1); if (Math.hypot(a[0] - z[0], a[1] - z[1]) > 1.5) now.p.push(a) } else { if (q.shiftKey && now.t !== 'arrow') { const m = Math.max(Math.abs(a[0] - now.p[0][0]), Math.abs(a[1] - now.p[0][1])); a[0] = now.p[0][0] + m * Math.sign(a[0] - now.p[0][0]); a[1] = now.p[0][1] + m * Math.sign(a[1] - now.p[0][1]) } now.p[1] = a } } if (now !== 'rub') paint(now) };
    const up = () => { if (!now) return; wrap.classList.remove('an-busy'); const s = now; now = null; if (s === 'rub') return; const z = s.p.at(-1); if (!/pen|mark/.test(s.t) && Math.hypot(z[0] - s.p[0][0], z[1] - s.p[0][1]) < 6) drop(s); else fadeLater(s); buttons() };
    const stop = e => { if (DRAW.includes(tool)) e.stopPropagation() };

    /* ----- the pointer itself ----- */
    const look = () => { const l = tool === 'laser', d = DRAW.includes(tool), w = l ? size('laser') : d ? Math.max(6, tool === 'erase' ? size('erase') : size(tool) * k()) : 0; wrap.classList.toggle('an-on', tool !== 'none'); wrap.classList.toggle('an-draw', d); board?.classList.toggle('an-live', d); cur.className = 'an-cur an-' + (l ? P.style : tool === 'erase' ? 'rub' : 'nib'); cur.style.cssText = `--s:${w}px;--c:${tool === 'erase' ? '#ffffff' : color(tool)};left:${pt ? pt[0] : -200}px;top:${pt ? pt[1] : -200}px`; cur.hidden = !l && !d; spot.hidden = tool !== 'spot'; spot.style.setProperty('--r', size('spot') + 'px') };
    const move = e => { pt = [e.clientX, e.clientY]; const off = !!e.target.closest?.('.pbar'); wrap.classList.toggle('an-off', off); cur.style.left = pt[0] + 'px'; cur.style.top = pt[1] + 'px'; spot.style.setProperty('--x', pt[0] + 'px'); spot.style.setProperty('--y', pt[1] + 'px'); if (tool === 'laser' && P.trail && !off) { tail.push([pt[0], pt[1], performance.now()]); if (!raf) raf = requestAnimationFrame(comet) } };
    const comet = t => { while (tail.length && t - tail[0][2] > 320) tail.shift(); const W = wrap.clientWidth, H = wrap.clientHeight; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } cx.clearRect(0, 0, W, H); if (!tail.length || dead || tool !== 'laser') { tail.length = 0; raf = 0; return } cx.lineCap = 'round'; cx.strokeStyle = color('laser'); for (let i = 1; i < tail.length; i++) { const f = Math.max(0, 1 - (t - tail[i][2]) / 320); cx.globalAlpha = f * .5; cx.lineWidth = Math.max(1, size('laser') * .7 * f); cx.beginPath(); cx.moveTo(tail[i - 1][0], tail[i - 1][1]); cx.lineTo(tail[i][0], tail[i][1]); cx.stroke() } cx.globalAlpha = 1; raf = requestAnimationFrame(comet) };

    /* ----- the panel ----- */
    const tb = TOOLS.map(([id, name, key, ic]) => h('button.an-t', { type: 'button', title: `${name} (${key})`, 'aria-label': name, onclick: () => set(id) }, icon(ic, 20))), title = h('b.an-name'), hint = h('span.an-hint');
    const sw = COLORS.map(([n, c]) => { const b = h('button.an-c', { type: 'button', title: n, 'aria-label': n, onclick: () => tint(c) }); b.style.setProperty('--c', c); return b }), any = h('input.an-any', { type: 'color', title: 'Any colour', 'aria-label': 'Any colour', oninput: e => tint(e.target.value) }), colors = h('div.an-row', { role: 'group', 'aria-label': 'Colour' }, sw, any);
    const rng = h('input', { type: 'range', 'aria-label': 'Size', oninput: e => { P.size[tool] = +e.target.value; save(); look(); panel() } }), num = h('span.an-num'), sizes = h('label.an-row.an-size', null, h('span', null, 'Size'), rng, num);
    const styles = h('div.an-row.an-seg', { role: 'group', 'aria-label': 'Pointer shape' }, [['dot', 'Glow'], ['flat', 'Dot'], ['halo', 'Ring'], ['cross', 'Cross']].map(([v, n]) => h('button', { type: 'button', 'data-v': v, onclick: () => { P.style = v; save(); look(); panel() } }, n)));
    const chk = (key, text) => { const i = h('input', { type: 'checkbox', checked: !!P[key], onchange: e => { P[key] = e.target.checked; save() } }); return h('label.an-row.an-chk', null, i, text) }, trail = chk('trail', 'Leave a short trail'), fade = chk('fade', 'Drawings fade after 3 seconds');
    const undoB = h('button.an-b', { type: 'button', title: 'Undo (Ctrl+Z)', onclick: () => undo() }, icon('an-undo', 17), 'Undo'), clearB = h('button.an-b', { type: 'button', title: 'Clear this slide (X)', onclick: () => clear() }, icon('an-clear', 17), 'Clear slide'), acts = h('div.an-row', null, undoB, clearB);
    const box = h('div.an-panel', { hidden: true, role: 'group', 'aria-label': 'Pointer and drawing tools' }, h('div.an-tools', null, tb), h('div.an-head', null, title, hint), colors, sizes, styles, trail, fade, acts);
    const openB = h('button.an-open', { type: 'button', title: 'Pointer and drawing tools', 'aria-label': 'Pointer and drawing tools', 'aria-expanded': false, onclick: () => open(box.hidden) }, icon('an-pen'));
    const open = v => { box.hidden = !v; openB.setAttribute('aria-expanded', v); wrap.classList.toggle('an-opened', v); panel() };
    const buttons = () => { const n = slide && ink.get(slide)?.length; undoB.disabled = clearB.disabled = !n };
    const panel = () => { TOOLS.forEach(([id], i) => tb[i].setAttribute('aria-pressed', id === tool)); const [, name, key] = TOOLS.find(t => t[0] === tool), d = DRAW.includes(tool); title.textContent = name; hint.textContent = tool === 'none' ? 'Pick a tool above' : d ? (matchMedia('(pointer:coarse)').matches ? 'Change slides with the arrows below' : 'Use the arrow keys to change slides') : `Press ${key} to switch off`; colors.hidden = !DEF[tool]; sizes.hidden = !SIZE[tool]; styles.hidden = trail.hidden = tool !== 'laser'; fade.hidden = !d || tool === 'erase'; acts.hidden = !d;
      if (SIZE[tool]) { [rng.min, rng.max] = SIZE[tool]; rng.value = size(tool); num.textContent = size(tool) } if (DEF[tool]) { const c = color(tool); sw.forEach((b, i) => b.setAttribute('aria-pressed', COLORS[i][1] === c)); any.value = c } $$('button', styles).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === P.style)); openB.replaceChildren(icon(tool === 'none' ? 'an-pen' : TOOLS.find(t => t[0] === tool)[3])); openB.classList.toggle('on', tool !== 'none'); buttons() };
    const tint = c => { P.color[tool] = c; save(); look(); panel() }, set = t => { up(); tool = t === tool && t !== 'none' ? 'none' : t; if (tool !== 'none') last = tool; look(); panel() }, undo = () => { const s = list().at(-1); if (s) drop(s) }, clear = () => { list().splice(0).forEach(s => s.el?.remove()); buttons() };
    bar.append(box); bar.insertBefore(openB, bar.lastElementChild === box ? box.previousElementSibling : null);
    for (const n of ['click', 'touchstart', 'touchend']) bar.addEventListener(n, e => e.stopPropagation()); wrap.addEventListener('pointermove', move); wrap.addEventListener('pointerdown', move); for (const n of ['touchstart', 'touchend']) wrap.addEventListener(n, e => { if (tool === 'laser' || tool === 'spot') { if (!e.target.closest('.pbar')) e.stopImmediatePropagation() } }, true); look(); panel();

    return {
      /* called for every slide shown, with the box it was drawn in */
      slide(s, host) { now = null; wrap.classList.remove('an-busy'); slide = s; board = svg('svg', { viewBox: `0 0 ${+(host.clientWidth / host.clientHeight * 720).toFixed(2) || 1280} 720`, class: 'an-board' }); list().forEach(x => { x.el = null }); for (const [n, f] of [['pointerdown', down], ['pointermove', drag], ['pointerup', up], ['pointercancel', up], ['click', stop], ['touchstart', stop], ['touchend', stop]]) board.addEventListener(n, f, { passive: false }); host.append(board); refresh(); look() },
      /* true = handled here, so it must not change the slide */
      key(e) { const k = e.key, el = e.target; if (el?.closest?.('.pbar')) { if (k === 'Tab' || k === ' ' || k === 'Enter' || /^(range|color|checkbox)$/.test(el.type || '') && /^(Arrow|Home|End|Page)/.test(k)) { return true } } if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'z') { e.preventDefault(); undo(); return true } if (e.ctrlKey || e.metaKey || e.altKey) return false; if (k === 'Escape' && !box.hidden) { open(false); return true } const t = TOOLS.find(t => t[2].toLowerCase() === k.toLowerCase()); if (t) { set(t[0]); return true } if (k.toLowerCase() === 'x') { clear(); return true } return false },
      end() { dead = true; cancelAnimationFrame(raf) }
    };
  };
}
