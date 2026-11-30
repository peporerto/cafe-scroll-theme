/**
 * header.js: mobile menu + "scrolled" shadow for the header. Loaded on every page through main.js.
 * Without JS the menu is just a row of links under the logo (see base.css, html:not(.js)).
 */
import './depth.js';

function bind(header) {
  if (header.dataset.bound) return;
  header.dataset.bound = '1';
  const toggle = header.querySelector('[data-menu-toggle]');
  const nav = header.querySelector('.site-header__nav');

  const setOpen = (open, restoreFocus = false) => {
    header.classList.toggle('is-open', open);
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? toggle.dataset.labelClose : toggle.dataset.labelOpen);
    if (!open && restoreFocus) toggle.focus();
  };

  if (toggle && nav) {
    toggle.addEventListener('click', () => setOpen(!header.classList.contains('is-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    header.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header.classList.contains('is-open')) setOpen(false, true);
    });
    document.addEventListener('click', (e) => {
      if (header.classList.contains('is-open') && !header.contains(e.target)) setOpen(false);
    });
    window.matchMedia('(min-width: 900px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
  }

  // The header (with the announcement bar) is sticky. It slides away while scrolling down, so the pinned
  // scenes get the whole screen, and comes back as soon as the visitor scrolls up.
  const group = header.closest('.shopify-section-group-header-group') || header.parentElement;
  let ticking = false;
  let lastY = window.scrollY;
  const update = () => {
    const y = Math.max(0, window.scrollY);
    const dy = y - lastY;
    header.classList.toggle('is-scrolled', y > 8);
    const keepOpen = header.classList.contains('is-open') || header.contains(document.activeElement);
    if (keepOpen || y < 120 || dy < -4) group.classList.remove('is-hidden');
    else if (dy > 4) group.classList.add('is-hidden');
    if (Math.abs(dy) > 4) lastY = y;
    ticking = false;
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  header.addEventListener('focusin', () => group.classList.remove('is-hidden'));
  update();
}

const init = (scope = document) => scope.querySelectorAll('.site-header').forEach(bind);
init();
document.addEventListener('shopify:section:load', (e) => { if (e.target?.querySelectorAll) init(e.target); });
