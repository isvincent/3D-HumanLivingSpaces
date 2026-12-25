export function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const P = new Uint8Array(512); { const r = rng(7), a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const fade = t => t * t * (3 - 2 * t);
/** 二維值雜訊 0..1，px/py 為週期（製作無縫貼圖用） */
export function noise2(x, y, px = 256, py = 256) {
  const X = Math.floor(x), Y = Math.floor(y), u = fade(x - X), v = fade(y - Y), m = (a, b) => ((a % b) + b) % b;
  const x0 = m(X, px), x1 = m(X + 1, px), y0 = m(Y, py), y1 = m(Y + 1, py), h = (i, j) => P[P[i & 255] + (j & 255)] / 255;
  const a = h(x0, y0), b = h(x1, y0), c = h(x0, y1), d = h(x1, y1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, o = 4, px = 256, py = 256) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * noise2(x, y, px, py); n += a; x *= 2; y *= 2; px *= 2; py *= 2; a *= .5; } return s / n; }
export function noise3(x, y, z) { return (noise2(x + 31.7 * Math.floor(z), y) * (1 - fade(z - Math.floor(z))) + noise2(x + 31.7 * Math.floor(z + 1), y) * fade(z - Math.floor(z)) + noise2(y + 9.1, z + 4.7) + noise2(z + 2.3, x + 8.9)) / 3; }
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
