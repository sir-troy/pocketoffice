/* Start-up animation. Desktop apps: every time they open. Website: once per visit, and never on top of a file that is being opened.
   Runs right after its markup, so nothing flashes. The page loads behind it. */
'use strict';
{
  const s = document.getElementById('splash'); let seen = false; if (!window.pocketApp) try { seen = !!sessionStorage.getItem('po.splash'); sessionStorage.setItem('po.splash', '1') } catch { }
  if (seen || (location.hash && !window.pocketApp)) s.remove(); else {
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, on = ['pointerdown', 'keydown', 'wheel', 'touchmove']; let done = false;
    const end = () => { if (done) return; done = true; on.forEach(n => removeEventListener(n, end, true)); s.classList.add('go'); setTimeout(() => s.remove(), 460) };
    on.forEach(n => addEventListener(n, end, { capture: true, passive: true })); setTimeout(end, calm ? 900 : 3050);
  }
}
