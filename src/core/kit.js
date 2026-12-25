import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, section } from './materials.js';
import { rng, noise3, fbm } from './rng.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), C = new THREE.Color();
const gcache = new Map();
const once = (k, f) => { if (!gcache.has(k)) gcache.set(k, f()); return gcache.get(k); };

/** 建模工具：把許多小零件依材質合併成少量網格。y 一律是零件「底部」高度 */
export class Kit {
  constructor(parent, dyn = null) { this.parent = parent; this.m = new THREE.Matrix4(); this.b = {}; this.dynList = dyn || []; this.shadow = true; this.r = rng(11); }
  /** 進入局部座標 */
  at(x, y, z, ry, fn) { if (typeof ry === 'function') { fn = ry; ry = 0; } const s = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); fn(this); this.m.copy(s); return this; }
  geo(name, g, x = 0, y = 0, z = 0, o = {}) {
    if (this.far) name += '!'; const M = mat(name); g = g.index ? g.toNonIndexed() : g.clone();
    if (o.sx || o.sy || o.sz) g.scale(o.sx || 1, o.sy || 1, o.sz || 1);
    if (!g.attributes.normal || o.flat) g.computeVertexNormals();
    const P = g.attributes.position, Nn = g.attributes.normal, n = P.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), rot = o.rx || o.ry || o.rz;
    if (M.map && !o.keepUV) {
      const s = 1 / (o.uv || M.userData.size), ox = rot ? this.r() * 5 : x, oy = rot ? this.r() * 5 : y, oz = rot ? 0 : z; g.computeBoundingBox();
      const bb = g.boundingBox, L = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z], j = M.userData.grain ? this.r() * 3 : 0;
      for (let i = 0; i < n; i += 3) {
        let ax = 0, ay = 0, az = 0; for (let k = i; k < i + 3; k++) { ax += Nn.getX(k); ay += Nn.getY(k); az += Nn.getZ(k); } ax = Math.abs(ax); ay = Math.abs(ay); az = Math.abs(az);
        const [a, b] = ay >= ax && ay >= az ? [0, 2] : ax >= az ? [2, 1] : [0, 1], sw = M.userData.grain && L[a] > L[b];
        for (let k = i; k < i + 3; k++) { const p = [P.getX(k) + ox, P.getY(k) + oy, P.getZ(k) + oz]; uv[k * 2] = p[sw ? b : a] * s + j; uv[k * 2 + 1] = p[sw ? a : b] * s + j; }
      }
    } else if (g.attributes.uv) uv.set(g.attributes.uv.array);
    C.set(o.c ?? '#ffffff'); const v = o.v ?? .06, t = 1 + (this.r() - .5) * v * 2;
    if (g.attributes.color && o.keepColor) col.set(g.attributes.color.array); else for (let i = 0; i < n; i++) { col[i * 3] = C.r * t; col[i * 3 + 1] = C.g * t; col[i * 3 + 2] = C.b * t; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', P); q.setAttribute('normal', Nn); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (rot) q.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ')));
    q.translate(x, y, z); q.applyMatrix4(this.m); (this.b[name] ||= []).push(q); return this;
  }
  box(m, w, h, d, x = 0, y = 0, z = 0, o = {}) { const g = new THREE.BoxGeometry(w, h, d); if (!o.mid) g.translate(0, h / 2, 0); return this.geo(m, g, x, y, z, o); }
  cyl(m, a, b, h, x = 0, y = 0, z = 0, o = {}) { const g = new THREE.CylinderGeometry(a, b, h, o.seg || 14, o.hs || 1, !!o.open, o.t0 || 0, o.tl || Math.PI * 2); if (!o.mid) g.translate(0, h / 2, 0); return this.geo(m, g, x, y, z, o); }
  sph(m, r, x = 0, y = 0, z = 0, o = {}) { return this.geo(m, new THREE.SphereGeometry(r, o.seg || 16, o.hs || 12, 0, 6.2832, o.p0 || 0, o.pl || Math.PI), x, y, z, o); }
  tor(m, R, r, x = 0, y = 0, z = 0, o = {}) { return this.geo(m, new THREE.TorusGeometry(R, r, o.rs || 8, o.seg || 24, o.arc || 6.2832), x, y, z, o); }
  /** 兩點間的桿件；s 為半徑（圓）或 [寬,高]（方） */
  beam(m, a, b, s = .06, o = {}) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); let g;
    if (Array.isArray(s)) g = new THREE.BoxGeometry(s[0], L, s[1]); else g = new THREE.CylinderGeometry(o.r2 ?? s, s, L, o.seg || 8);
    const M = new THREE.Matrix4(); if (Array.isArray(s)) { const y = d.normalize(), up = Math.abs(y.y) > .99 ? V(0, 0, 1) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(up, y).normalize(), z = V(0, 0, 0).crossVectors(x, y); M.makeBasis(x, y, z); } else M.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()));
    const c = A.add(B).multiplyScalar(.5); const s0 = this.m.clone(); this.m.multiply(M.setPosition(c)); this.geo(m, g, 0, 0, 0, o); this.m.copy(s0); return this;
  }
  lathe(m, pts, x = 0, y = 0, z = 0, o = {}) { return this.geo(m, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.seg || 20, o.t0 || 0, o.tl || 6.2832), x, y, z, o); }
  /** XY 平面多邊形沿 z 擠出，z 置中 */
  ext(m, pts, d, x = 0, y = 0, z = 0, o = {}) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of o.holes || []) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1])))); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -d / 2); return this.geo(m, g, x, y, z, o); }
  tube(m, pts, r, o = {}) { return this.geo(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), !!o.closed), o.n || pts.length * 6, r, o.seg || 7, !!o.closed), 0, 0, 0, o); }
  rock(m, r, x, y, z, o = {}) {
    const s = o.seed ?? (this.r() * 1e4 | 0), g = once(`rk${s % 24}_${o.det ?? 2}`, () => { let g = new THREE.IcosahedronGeometry(1, o.det ?? 2); g = mergeVertices(g.deleteAttribute('uv') && g.deleteAttribute('normal')); const p = g.attributes.position, q = V(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const k = .68 + noise3(q.x * 1.3 + (s % 24) * 3.1 + 9, q.y * 1.3 + 7, q.z * 1.3 + 5) * .62; p.setXYZ(i, q.x * k, q.y * k, q.z * k); } g.computeVertexNormals(); return g; });
    return this.geo(m, g, x, y, z, { ry: this.r() * 6, ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) });
  }
  /** 有開口的牆：沿 x 軸置中，op=[{x,w,y,h}] */
  wall(m, len, h, t, op = [], x = 0, y = 0, z = 0, o = {}) {
    const xs = [...new Set([-len / 2, len / 2, ...op.flatMap(p => [p.x - p.w / 2, p.x + p.w / 2])])].sort((a, b) => a - b);
    this.at(x, y, z, o.ry || 0, () => { for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 1e-4) continue; const c = (a + b) / 2; let yy = 0; const hs = op.filter(p => c > p.x - p.w / 2 && c < p.x + p.w / 2).sort((p, q) => p.y - q.y); for (const p of hs) { if (p.y > yy + 1e-3) this.box(m, b - a, p.y - yy, t, c, yy, 0, { ...o, ry: 0, v: o.v ?? 0 }); yy = p.y + p.h; } if (yy < h - 1e-3) this.box(m, b - a, h - yy, t, c, yy, 0, { ...o, ry: 0, v: o.v ?? 0 }); } }); return this;
  }
  /** 筒瓦／板瓦坡面：寬 w（x），水平跑長 run（z 由脊向外），升高 rise；sag 下凹、lift 兩端起翹 */
  roof(w, run, rise, x, y, z, o = {}) {
    const pitch = o.pitch || .26, nx = Math.max(2, Math.round(w / pitch)) * 6, nz = o.nz || 9, amp = o.amp ?? .045, sag = o.sag ?? .12, lift = o.lift || 0, P = [], I = [], th = o.th || .1;
    const f = (i, j, off) => { const u = i / nx, v = j / nz, e = Math.pow(Math.abs(u * 2 - 1), 3) * lift, c = Math.cos(u * (nx / 6) * 6.2832); return [(u - .5) * w, -rise * v - Math.sin(v * Math.PI) * sag + e + off * (amp + Math.max(c, -.25) * amp) - (1 - off) * th, v * run]; };
    for (const off of [1, 0]) for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push(...f(i, j, off));
    const S = (nx + 1) * (nz + 1), a = (i, j) => j * (nx + 1) + i;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { I.push(a(i, j), a(i, j + 1), a(i + 1, j), a(i + 1, j), a(i, j + 1), a(i + 1, j + 1)); I.push(S + a(i, j), S + a(i + 1, j), S + a(i, j + 1), S + a(i + 1, j), S + a(i + 1, j + 1), S + a(i, j + 1)); }
    for (let i = 0; i < nx; i++) { I.push(a(i, nz), S + a(i, nz), a(i + 1, nz), a(i + 1, nz), S + a(i, nz), S + a(i + 1, nz)); I.push(a(i, 0), a(i + 1, 0), S + a(i, 0), a(i + 1, 0), S + a(i + 1, 0), S + a(i, 0)); }
    for (let j = 0; j < nz; j++) { I.push(a(0, j), S + a(0, j), a(0, j + 1), a(0, j + 1), S + a(0, j), S + a(0, j + 1)); I.push(a(nx, j), a(nx, j + 1), S + a(nx, j), a(nx, j + 1), S + a(nx, j + 1), S + a(nx, j)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    return this.geo(o.m || 'tile', g, x, y, z, { c: '#6d6a66', ...o });
  }
  /** 雙坡屋頂（脊沿 x） */
  gable(w, d, rise, x, y, z, o = {}) { this.at(x, y, z, o.ry || 0, () => { const p = { ...o, ry: 0 }; this.roof(w, d / 2, rise, 0, rise, 0, p); this.at(0, rise, 0, Math.PI, () => this.roof(w, d / 2, rise, 0, 0, 0, p)); }); return this; }
  /** 屋脊：兩端上翹（燕尾 k>0） */
  ridge(m, w, h, t, x, y, z, o = {}) { const k = o.k || 0, n = 16, a = [], b = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, e = Math.pow(Math.abs(u), 4) * k; a.push([u * (w / 2 + (k ? .35 : 0)), e * 1.0 + h * (1 - Math.pow(Math.abs(u), 6) * (k ? .55 : 0))]); b.unshift([u * w / 2, e * .82]); } return this.ext(m, [...b.reverse(), ...a.reverse()], t, x, y, z, o); }
  /** 茅草錐頂 */
  cone(R, h, x, y, z, o = {}) { const n = o.layers || 5, th = .22; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, r1 = R * (1 - a) + .02, r0 = R * (1 - b) * .98 + (i === n - 1 ? (o.top ?? .02) : 0); this.lathe('thatch', [[Math.max(.001, r0 - .12), h * b - .02], [r0 + .05, h * b + th * .5], [r1 + .06, h * a + .02], [r1 - .02, h * a - .12], [Math.max(.001, r1 - .3), h * a]].reverse().map(p => p), x, y, z, { c: '#b39a68', seg: 34, ...o }); } return this; }
  /** 可動群組：build(kit) 用局部座標 */
  dyn(x, y, z, ry, fn, o = {}) { if (typeof ry === 'function') { o = fn || {}; fn = ry; ry = 0; } const g = new THREE.Group(), k = new Kit(g, this.dynList); k.r = this.r; k.far = this.far; k.shadow = o.shadow ?? true; fn(k, g); k.done(); const M = this.m.clone().multiply(new THREE.Matrix4().makeRotationY(ry || 0).setPosition(x, y, z)); M.decompose(g.position, g.quaternion, g.scale); (o.parent || this.parent).add(g); g.userData.home = g.position.clone(); g.userData.ry = g.rotation.y; return g; }
  /** 遠景：不參與剖切 */
  bg(fn) { const f = this.far; this.far = true; fn(this); this.far = f; return this; }
  world(x, y, z) { return V(x, y, z).applyMatrix4(this.m); }
  done() { const out = []; for (const [n, l] of Object.entries(this.b)) { const g = mergeGeometries(l, false), M = mat(n), h = new THREE.Mesh(g, M); l.forEach(q => q.dispose()); h.castShadow = this.shadow && !M.transparent && !M.isMeshBasicMaterial; h.receiveShadow = !M.isMeshBasicMaterial; if (M.transparent) h.renderOrder = 3; this.parent.add(h); out.push(h); } this.b = {}; return out; }
}
export { section };
