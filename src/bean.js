// Coffee bean 3D geometry — rewritten from stub.
// Exports: createBean(opts), updateBeanStage(bean, stageIndex, t), destroyBean(bean)

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ── 3D value noise + fBm ──────────────────────────────────────────────────────

function hash(ix, iy, iz) {
  let h = ix * 374761393 + iy * 668265263 + iz * 2147483647;
  h = (h ^ (h >> 13)) * 1274126177;
  h = h ^ (h >> 16);
  return (h & 0xffff) / 0xffff;
}

const fade = (t) => t * t * (3 - 2 * t);

function vnoise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = fade(x - ix), fy = fade(y - iy), fz = fade(z - iz);
  const l = THREE.MathUtils.lerp;
  const c = (a, b, d) => hash(ix + a, iy + b, iz + d);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), fx), l(c(0, 1, 0), c(1, 1, 0), fx), fy),
    l(l(c(0, 0, 1), c(1, 0, 1), fx), l(c(0, 1, 1), c(1, 1, 1), fx), fy),
    fz
  );
}

function fbm(x, y, z, oct = 4) {
  let a = 0.5, f = 1, s = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f); f *= 2.07; a *= 0.5; }
  return s;
}

// ── Bean geometry ─────────────────────────────────────────────────────────────

// Lets the browser paint and handle scroll between slices of work, so building the bean never freezes the page.
const yieldToMain = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

/**
 * Builds the bean (stage A) and its morph target (stage B) in ONE pass over the same vertices:
 *  - the sphere is welded first, so both shapes share topology (no vertex-count mismatch, one merge, one normals pass);
 *  - the noise that only depends on the base shape (n1, n2) is computed once for both;
 *  - the loop runs in ~8 ms slices and yields to the browser in between.
 */
async function makeBeanGeometries(A, B, seed) {
  const seg = window.innerWidth > 768 ? [200, 150] : [96, 72];
  let g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);

  const pos = g.attributes.position;
  const n = pos.count;
  const posB = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  const baseCol = new THREE.Color('#ffffff');
  const tmp = new THREE.Color();

  let sliceStart = performance.now();
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);

    // base shape: elongated ellipsoid, flatter belly than back (same for both stages)
    let bx = x * 0.64, by = y * 1.0, bz = z * 0.5;
    if (z > 0) bz *= 1 - 0.3 * z;
    bx *= 1 - 0.05 * y;

    // fine wrinkles (radial): noise shared by both stages
    const n1 = fbm(bx * 4 + seed, by * 4, bz * 4, 3);
    const n2 = fbm(bx * 22 + seed, by * 22, bz * 22, 3);
    const belly = THREE.MathUtils.smoothstep(z, 0.0, 0.45);

    for (let s = 0; s < 2; s++) {
      const S = s === 0 ? A : B;
      const k = 1 + S.wrinkle * 0.55 * (n1 - 0.5) + S.wrinkle * 0.5 * (n2 - 0.5);
      let px = bx * k, py = by * k, pz = bz * k;
      const xc = 0.05 * Math.sin(py * 2.6);
      const dx = px - xc;
      const ends = Math.pow(Math.max(0, 1 - py * py), 0.3);
      const w = S.open;
      const groove = Math.exp(-Math.pow(dx / w, 2));
      const lip = Math.exp(-Math.pow((Math.abs(dx) - w * 1.55) / (w * 0.55), 2));
      pz -= S.depth * groove * ends * belly;
      pz += S.depth * 0.22 * lip * ends * belly;

      if (s === 0) {
        pos.setXYZ(i, px * S.size, py * S.size, pz * S.size);
        // vertex colour: variation + darker groove (stage A only; the morph target needs positions only)
        const v = 1 + 0.22 * (fbm(px * 4 + 9 + seed, py * 4, pz * 4, 3) - 0.5);
        const dark = 1 - 0.7 * groove * ends * belly;
        tmp.copy(baseCol).multiplyScalar(v * dark);
        col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
      } else {
        posB[i * 3] = px * S.size; posB[i * 3 + 1] = py * S.size; posB[i * 3 + 2] = pz * S.size;
      }
    }

    if ((i & 127) === 0 && performance.now() - sliceStart > 8) {
      await yieldToMain();
      sliceStart = performance.now();
    }
  }

  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return { geo1: g, posB: new THREE.BufferAttribute(posB, 3) };
}

// ── Roast stages ──────────────────────────────────────────────────────────────

// spec/env: how much light the surface throws back. Darker roasts must read darker, so they reflect LESS
// (a glossy near-black bean under a cool fill light otherwise turns grey and looks lighter than a medium roast).
const STAGES = [
  { name: 'Secado',        color: '#6F7A4C', rough: 0.74, coat: 0.01, wrinkle: 0.05, size: 0.9,  depth: 0.07, open: 0.05,  spec: 1,    env: 0.75 },
  { name: 'Maillard',      color: '#8A6338', rough: 0.64, coat: 0.04, wrinkle: 0.09, size: 0.98, depth: 0.09, open: 0.06,  spec: 1,    env: 0.75 },
  { name: 'Primer crack',  color: '#43271A', rough: 0.46, coat: 0.2,  wrinkle: 0.14, size: 1.06, depth: 0.14, open: 0.05,  spec: 0.85, env: 0.7  },
  { name: 'Segundo crack', color: '#33190E', rough: 0.52, coat: 0.1,  wrinkle: 0.17, size: 1.1,  depth: 0.12, open: 0.085, spec: 0.55, env: 0.55 },
  { name: 'Oscuro',        color: '#26130B', rough: 0.56, coat: 0.08, wrinkle: 0.2,  size: 1.12, depth: 0.13, open: 0.09,  spec: 0.5,  env: 0.5  },
];

// ── Public API ────────────────────────────────────────────────────────────────

/**
 * createBean(opts = { stageIndex: 2, seed: 3 })  (async: the geometry is built in time slices)
 * Resolves to { mesh, material, morphEnabled, _geo2 }
 */
export async function createBean(opts = {}) {
  const { stageIndex = 2, seed = 3 } = opts;
  const stage = STAGES[stageIndex];

  const { geo1, posB } = await makeBeanGeometries(stage, STAGES[4], seed);
  geo1.morphAttributes.position = [posB];
  const morphEnabled = true;
  const geo2 = null;

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    color: new THREE.Color(stage.color),
    roughness: stage.rough,
    clearcoat: stage.coat,
    clearcoatRoughness: 0.35,
    metalness: 0,
    envMapIntensity: stage.env,
    specularIntensity: stage.spec,
    specularColor: new THREE.Color('#ffe3c4'), // warm highlights (a cool one reads as grey on a dark bean)
  });

  const mesh = new THREE.Mesh(geo1, mat);
  mesh.castShadow = true;
  mesh.scale.setScalar(1.6);

  if (morphEnabled) {
    mesh.morphTargetInfluences = [0];
  }

  return { mesh, material: mat, morphEnabled, _geo2: geo2 };
}

/**
 * updateBeanStage(bean, stageIndex, t)
 * Interpolates material properties between adjacent roast stages.
 * stageIndex 0-3, t 0..1
 */
export function updateBeanStage(bean, stageIndex, t) {
  const stI = Math.min(stageIndex, 3);
  const sA = STAGES[stI];
  const sB = STAGES[stI + 1];

  bean.material.roughness = THREE.MathUtils.lerp(sA.rough, sB.rough, t);
  bean.material.clearcoat = THREE.MathUtils.lerp(sA.coat, sB.coat, t);
  bean.material.specularIntensity = THREE.MathUtils.lerp(sA.spec, sB.spec, t);
  bean.material.envMapIntensity = THREE.MathUtils.lerp(sA.env, sB.env, t);

  const colorA = new THREE.Color(sA.color);
  const colorB = new THREE.Color(sB.color);
  bean.material.color.lerpColors(colorA, colorB, t);

  if (bean.morphEnabled) {
    bean.mesh.morphTargetInfluences[0] = (stI + t) / 4;
  }

}

/**
 * destroyBean(bean)
 * Disposes geometry, morph geometry and material. Removes from parent.
 */
export function destroyBean(bean) {
  if (bean.mesh.geometry) bean.mesh.geometry.dispose();
  if (bean._geo2) bean._geo2.dispose();
  if (bean.material) bean.material.dispose();
  if (bean.mesh.parent) bean.mesh.parent.remove(bean.mesh);
}
