/**
 * simulator-scene.js
 * Roast simulator: interactive slider + stage buttons, 3D bean morphs between roast levels.
 * Exports: init(section, state, effective) → destroy()
 */

import { gsap } from 'gsap';

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }


// True when this device can render the 3D bean smoothly.
function canRun3D() {
  try {
    if (/[?&]3d=1\b/.test(location.search)) return true;
    if (/[?&]3d=0\b/.test(location.search)) return false;
    if (navigator.connection?.saveData) return false;
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return false;
    const c = document.createElement('canvas');
    // failIfMajorPerformanceCaveat: the browser refuses the context when it would fall back to software rendering
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) || c.getContext('webgl', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    // Some browsers hand out a software context anyway: read its name
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
  } catch (_) {
    return false;
  }
}

export function init(section, state, effective) {
  if (!section) return null;

  // ── DOM refs ──────────────────────────────────────────────────────────────
  const rangeInput   = section.querySelector('.roast-sim__range');
  const stageButtons = section.querySelectorAll('.roast-sim__stage-btn');
  const notesText    = section.querySelector('.roast-sim__notes-text');
  const barFills     = section.querySelectorAll('.roast-sim__bar-fill');
  const tableRows    = section.querySelectorAll('tr[data-stage-row]');
  const tempDisplay  = section.querySelector('.roast-sim__temp-value');

  const destroyers = [];

  // Stage data comes from the buttons (the merchant's blocks), so any number of stages works.
  const num = (v, d) => { const n = parseFloat(v); return Number.isFinite(n) ? n : d; };
  const STAGES = [...stageButtons].map((btn) => ({
    notes: btn.dataset.stageNotes || '',
    temp: num(btn.dataset.stageTemp, 200),
    acidity: num(btn.dataset.stageAcidity, 50),
    body: num(btn.dataset.stageBody, 50),
    sweetness: num(btn.dataset.stageSweetness, 50),
  }));
  const LAST = Math.max(STAGES.length - 1, 0);

  // Where the slider starts: the stage the markup marks as active (the middle block). Computed exactly, because
  // the <input> rounds its value to its step (0.01) and a stage like 1/3 would land just short of its own boundary.
  const startIdx = [...stageButtons].findIndex((b) => b.classList.contains('roast-sim__stage-btn--active'));
  const START = LAST && startIdx >= 0 ? startIdx / LAST : 0.5;
  if (rangeInput) rangeInput.value = START;

  // ── DOM updater (used by both off and full modes) ─────────────────────────
  function updateDOM(val) {
    const v = clamp(val, 0, 1);
    if (!STAGES.length) return { stageIdx: 0, t: 0 };

    // Position along the merchant's stages (any count)
    // GSAP rounds the numbers it tweens to 6 decimals, so a stage like 2/7 arrives as 1.999998 and would count as the
    // stage before it. Anything within 1e-4 of a whole number is snapped to it (the slider's own step is 0.01).
    const scaled   = v * LAST;
    const raw      = Math.abs(scaled - Math.round(scaled)) < 1e-4 ? Math.round(scaled) : scaled;
    const stageIdx = Math.min(Math.floor(raw), LAST);
    const t        = LAST ? clamp(raw - stageIdx, 0, 1) : 0;
    const nextIdx  = Math.min(stageIdx + 1, LAST);
    const cur      = STAGES[stageIdx];
    const next     = STAGES[nextIdx];

    // Notes text
    if (notesText) notesText.textContent = cur.notes;

    // Temperature (the markup already prints the °C after the <output>)
    if (tempDisplay) tempDisplay.textContent = Math.round(lerp(cur.temp, next.temp, t));

    // Sensor bars
    barFills.forEach(bar => {
      const sense = bar.dataset.sense;
      if (sense && cur[sense] !== undefined) {
        const val = Math.round(lerp(cur[sense], next[sense] ?? cur[sense], t));
        bar.style.width = val + '%';
        bar.setAttribute('aria-valuenow', val);
      }
    });

    // Table row highlight
    tableRows.forEach(row => {
      const ri = parseInt(row.dataset.stageRow, 10);
      row.classList.toggle('is-active', ri === stageIdx);
    });

    // Button aria-pressed
    stageButtons.forEach(btn => {
      const bi = parseInt(btn.dataset.stageIndex, 10);
      btn.setAttribute('aria-pressed', bi === stageIdx ? 'true' : 'false');
      btn.classList.toggle('is-active', bi === stageIdx);
    });

    // The 3D bean has its own 5 looks (green to dark): map the same slider value onto them
    // (updateBeanStage blends stage i with i+1, so the last segment is 3 -> 4 with t reaching 1. Using stage 4 with t=0
    // here made the bean snap back to the "second crack" look at the very end of the slider.)
    const braw = v * 4;
    const bStage = Math.min(Math.floor(braw), 3);
    return { stageIdx: bStage, t: clamp(braw - bStage, 0, 1) };
  }

  // ── Plain DOM interactions (no 3D): used by 'off' mode and by devices that can't run the 3D bean well ──
  function wirePlainDom() {
    if (rangeInput) {
      const onInput = () => updateDOM(parseFloat(rangeInput.value));
      rangeInput.addEventListener('input', onInput);
      destroyers.push(() => rangeInput.removeEventListener('input', onInput));
      updateDOM(START);
    }

    stageButtons.forEach(btn => {
      const onClick = () => {
        const target = LAST ? parseInt(btn.dataset.stageIndex, 10) / LAST : 0;
        if (rangeInput) rangeInput.value = target;
        updateDOM(target);
      };
      btn.addEventListener('click', onClick);
      destroyers.push(() => btn.removeEventListener('click', onClick));
    });
  }

  if (effective === 'off') {
    wirePlainDom();
    return () => destroyers.forEach(fn => { try { fn(); } catch {} });
  }

  // Skip the 3D bean (and the 565 KB Three.js download) where it would make the page freeze: no hardware WebGL
  // (software rendering is the usual cause of a frozen scroll), very little memory, or data saver on.
  // Add ?3d=1 to the URL to force it (useful for testing on a machine without a GPU).
  if (!canRun3D()) {
    wirePlainDom();
    section.classList.add('roast-sim--no3d');
    return () => destroyers.forEach(fn => { try { fn(); } catch {} });
  }

  // ── 3D mode ───────────────────────────────────────────────────────────────
  // Three.js (about 565 KB) is only fetched here, so 'off' mode never downloads it.
  let destroyed = false;
  let destroy3d = null;
  Promise.all([import('../stage.js'), import('../bean.js')]).then(async ([stageMod, beanMod]) => {
    if (destroyed) return;
    // Heavy work happens in steps with the page free in between: bean geometry (time-sliced), then the WebGL
    // renderer, then shader compilation (async). Nothing here should ever block scrolling for more than a frame or two.
    const bean = await beanMod.createBean({ stageIndex: 2, seed: 5 });
    if (destroyed) { beanMod.destroyBean(bean); return; }
    await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 400 }) : setTimeout(r, 50)));
    if (destroyed) { beanMod.destroyBean(bean); return; }
    destroy3d = await start3d(stageMod, beanMod, bean);
  }).catch((err) => console.error('[simulator] 3D failed to load:', err));

  return function destroy() {
    destroyed = true;
    if (destroy3d) destroy3d();
    destroyers.forEach(fn => { try { fn(); } catch {} });
  };

  async function start3d({ initStage, getStage }, { updateBeanStage, destroyBean }, bean) {
  if (!window.__stageInited) {
    initStage();
    window.__stageInited = true;
  }

  const stage    = getStage();
  const camera   = stage.getCamera();
  const scene    = stage.getScene();
  const renderer = stage.getRenderer();

  const canvasCol = section.querySelector('.roast-sim__canvas-col');

  const canvas = renderer.domElement;
  canvas.style.opacity = '0';
  canvas.classList.add('is-active');


  // Bean (built by the caller)
  bean.mesh.scale.setScalar(1.7);
  const owner = {
    wrap: canvasCol, mesh: bean.mesh,
    setup() { camera.fov = 32; camera.position.set(0, 0.6, 12); camera.updateProjectionMatrix(); },
  };
  // Compile the bean's shaders now, asynchronously (parallel shader compile), instead of in the first frame
  // the visitor sees it. The mesh is added to the scene only for the compile.
  if (renderer.compileAsync) {
    scene.add(bean.mesh);
    try { await renderer.compileAsync(scene, camera); } catch (_) {}
    scene.remove(bean.mesh);
    if (destroyed) { destroyBean(bean); return () => {}; }
  }
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) stage.activate(owner); }, { threshold: 0.15 });
  if (canvasCol) io.observe(canvasCol);
  destroyers.push(() => io.disconnect());

  // Canvas fade-in
  gsap.to(canvas, { opacity: 1, duration: 0.3, delay: 0.1 });

  // Current slider value
  let currentVal = START;

  // ── Slider ────────────────────────────────────────────────────────────────
  if (rangeInput) {
    const onInput = () => {
      currentVal = parseFloat(rangeInput.value);
      const { stageIdx, t } = updateDOM(currentVal);
      updateBeanStage(bean, stageIdx, t);
    };
    rangeInput.addEventListener('input', onInput);
    destroyers.push(() => rangeInput.removeEventListener('input', onInput));

    // Initial state
    const { stageIdx, t } = updateDOM(currentVal);
    updateBeanStage(bean, stageIdx, t);
  }

  // ── Stage buttons ─────────────────────────────────────────────────────────
  stageButtons.forEach(btn => {
    const onClick = () => {
      const targetIdx = parseInt(btn.dataset.stageIndex, 10);
      const targetVal = LAST ? targetIdx / LAST : 0;

      // Animate the slider value smoothly
      const proxy = { v: currentVal };
      gsap.to(proxy, {
        v: targetVal,
        duration: 0.5,
        ease: 'power2.inOut',
        onUpdate() {
          currentVal = proxy.v;
          if (rangeInput) rangeInput.value = proxy.v;
          const { stageIdx, t } = updateDOM(proxy.v);
          updateBeanStage(bean, stageIdx, t);
        },
      });

      // Pop effect on the bean
      gsap.fromTo(
        bean.mesh.scale,
        { x: 1.7, y: 1.7, z: 1.7 },
        { x: 1.7 * 1.04, y: 1.7 * 1.04, z: 1.7 * 1.04, duration: 0.15, yoyo: true, repeat: 1 }
      );
    };
    btn.addEventListener('click', onClick);
    destroyers.push(() => btn.removeEventListener('click', onClick));
  });

  // ── Pointer parallax ──────────────────────────────────────────────────────
  const hoverQuery = window.matchMedia('(hover: hover)');
  if (hoverQuery.matches) {
    const onMove = (e) => {
      const rect = section.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      camera.position.x += (nx * 0.8 - camera.position.x) * 0.05;
    };
    section.addEventListener('mousemove', onMove);
    destroyers.push(() => section.removeEventListener('mousemove', onMove));
  }

  return function destroy3dScene() {
    if (canvasCol) canvasCol.classList.remove('is-3d-active');
    destroyBean(bean);
  };
  }
}
