import * as THREE from 'three';
import { rng, noise2, fbm, clamp } from './rng.js';

/* 程序材質：每張貼圖以灰階明暗為主，真正的顏色由頂點色決定，因此一種材質能畫出許多色調 */
const N = 256;
function canvas(w = N, h = N) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** fn(u,v) 回傳 [明暗 0..1, 高度 0..1, 可選色偏[r,g,b]] */
function pix(fn, n = N) {
  const c = canvas(n, n), b = canvas(n, n), x = c.getContext('2d'), y = b.getContext('2d'), d = x.createImageData(n, n), e = y.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [l, h, t] = fn(i / n, j / n), k = (j * n + i) * 4, L = Math.pow(clamp(l), .7) * 255;
    d.data[k] = L * (t ? t[0] : 1); d.data[k + 1] = L * (t ? t[1] : 1); d.data[k + 2] = L * (t ? t[2] : 1); d.data[k + 3] = 255;
    e.data[k] = e.data[k + 1] = e.data[k + 2] = clamp(h) * 255; e.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0); y.putImageData(e, 0, 0); return [c, b];
}
const cell = (cols, rows, seed, off = .5) => { const r = rng(seed), t = [...Array(cols * rows)].map(() => r()); return (u, v) => { let j = Math.floor(v * rows), sh = (j % 2) * off / cols, x = (u + sh) % 1, i = Math.floor(x * cols); return { fx: x * cols - i, fy: v * rows - j, id: t[(j % rows) * cols + i % cols] }; }; };
const edge = (c, wx, wy) => Math.min(clamp(c.fx / wx), clamp((1 - c.fx) / wx), clamp(c.fy / wy), clamp((1 - c.fy) / wy));
function voronoi(n, seed) { const r = rng(seed), p = [...Array(n * n)].map(() => [r(), r(), r()]); return (u, v) => { const x = u * n, y = v * n, X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = p[((Y + j + n) % n) * n + (X + i + n) % n], d = Math.hypot(X + i + .15 + q[0] * .7 - x, Y + j + .15 + q[1] * .7 - y); if (d < a) { b = a; a = d; id = q[2]; } else if (d < b) b = d; } return { d: a, e: b - a, id }; }; }

const TEX = {
  wood: () => pix((u, v) => { const g = fbm(u * 24, v * 2, 4, 24, 2), k = Math.sin((u * 14 + g * 3 + noise2(u * 4, v * 2, 4, 2) * 2) * 6.283) * .5 + .5; return [.68 + g * .3 - k * .16, .5 + g * .4 - k * .3]; }),
  plank: () => { const r = rng(4), t = [...Array(6)].map(() => r()); return pix((u, v) => { const i = Math.floor(u * 6), f = u * 6 - i, e = Math.min(clamp(f / .05), clamp((1 - f) / .05)), g = fbm(u * 30, v * 2 + t[i] * 8, 4, 30, 256); return [(.66 + g * .28 + t[i] * .12) * (.45 + .55 * e), e * .7 + g * .3]; }); },
  thatch: () => pix((u, v) => { const g = noise2(u * 90, v * 5, 90, 5), q = noise2(u * 46, v * 9 + 3, 46, 9), row = (v * 4) % 1; return [.42 + g * .38 + q * .22 - (row < .1 ? .16 : 0), g * .7 + (1 - row) * .3]; }),
  mud: () => pix((u, v) => { const f = fbm(u * 6, v * 6, 5, 6, 6), s = noise2(u * 70, v * 70, 70, 70); return [.72 + f * .3 - s * .08, f * .7 + s * .3]; }),
  adobe: () => { const c = cell(4, 8, 9); return pix((u, v) => { const q = c(u, v), e = edge(q, .07, .13), f = fbm(u * 12, v * 12, 4, 12, 12); return [.6 + f * .2 + e * .12 + q.id * .1, e * .55 + f * .45]; }); },
  plaster: () => pix((u, v) => { const f = fbm(u * 5, v * 5, 5, 5, 5), s = noise2(u * 40, v * 40, 40, 40); return [.86 + f * .16 - s * .04, f * .6 + s * .2]; }),
  stone: () => { const c = cell(4, 6, 3); return pix((u, v) => { const q = c(u, v), e = edge(q, .035, .05), f = fbm(u * 16, v * 16, 4, 16, 16); return [(.62 + f * .26 + q.id * .16) * (.55 + .45 * e), e * .7 + f * .3]; }); },
  rubble: () => { const c = voronoi(8, 5); return pix((u, v) => { const q = c(u, v), e = clamp(q.e / .16), f = fbm(u * 18, v * 18, 3, 18, 18); return [(.5 + f * .24 + q.id * .3) * (.42 + .58 * e), e * .75 + f * .2]; }); },
  rock: () => pix((u, v) => { const f = fbm(u * 5, v * 5, 6, 5, 5), g = Math.abs(fbm(u * 8, v * 3, 4, 8, 3) - .5) * 2; return [.5 + f * .5 - (1 - clamp(g * 7)) * .12, f * .8 + g * .2]; }),
  brick: () => { const c = cell(4, 12, 8); return pix((u, v) => { const q = c(u, v), e = edge(q, .05, .13), f = fbm(u * 22, v * 22, 3, 22, 22), m = e < .5; return [m ? .74 : .62 + f * .22 + q.id * .2, m ? .1 : .75 + f * .2, m ? [1, .98, .94] : null]; }); },
  slate: () => { const c = cell(3, 14, 12); return pix((u, v) => { const q = c(u, v), e = edge(q, .025, .16), f = fbm(u * 10, v * 40, 4, 10, 40); return [(.5 + f * .28 + q.id * .26) * (.4 + .6 * e), e * .7 + f * .3]; }); },
  tile: () => pix((u, v) => { const f = fbm(u * 12, v * 12, 4, 12, 12), r = (v * 5) % 1; return [(.7 + f * .32) * (r < .07 ? .76 : 1), f * .3 + (1 - r) * .7]; }),
  hide: () => pix((u, v) => { const f = fbm(u * 4, v * 4, 5, 4, 4), h = noise2(u * 80, v * 22, 80, 22); return [.62 + f * .38 - h * .12, f * .5 + h * .4]; }),
  cloth: () => pix((u, v) => { const w = (Math.sin(u * 6.283 * 64) + Math.sin(v * 6.283 * 64)) * .25 + .5, f = fbm(u * 6, v * 6, 3, 6, 6); return [.82 + f * .16 - w * .07, w * .5 + f * .4]; }),
  bone: () => pix((u, v) => { const f = fbm(u * 9, v * 3, 5, 9, 3); return [.76 + f * .28, f]; }),
  metal: () => pix((u, v) => { const f = fbm(u * 4, v * 60, 3, 4, 60), g = fbm(u * 5, v * 5, 4, 5, 5); return [.84 + f * .1 + g * .08, .5 + f * .1]; }),
  concrete: () => pix((u, v) => { const f = fbm(u * 6, v * 6, 5, 6, 6), s = noise2(u * 90, v * 90, 90, 90); return [.8 + f * .2 - (s > .93 ? .14 : 0), f * .5]; }),
  panel: () => pix((u, v) => { const a = Math.min(u, 1 - u, v, 1 - v), e = clamp(a / .012), f = noise2(u * 6, v * 6, 6, 6); return [(.93 + f * .06) * (.62 + .38 * e), e]; }),
  tiles: () => { const c = cell(4, 4, 6, 0); return pix((u, v) => { const q = c(u, v), e = edge(q, .025, .025), f = fbm(u * 10, v * 10, 3, 10, 10); return [e < .5 ? .6 : .8 + q.id * .12 + f * .1, e]; }); },
  grass: () => pix((u, v) => { const f = fbm(u * 8, v * 8, 5, 8, 8), g = noise2(u * 110, v * 60, 110, 60); return [.55 + f * .32 + g * .24, g * .7 + f * .3]; }),
  soil: () => pix((u, v) => { const f = fbm(u * 10, v * 10, 5, 10, 10), s = noise2(u * 64, v * 64, 64, 64); return [.6 + f * .4 - (s > .82 ? -.12 : 0), f * .7 + s * .3]; }),
  weave: () => pix((u, v) => { const a = Math.floor(u * 24), b = Math.floor(v * 24), s = (a + b) % 2, f = s ? (u * 24) % 1 : (v * 24) % 1; return [.6 + .3 * Math.sin(f * Math.PI) + s * .06, Math.sin(f * Math.PI)]; }),
};
// size：貼圖一張涵蓋的公尺數；grain：紋理沿長軸
const DEF = {
  wood: { t: 'wood', size: .9, r: .78, grain: 1, b: 1.2 }, plank: { t: 'plank', size: 1.1, r: .72, grain: 1, b: 2 }, thatch: { t: 'thatch', size: 1.1, r: .96, b: 5 },
  mud: { t: 'mud', size: 1.8, r: .95, b: 3 }, adobe: { t: 'adobe', size: 1.6, r: .95, b: 4 }, plaster: { t: 'plaster', size: 2.6, r: .88, b: .8 }, stone: { t: 'stone', size: 2, r: .86, b: 4 },
  rubble: { t: 'rubble', size: 2, r: .92, b: 6 }, rock: { t: 'rock', size: 3.2, r: .93, b: 8 }, brick: { t: 'brick', size: .96, r: .9, b: 2.5 }, slate: { t: 'slate', size: 1.4, r: .7, b: 4 },
  tile: { t: 'tile', size: 1.3, r: .74, b: 2 }, hide: { t: 'hide', size: 1.6, r: .97, b: 3 }, cloth: { t: 'cloth', size: .6, r: .94, b: .6 }, bone: { t: 'bone', size: .8, r: .62, b: 1.5 },
  metal: { t: 'metal', size: 1.2, r: .34, m: .9, b: .3 }, iron: { t: 'mud', size: 1, r: .55, m: .6, b: 1 }, concrete: { t: 'concrete', size: 3, r: .84, b: 1 }, white: { t: 'panel', size: 1.6, r: .5, b: 1 },
  tiles: { t: 'tiles', size: 1.2, r: .3, b: 1 }, paint: { r: .5 }, gloss: { r: .16 }, ceramic: { r: .4 }, grass: { t: 'grass', size: 2.4, r: .96, b: 3 }, leafy: { t: 'grass', size: .8, r: .9, b: 3 }, soil: { t: 'soil', size: 1.6, r: .97, b: 4 }, weave: { t: 'weave', size: .5, r: .9, b: 2, grain: 1 },
  glass: { r: .06, m: 0, glass: .24 }, glow: { glow: 1 },
};
const POCHE = new THREE.Color('#c8371f');
export const section = { plane: new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e4), on: false };
const cache = {}, texc = {};
function tex(name) {
  if (texc[name]) return texc[name];
  const [c, b] = TEX[name](), mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return texc[name] = { map: mk(c, true), bump: mk(b, false) };
}
/** 剖切時背面塗成紅色，等於建築圖上的「剖面塗黑」 */
function poche(m) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      #ifdef SECTION
        if(!gl_FrontFacing) gl_FragColor = vec4(vec3(${POCHE.r.toFixed(4)},${POCHE.g.toFixed(4)},${POCHE.b.toFixed(4)}), 1.0);
      #endif`);
  };
}
export function mat(name) {
  if (cache[name]) return cache[name];
  const far = name.endsWith('!'), d = DEF[far ? name.slice(0, -1) : name]; if (!d) throw new Error('未知材質 ' + name);
  let m;
  if (d.glow) m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
  else {
    m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.r, metalness: d.m || 0 });
    if (d.t) { const t = tex(d.t); m.map = t.map; m.bumpMap = t.bump; m.bumpScale = d.b; }
    if (d.glass) { m.transparent = true; m.opacity = d.glass; m.depthWrite = false; m.envMapIntensity = 1.6; }
    else if (!far) poche(m);
  }
  m.name = name; m.userData = { size: d.size || 1, grain: d.grain, far }; m.clippingPlanes = []; m.clipShadows = true;
  return cache[name] = m;
}
export function setSection(on) {
  section.on = on;
  for (const m of Object.values(cache)) {
    if (m.userData.far) continue;
    m.clippingPlanes = on ? [section.plane] : [];
    if (!m.transparent && !m.isMeshBasicMaterial) { m.side = on ? THREE.DoubleSide : THREE.FrontSide; m.shadowSide = THREE.FrontSide; m.defines = m.defines || {}; if (on) m.defines.SECTION = 1; else delete m.defines.SECTION; }
    m.needsUpdate = true;
  }
}
export function setBump(on) { for (const [k, m] of Object.entries(cache)) { const d = DEF[k.replace('!', '')]; if (d.t) { m.bumpMap = on ? tex(d.t).bump : null; m.needsUpdate = true; } } }
export const texture = tex;
export { canvas };
