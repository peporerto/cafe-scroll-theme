/**
 * Main theme entry point — M4 v2 Cinematic Depth
 * Stack: GSAP + ScrollTrigger, Lenis (full mode), dynamic code-split Three.js scenes.
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import './header.js';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const urlParams = new URLSearchParams(window.location.search);
const chosenMotion = urlParams.get('motion') || root.dataset.motion || 'full';

// Determine effective motion
const effectiveMotion = (reducedMotionQuery.matches || chosenMotion === 'off')
  ? 'off'
  : chosenMotion;

root.dataset.motionEffective = effectiveMotion;

// Add js-motion class so CSS initial animation states only kick in when JS is active
root.classList.add('js-motion');

// Shared mutable progress state
const state = {
  progress: {},
};

// Scenes that exist on a page, keyed by CSS selector. Code is fetched lazily, per section.
const sectionDefs = [
  { selector: '.hero', load: () => import('./scenes/hero-scene.js') },
  { selector: '.story', load: () => import('./scenes/story-scene.js') },
  { selector: '.roast-sim', load: () => import('./scenes/simulator-scene.js') },
  { selector: '.catalog', load: () => import('./scenes/catalog-scene.js') },
  { selector: '.site-footer', load: () => import('./scenes/footer-scene.js') },
];

// element -> destroy function (or null while loading / when the scene has nothing to clean up)
const instances = new Map();

function startScene(el, def) {
  if (instances.has(el)) return;
  instances.set(el, null);
  def.load().then((module) => {
    // The section may have been removed (theme editor) while the chunk was loading
    if (!el.isConnected || !instances.has(el)) return;
    try {
      const destroy = module.init(el, state, effectiveMotion);
      if (typeof destroy === 'function') instances.set(el, destroy);
    } catch (err) {
      console.error(`[scene-init] Error initializing ${def.selector}:`, err);
    }
  });
}

function stopScene(el) {
  const destroy = instances.get(el);
  instances.delete(el);
  if (typeof destroy === 'function') {
    try { destroy(); } catch (err) { console.error('[cleanup] Error:', err); }
  }
}

function boot() {
  let lenis = null;
  let lenisTicker = null;
  let observer = null;

  // Off mode (reduced motion / ?motion=off): plain HTML, static images, no Lenis, no pinned scenes.
  // Only the roast simulator still runs (plain DOM). Its 3D code is a separate lazy chunk that is never loaded here.
  const defs = effectiveMotion === 'off'
    ? sectionDefs.filter((d) => d.selector === '.roast-sim')
    : sectionDefs;

  // Lenis smooth scroll: full mode only
  if (effectiveMotion === 'full') {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    lenisTicker = (time) => { lenis.raf(time * 1000); };
    gsap.ticker.add(lenisTicker);
    gsap.ticker.lagSmoothing(0);
  }

  const defFor = (el) => defs.find((d) => el.matches(d.selector));

  // Start a scene when its section is within 600px of the viewport
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      const def = defFor(entry.target);
      if (def) startScene(entry.target, def);
    }
  }, { rootMargin: '600px' });

  const watch = (scope) => {
    defs.forEach(({ selector }) => {
      if (scope.matches?.(selector)) observer.observe(scope);
      scope.querySelectorAll?.(selector).forEach((el) => observer.observe(el));
    });
  };
  watch(document);

  // Theme editor: a re-rendered section is a brand new element. Tear down only that section's scenes
  // and start them again, so editing a setting never leaves a dead hero or simulator behind.
  const sectionEls = (target) => {
    const found = [];
    if (target?.querySelectorAll) {
      defs.forEach(({ selector }) => {
        if (target.matches(selector)) found.push(target);
        target.querySelectorAll(selector).forEach((el) => found.push(el));
      });
    }
    return found;
  };
  const refreshLater = () => {
    if (effectiveMotion === 'off') return;
    requestAnimationFrame(() => requestAnimationFrame(() => ScrollTrigger.refresh()));
  };
  const onSectionLoad = (e) => { watch(e.target); refreshLater(); };
  const onSectionUnload = (e) => {
    sectionEls(e.target).forEach((el) => { observer.unobserve(el); stopScene(el); });
    refreshLater();
  };
  document.addEventListener('shopify:section:load', onSectionLoad);
  document.addEventListener('shopify:section:unload', onSectionUnload);

  window.addEventListener('pagehide', () => {
    observer.disconnect();
    document.removeEventListener('shopify:section:load', onSectionLoad);
    document.removeEventListener('shopify:section:unload', onSectionUnload);
    [...instances.keys()].forEach(stopScene);
    if (lenisTicker) gsap.ticker.remove(lenisTicker);
    if (lenis) { lenis.destroy(); lenis = null; }
    ScrollTrigger.getAll().forEach((t) => t.kill());
  }, { once: true });
}

// Start
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
