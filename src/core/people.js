import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Kit } from './kit.js';

const M = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84 });
const col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const S = (r, x, y, z, c, sx = 1, sy = 1, sz = 1, s = 12) => { const g = new THREE.SphereGeometry(r, s, Math.max(6, s * .7 | 0)); g.scale(sx, sy, sz); g.translate(x, y, z); return col(g, c); };
const Cy = (a, b, h, x, y, z, c, s = 10) => { const g = new THREE.CylinderGeometry(a, b, h, s); g.translate(x, y - h / 2, z); return col(g, c); };
const Cap = (r0, r1, h, c) => { const g = mergeGeometries([Cy(r0, r1, h, 0, 0, 0, c), S(r0, 0, 0, 0, c, 1, 1, 1, 10), S(r1, 0, -h, 0, c, 1, 1, 1, 10)]); return g; };
const L = (pts, c, sz = 1, seg = 18) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg); g.scale(1, 1, sz); g.computeVertexNormals(); return col(g, c); };
const B = (w, h, d, x, y, z, c, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.translate(x, y, z); return col(g, c); };
const joint = (p, x, y, z, gs) => { const g = new THREE.Group(); g.position.set(x, y, z); if (gs?.length) { const m = new THREE.Mesh(mergeGeometries(gs), M); m.castShadow = m.receiveShadow = true; g.add(m); g.userData.mesh = m; } p.add(g); return g; };

const TONES = { light: '#e3b48f', mid: '#c98f66', tan: '#b07a50', dark: '#8a5a3a' };
let uid = 0;
/** 有關節的人物。o: 服裝與動作設定 */
export class Person {
  constructor(o = {}) {
    this.o = o; this.g = new THREE.Group(); this.id = uid++; const k = TONES[o.skin] || o.skin || TONES.mid, top = o.top || '#8b6f4e', bot = o.bot || '#5b4a3a', hair = o.hair || '#241a14', long = o.sleeve !== 'short' && o.sleeve !== 'none', fem = o.fem, belt = o.belt, space = o.space;
    const w = (o.fat || 1) * (fem ? .92 : 1), body = this.body = joint(this.g, 0, .92, 0), hip = o.skirt ? o.skirt : 0;
    // 軀幹
    const T = [L([[.001, -.07], [.13 * w, -.06], [.158 * w, 0], [.142 * w, .12], [.15 * w, .24], [.178 * w, .36], [.165 * w, .43], [.09, .49], [.055, .52], [.001, .525]], top, .66), Cy(.052, .058, .1, 0, .58, 0, k)];
    if (fem) T.push(S(.062, -.07, .32, .07, top), S(.062, .07, .32, .07, top)); if (belt) T.push(L([[.15 * w, .02], [.165 * w, .03], [.165 * w, .09], [.15 * w, .1]], belt, .68));
    if (o.collar) T.push(L([[.06, .47], [.1, .455], [.09, .51], [.058, .54]], o.collar, .8)); if (o.lapel) T.push(B(.035, .3, .01, -.045, .3, .121, o.lapel, -.1), B(.035, .3, .01, .045, .3, .121, o.lapel, -.1)); if (o.apron) T.push(B(.23, .34, .012, 0, .14, .118, o.apron), B(.27, .05, .2, 0, .06, 0, o.apron));
    if (o.fur) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; T.push(S(.035, Math.sin(a) * .165, .44 + (i % 2) * .02, Math.cos(a) * .115, o.fur, 1, 1.2, 1, 6)); } if (o.sash) T.push(((g) => { g.rotateZ(.62); g.translate(0, .24, 0); return g; })(L([[.175 * w, -.03], [.187 * w, 0], [.175 * w, .05]], o.sash, .7))); if (space) T.push(B(.34, .5, .16, 0, .22, -.17, '#e8e8e4'), B(.2, .13, .05, 0, .27, .13, '#cfd4d8'), B(.05, .03, .02, -.05, .29, .16, '#c8371f'), B(.05, .03, .02, .05, .29, .16, '#2f6f8f'));
    this.torso = joint(body, 0, 0, 0, T);
    if (hip) { const ln = .84 * hip, f = o.flare || .1; this.skirt = joint(body, 0, 0, 0, [L([[.001, .05], [.15 * w, .04], [.172 * w, -.06], [.172 * w + f * .55, -ln * .55], [.17 * w + f, -ln], [.15 * w + f, -ln + .005], [.1, -.1]].reverse(), o.skirtC || top, .8, 22), ...(o.hem ? [L([[.172 * w + f, -ln + .07], [.183 * w + f, -ln + .06], [.183 * w + f, -ln + .01], [.17 * w + f, -ln]].reverse(), o.hem, .8, 22)] : [])]); }
    // 頭
    const h = [S(.098, 0, .11, 0, k, .92, 1.16, 1, 18), S(.05, 0, .035, .04, k, 1.1, .8, 1), S(.017, 0, .098, .1, k, .9, 1.2, 1.1, 8), S(.02, -.092, .1, 0, k, .5, 1.2, .9, 8), S(.02, .092, .1, 0, k, .5, 1.2, .9, 8), B(.036, .007, .008, 0, .055, .092, '#9a4b42')];
    for (const s of [-1, 1]) h.push(S(.0135, s * .034, .122, .087, '#f4f0ea', 1.25, .85, .6, 8), S(.0082, s * .034, .122, .0945, '#22160f', 1, 1.1, .6, 8), B(.034, .006, .01, s * .035, .146, .091, hair));
    const hs = o.hs || 'short'; if (hs !== 'bald') { const g = new THREE.SphereGeometry(.106, 18, 12, 0, 6.283, 0, hs === 'queue' ? 1.45 : 1.72); g.rotateX(-.5); g.scale(.95, 1.12, 1.04); g.translate(0, .125, -.006); h.push(col(g, hair)); if (hs === 'long') h.push(S(.1, 0, .03, -.05, hair, .95, 1.6, .6)); if (hs === 'bun') h.push(S(.048, 0, .2, -.075, hair)); if (hs === 'top') h.push(S(.034, 0, .265, -.01, hair, 1, 1.2, 1)); if (hs === 'pony' || hs === 'queue') h.push(Cap(.02, .012, hs === 'queue' ? .5 : .26, hair).translate(0, .1, -.12)); if (hs === 'twin') h.push(Cap(.022, .014, .24, hair).translate(-.1, .08, -.03), Cap(.022, .014, .24, hair).translate(.1, .08, -.03)); if (hs === 'wild') for (let i = 0; i < 16; i++) { const a = i / 16 * 4.4 + .94; h.push(S(.036, Math.sin(a) * .085, .07 + (i % 3) * .05, Math.cos(a) * .09, hair, 1, 1.4, 1, 6)); } }
    if (o.beard) h.push(S(.062, 0, .03, .048, o.beard === true ? hair : o.beard, 1.05, 1.15, .72, 10));
    const ht = o.hatC; ({ straw: () => h.push(L([[.3, .13], [.17, .2], [.02, .3], [.001, .3]], ht || '#d3b56f', 1, 22), L([[.001, .285], [.16, .185], [.3, .12]], '#a98a4c', 1, 22)), cap: () => h.push(L([[.001, .1], [.112, .15], [.118, .2], [.09, .25], [.001, .265]], ht || '#3a3b40', 1.05), B(.13, .012, .09, 0, .165, .12, ht || '#3a3b40')), bowler: () => h.push(L([[.17, .165], [.165, .18], [.108, .185], [.104, .25], [.06, .292], [.001, .3]], ht || '#1f1d1d', 1.08)), hood: () => h.push(((g) => { g.rotateX(-.75); g.translate(0, .11, -.012); return col(g, ht || top); })(new THREE.SphereGeometry(.13, 18, 12, 0, 6.283, 0, 2.05))), wrap: () => h.push(L([[.107, .14], [.12, .17], [.112, .22], [.07, .255], [.001, .262]], ht || '#8c2f2a', 1.05), S(.03, -.09, .19, -.06, ht || '#8c2f2a')), pointed: () => h.push(L([[.13, .15], [.135, .19], [.1, .21], [.05, .28], [.012, .35], [.001, .352]], ht || '#2f5b8a', 1.05), L([[.105, .13], [.137, .14], [.137, .19], [.1, .195]], '#5b3b22', 1.05)), hard: () => h.push(L([[.15, .16], [.118, .175], [.112, .23], [.07, .275], [.001, .285]], ht || '#f0b62c', 1.1)), gua: () => h.push(L([[.107, .16], [.11, .19], [.08, .245], [.001, .262]], ht || '#22242c', 1.03), S(.014, 0, .27, 0, '#a83226')), bonnet: () => h.push(((g) => { g.rotateX(-.62); g.translate(0, .115, -.008); return col(g, ht || '#efe8da'); })(new THREE.SphereGeometry(.119, 18, 12, 0, 6.283, 0, 1.75))), crown: () => { h.push(L([[.106, .15], [.115, .16], [.115, .2], [.1, .21]], ht || '#a8322a', 1.05)); for (let i = 0; i < 9; i++) { const a = (i - 4) * .3; h.push(S(.014, Math.sin(a) * .118, .18, Math.cos(a) * .122, i % 2 ? '#f4efe2' : '#e2a72e', 1, 1.5, .6, 6)); } h.push(S(.014, .05, .27, .06, '#d8d0bd', .7, 4, .7, 6)); }, band: () => h.push(L([[.102, .14], [.112, .145], [.112, .165], [.102, .17]], ht || '#6b3b20', 1.05)) })[o.hat]?.();
    this.head = joint(body, 0, .54, 0, h);
    if (space && o.helmet !== false) { const v = new THREE.Mesh(new THREE.SphereGeometry(.175, 24, 18), new THREE.MeshStandardMaterial({ color: '#cfe4ee', transparent: true, opacity: .22, roughness: .05, metalness: .1, depthWrite: false })); v.position.y = .12; this.head.add(v); const r = new THREE.Mesh(new THREE.TorusGeometry(.13, .022, 8, 22), M.clone()); r.material.vertexColors = false; r.material.color.set('#b8bdc2'); r.rotation.x = 1.57; r.position.y = -.025; this.head.add(r); }
    // 四肢
    const sl = long ? top : k, fs = o.sleeve === 'wide' ? .062 : .037, sh = o.shoe || '#4a3526', lg = o.legs || (hip > .5 ? (o.skirtC || top) : bot), f = space ? 1.35 : 1; this.ar = []; this.fa = []; this.th = []; this.kn = [];
    for (const s of [-1, 1]) {
      const a = joint(body, s * .185 * w, .425, 0, [Cap(.049 * f, .04 * f, .27, o.sleeve === 'none' ? k : top)]); a.userData.s = s; const e = joint(a, 0, -.27, 0, [Cap(.038 * f, fs * f, .2, sl), Cy(.024, .022, .05, 0, -.2, 0, k), S(.036, 0, -.27, .004, space ? '#8d9398' : k, .72, 1.25, .95, 10), S(.013, -s * .024, -.255, .024, space ? '#8d9398' : k, 1, 2, 1, 6)]); this.ar.push(a); this.fa.push(e); const hd = new THREE.Group(); hd.position.set(0, -.28, .01); e.add(hd); e.userData.hand = hd;
      const t = joint(body, s * .083, -.03, 0, [Cap(.076 * w * f, .054 * f, .41, o.bare ? k : lg)]), n = joint(t, 0, -.41, 0, [Cap(.052 * f, .036 * f, .37, o.bareLeg ? k : lg), S(.05, 0, -.425, .045, o.barefoot ? k : sh, .86, .62, 1.9, 10)]); this.th.push(t); this.kn.push(n);
    }
    this.g.scale.setScalar(o.s || 1); this.act = o.act || 'idle'; this.ph = this.id * 1.7; this.base = { x: 0, y: 0, z: 0, ry: 0 }; this.seg = 0; this.wait = 0; this.talk = 0;
  }
  hold(fn, side = 1, rx = 0, ry = 0, rz = 0) { const k = new Kit(this.fa[side].userData.hand); fn(k); k.done(); this.fa[side].userData.hand.rotation.set(rx, ry, rz); return this; }
  place(x, y, z, ry = 0) { this.base = { x, y, z, ry }; this.g.position.set(x, y, z); this.g.rotation.y = ry; return this; }
  wave() { this.talk = 4.5; }
  update(t, dt, W, cam) {
    const T = t + this.ph, b = this.body, [aL, aR] = this.ar, [fL, fR] = this.fa, [tL, tR] = this.th, [kL, kR] = this.kn, s = Math.sin, o = this.o; let y = .92, P = { bx: 0, bz: 0, by: 0, hx: 0, hy: 0, aL: [0, .1], aR: [0, .1], fL: -.12, fR: -.12, tL: 0, tR: 0, kL: 0, kR: 0, tz: 0 };
    let act = this.act; const talking = this.talk > 0; if (talking) this.talk -= dt; const br = s(T * 1.6) * .012;
    if (act === 'walk') {
      const p = o.path, n = p.length, i = this.seg % n, q = p[(i + 1) % n], a = p[i], X = this.g.position; let dx = q[0] - X.x, dz = q[1] - X.z, d = Math.hypot(dx, dz), v = o.speed || .75;
      if (this.wait > 0 || talking) { this.wait -= dt; act = 'idle'; } else if (d < .08) { this.seg = (i + 1) % n; this.wait = q[2] || 0; act = 'idle'; } else { X.x += dx / d * v * dt; X.z += dz / d * v * dt; const r = Math.atan2(dx, dz); let dr = r - this.g.rotation.y; dr = Math.atan2(s(dr), Math.cos(dr)); this.g.rotation.y += dr * Math.min(1, dt * 6); X.y = o.y ?? W.height(X.x, X.z); }
      if (act === 'walk') { const w = s(T * v * 7.2), am = Math.min(.55, .62 * v); P.tL = w * am; P.tR = -w * am; P.kL = Math.max(0, -Math.cos(T * v * 7.2)) * am * 1.35; P.kR = Math.max(0, Math.cos(T * v * 7.2)) * am * 1.35; P.aL[0] = -w * am * .8; P.aR[0] = w * am * .8; P.fL = P.fR = -.3; y += Math.abs(s(T * v * 7.2)) * .018 - .02; P.bx = .04; if (o.carry === 'pole') { P.aR = [-1.9, .35]; P.fR = -1.5; } if (o.carry === 'front') { P.aL = [-.7, .05]; P.aR = [-.7, .05]; P.fL = P.fR = -1; } if (o.carry === 'head') { P.aR = [-2.7, .25]; P.fR = -.5; } }
    }
    const k = s(T * (o.rate || 3.2)), k2 = Math.cos(T * (o.rate || 3.2));
    ({
      idle: () => { P.hy = s(T * .4) * .35; P.bz = s(T * .5) * .015; P.fL = P.fR = -.28; P.aL[0] = s(T * .6) * .05; },
      sit: () => { y = (o.seat ?? .46) + .06; P.tL = P.tR = -1.5; P.kL = P.kR = 1.5; P.aL = [-.55, .08]; P.aR = [-.55, .08]; P.fL = P.fR = -.85; P.hy = s(T * .45) * .3; },
      ground: () => { y = .13; P.tL = P.tR = -1.45; P.tz = .62; P.kL = P.kR = 2.35; P.aL = [-.5, .15]; P.aR = [-.5, .15]; P.fL = P.fR = -.75; P.hy = s(T * .4) * .3; P.bx = .1; },
      knap: () => { y = .13; P.tL = P.tR = -1.45; P.tz = .62; P.kL = P.kR = 2.35; P.aL = [-.65, .1]; P.fL = -1.1; P.aR = [-.85 + Math.max(0, k) * -.5, .05]; P.fR = -1.1 - Math.max(0, k) * .5; P.bx = .28; P.hx = .3; },
      kneel: () => { y = .5; P.tL = P.tR = .06; P.kL = P.kR = 1.55; P.bx = .45 + k * .1; P.aL = [-1 + k * .22, .05]; P.aR = [-1 + k * .22, .05]; P.fL = P.fR = -.5 - k * .25; P.hx = .15; },
      stir: () => { P.bx = .22; P.aR = [-.9 + k * .14, .06 + k2 * .16]; P.fR = -.75; P.aL = [-.35, .25]; P.fL = -.9; P.hx = .3; },
      work: () => { P.bx = .16; P.aL = [-.75 + k * .16, .05]; P.aR = [-.75 - k * .16, .05]; P.fL = -.95 - k * .15; P.fR = -.95 + k * .15; P.hx = .32; },
      sitwork: () => { y = (o.seat ?? .46) + .06; P.tL = P.tR = -1.5; P.kL = P.kR = 1.5; P.bx = .12; P.aL = [-.68 + k * .12, .05]; P.aR = [-.68 - k * .12, .05]; P.fL = -.9 - k * .12; P.fR = -.9 + k * .12; P.hx = .28; },
      type: () => { y = (o.seat ?? .46) + .06; P.tL = P.tR = -1.5; P.kL = P.kR = 1.5; P.aL = [-.62 + s(T * 9) * .02, .02]; P.aR = [-.62 + s(T * 11) * .02, .02]; P.fL = -.95 + s(T * 13) * .03; P.fR = -.95 + s(T * 12) * .03; P.hx = .1; },
      hammer: () => { P.bx = .2; P.aR = [-1.25 - Math.max(0, k) * .9, .05]; P.fR = -.6 - Math.max(0, k) * .7; P.aL = [-.8, .08]; P.fL = -.6; P.hx = .3; },
      hoe: () => { const u = Math.max(0, k); P.bx = .55 - u * .45; P.aL = P.aR = [-1.1 - u * 1.1, .02]; P.aL = [-1 - u * 1.1, -.05]; P.fL = P.fR = -.35 - u * .35; P.tL = -.3; P.tR = .2; P.kL = .3; },
      sweep: () => { P.bx = .22; P.by = k * .35; P.aL = [-.95, .1]; P.aR = [-.6, .1]; P.fL = -.6; P.fR = -.7; P.hx = .3; },
      wash: () => { y = .42; P.tL = P.tR = -1.75; P.kL = P.kR = 2.2; P.bx = .5; P.aL = [-.95 + k * .2, .05]; P.aR = [-.95 + k * .2, .05]; P.fL = P.fR = -.3 - k * .2; P.hx = .2; },
      paint: () => { P.aR = [-1.75 + k * .18, .1 + k2 * .15]; P.fR = -.35; P.aL = [-.5, .1]; P.fL = -1.2; P.hx = -.12; },
      phone: () => { P.aR = [-.6, .05]; P.fR = -1.55; P.aL = [-.5, .05]; P.fL = -1.4; P.hx = .42; },
      point: () => { P.aR = [-1.45 + k * .05, .3]; P.fR = -.1; P.aL = [-.2, .1]; P.hy = -.2; },
      pull: () => { P.bx = -.05 + k * .12; P.aL = [-1.5 + k * .4, 0]; P.aR = [-1.3 - k * .4, 0]; P.fL = -.5 - k * .4; P.fR = -.5 + k * .4; P.tR = .2; P.tL = -.15; },
      run: () => { const w = s(T * 9), c = Math.cos(T * 9); y += Math.abs(w) * .04; P.tL = w * .75 - .15; P.tR = -w * .75 - .15; P.kL = Math.max(0, -c) * 1.4 + .15; P.kR = Math.max(0, c) * 1.4 + .15; P.aL = [-w * .7, .1]; P.aR = [w * .7, .1]; P.fL = P.fR = -1.45; P.bx = .1; },
      sleep: () => { P.lie = 1; P.tL = -.1; P.kL = .25; P.aL = [-.25, .1]; P.fL = P.fR = -.5; },
      float: () => { P.bx = .16; P.tL = -.5 + s(T * .7) * .08; P.tR = -.38 + s(T * .6) * .08; P.kL = .75; P.kR = .62; P.aL = [-.75 + s(T * .8) * .1, .3]; P.aR = [-.75 - s(T * .9) * .1, .3]; P.fL = P.fR = -.7; P.fl = 1; },
      floatwork: () => { P.bx = .12; P.tL = -.45; P.tR = -.38; P.kL = .75; P.kR = .62; P.aL = [-1.1 + s(T * 2) * .1, .06]; P.aR = [-1.1 - s(T * 2.3) * .1, .06]; P.fL = P.fR = -.55; P.fl = .4; P.hx = .1; },
      bounce: () => { y += Math.abs(k) * .16; P.aL = [-2.4, .3]; P.aR = [-2.4, .3]; P.tL = -Math.abs(k) * .2; },
      pray: () => { P.aL = [-.8, -.2]; P.aR = [-.8, -.2]; P.fL = P.fR = -1.15; P.bx = .1 + Math.max(0, s(T * .8)) * .35; P.hx = .1; },
    })[act]?.();
    if (talking) { P.aR = [-2.5, .35]; P.fR = -.5 + s(t * 11) * .35; P.bx *= .3; P.hx = -.05; const c = cam.position; if (!P.lie) { let a = Math.atan2(c.x - this.g.position.x, c.z - this.g.position.z) - this.g.rotation.y; a = Math.atan2(s(a), Math.cos(a)); if (act === 'idle' || act === 'walk') this.g.rotation.y += a * Math.min(1, dt * 4); else P.hy = Math.max(-1.1, Math.min(1.1, a)); } }
    else if (this.act !== 'walk') { let a = this.base.ry - this.g.rotation.y; a = Math.atan2(s(a), Math.cos(a)); this.g.rotation.y += a * Math.min(1, dt * 3); }
    const e = Math.min(1, dt * 9), L1 = (g, a, v) => { g.rotation[a] += (v - g.rotation[a]) * e; };
    if (P.lie) { this.g.rotation.order = 'YXZ'; this.g.rotation.x = -1.57; b.position.y = .92; b.position.z = .12; } else { b.position.y += (y - b.position.y) * e; if (P.fl) this.g.position.set(this.base.x + s(T * .3) * .12 * P.fl, this.base.y + s(T * .43) * .1 * P.fl, this.base.z + Math.cos(T * .37) * .08 * P.fl); }
    L1(b, 'x', P.bx); L1(b, 'y', P.by); L1(b, 'z', P.bz); this.torso.scale.set(1 + br, 1, 1 + br * 2); L1(this.head, 'x', P.hx - P.bx * .4); L1(this.head, 'y', P.hy);
    L1(aL, 'x', P.aL[0]); L1(aL, 'z', -P.aL[1]); L1(aR, 'x', P.aR[0]); L1(aR, 'z', P.aR[1]); L1(fL, 'x', P.fL); L1(fR, 'x', P.fR); L1(tL, 'x', P.tL); L1(tR, 'x', P.tR); L1(tL, 'z', -P.tz); L1(tR, 'z', P.tz); L1(kL, 'x', P.kL); L1(kR, 'x', P.kR);
    if (this.skirt) { const low = y < .75 || P.lie || P.fl; this.skirt.visible = !(low && o.skirt > .35 && !P.lie); }
  }
}

/** 四足動物與禽類 */
const ANI = {
  mammoth: { h: 2.1, l: 2.5, r: .85, c: '#4d3524', leg: .2, head: .52, nk: .3, tusk: 1, trunk: 1, shag: 1 }, horse: { h: 1.05, l: 1.25, r: .3, c: '#7a4a2a', leg: .065, head: .16, nk: .62, mane: '#2a1a10', long: 1 }, cow: { h: .85, l: 1.35, r: .36, c: '#8a5a34', leg: .075, head: .2, nk: .3, horn: .24, long: .7 }, buffalo: { h: .82, l: 1.45, r: .42, c: '#4a453f', leg: .09, head: .22, nk: .28, horn: .5, long: .7 }, sheep: { h: .45, l: .62, r: .24, c: '#e8e0cd', leg: .032, head: .11, nk: .2, hc: '#3c3029', wool: 1 }, goat: { h: .48, l: .6, r: .17, c: '#9c7a55', leg: .03, head: .1, nk: .26, horn: .16, long: .6 }, pig: { h: .32, l: .7, r: .22, c: '#5a4a44', leg: .042, head: .15, nk: .1, long: .5 }, dog: { h: .38, l: .5, r: .12, c: '#b08850', leg: .027, head: .09, nk: .16, long: .7, tailUp: 1 }, cat: { h: .2, l: .3, r: .07, c: '#b98a55', leg: .017, head: .06, nk: .08, tailUp: 1 }, camel: { h: 1.25, l: 1.3, r: .36, c: '#b08a58', leg: .07, head: .16, nk: .8, hump: 1, long: 1 },
};
export class Animal {
  constructor(type, o = {}) {
    this.o = o; this.type = type; this.g = new THREE.Group(); this.ph = uid++ * 2.3; this.seg = 0; this.wait = 0; this.talk = 0; this.base = {}; if (type === 'hen') return this.hen(o);
    const a = { ...ANI[type], ...o }, c = a.c, b = this.body = joint(this.g, 0, a.h + a.r * .8, 0, (() => { const l = a.l, r = a.r, g = [S(r, 0, 0, l * .32, c, .95, 1.02, 1.05, 16), S(r * .96, 0, .02, -l * .3, c, .98, 1, 1.05, 16)]; const m = new THREE.CylinderGeometry(r * .95, r * .92, l * .64, 16); m.rotateX(1.57); g.push(col(m, c)); if (a.shag) for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, z = (i / 70 - .5) * l * 1.3; g.push(S(.2, s * r * .78, -r * (.35 + (i % 5) * .14), z, i % 3 ? '#3d291b' : '#5a3e29', .5, 1.9, .8, 6)); } if (a.wool) for (let i = 0; i < 46; i++) { const u = i * 2.4, v = (i / 46 - .5) * l * 1.25; g.push(S(.075, Math.sin(u) * r * .86, Math.cos(u) * r * .86, v, c, 1, 1, 1, 6)); } if (a.hump) g.push(S(.22, 0, r * .95, .28, '#8d6a3e', .8, 1.3, 1, 10), S(.22, 0, r * .95, -.32, '#8d6a3e', .8, 1.3, 1, 10)); if (a.shag) g.push(S(.55, 0, r * .72, l * .24, c, .9, .8, 1, 10)); return g; })());
    this.leg = []; for (const [x, z] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) this.leg.push(joint(b, x * a.r * .58, -a.r * .5, z * a.l * .37, [Cap(a.leg * 1.5, a.leg, (a.h + a.r * .3) * .96, c), Cy(a.leg * 1.12, a.leg * 1.3, a.leg * 1.4, 0, -(a.h + a.r * .3) + a.leg * 1.2, 0, '#2a211a')]));
    const nk = this.neck = joint(b, 0, a.r * .45, a.l * .44, (() => { const g = Cap(a.r * .62, a.head * .72, a.nk, c); g.rotateX(3.1416 - .75); return a.mane ? [g, ...[...Array(9)].map((_, i) => S(.06, 0, i * .075 + .02, i * .066 - .06, a.mane, .5, 1.6, 1, 6))] : [g]; })()); const hd = a.head, hc = a.hc || c, L0 = a.long || .35;
    this.head = joint(nk, 0, a.nk * .73, a.nk * .68 + hd * .3, [S(hd, 0, 0, 0, hc, .85, 1.05, 1, 14), S(hd * .66, 0, -hd * (.35 + L0 * .25), hd * (.6 + L0 * .7), hc, .85, .85, 1.1 + L0 * .5, 12), ...[-1, 1].flatMap(s => [S(hd * .12, s * hd * .72, hd * .25, hd * .5, '#120c08', 1, 1, 1, 6), S(hd * .3, s * hd * (a.trunk ? 1.05 : .8), hd * (a.trunk ? .1 : .75), -hd * .2, hc, a.trunk ? .4 : .6, 1.3, .8, 8)])]);
    if (a.trunk) { this.head.children[0].geometry.dispose; const k = new Kit(this.head); k.tube('hide', [[0, -.2, .4], [0, -.7, .75], [0, -1.35, .78], [0, -1.8, .95]], .13, { c }); for (const s of [-1, 1]) k.tube('bone', [[s * .24, -.35, .35], [s * .5, -1.05, .95], [s * .62, -1.05, 1.75], [s * .25, -.5, 2.1]], .065, { c: '#efe6cf' }); k.sph('hide', .36, 0, .38, -.1, { c: '#3d291b' }); k.done(); }
    if (a.horn) { const k = new Kit(this.head); for (const s of [-1, 1]) k.tube('bone', type === 'buffalo' ? [[s * .12, .14, 0], [s * .34, .16, -.14], [s * .46, .26, -.42]] : [[s * .1, .12, 0], [s * .1 + s * a.horn * .7, .16, 0], [s * .1 + s * a.horn * .8, .14 + a.horn * .8, .02]], hd * .13, { c: '#57493a', r2: .01 }); k.done(); }
    this.tail = joint(b, 0, a.r * .4, -a.l * .5 - a.r * .3, [Cap(a.leg * .55, a.leg * .3, a.r * 1.5, c), S(a.leg * .8, 0, -a.r * 1.5, 0, a.mane || c, 1, 2, 1, 6)]); if (a.tailUp) this.tail.rotation.x = 2.2; this.g.scale.setScalar(o.s || 1);
  }
  hen(o) { const c = o.c || '#a8622e', b = this.body = joint(this.g, 0, .2, 0, [S(.1, 0, 0, 0, c, .85, .95, 1.3), S(.07, 0, .07, -.13, '#33241a', .5, 1.5, 1), S(.05, -.07, .01, -.01, c, .4, .8, 1.5), S(.05, .07, .01, -.01, c, .4, .8, 1.5)]); this.neck = joint(b, 0, .06, .09, [Cap(.035, .028, .08, c).rotateX(2.8), S(.036, 0, .1, .04, c), S(.012, 0, .095, .08, '#e0a33a', .8, .8, 2), S(.02, 0, .135, .04, '#c22c1f', .4, 1.1, 1.3), S(.014, 0, .068, .068, '#c22c1f', .6, 1.4, .8)]); this.head = new THREE.Group(); this.tail = new THREE.Group(); this.leg = [-1, 1].map(s => joint(b, s * .04, -.08, 0, [Cy(.009, .009, .12, 0, 0, 0, '#d59a35', 6), B(.05, .008, .06, 0, -.12, .015, '#d59a35')])); this.isHen = true; return this; }
  place(x, y, z, ry = 0) { this.base = { x, y, z, ry }; this.g.position.set(x, y, z); this.g.rotation.y = ry; return this; }
  wave() { this.talk = 3; }
  update(t, dt, W) {
    const T = t + this.ph, X = this.g.position, o = this.o, v = o.speed || .4; let w = false; if (this.talk > 0) this.talk -= dt;
    if (o.path && this.wait <= 0 && this.talk <= 0) { const n = o.path.length, q = o.path[(this.seg + 1) % n], dx = q[0] - X.x, dz = q[1] - X.z, d = Math.hypot(dx, dz); if (d < .15) { this.seg = (this.seg + 1) % n; this.wait = q[2] || 0; } else { X.x += dx / d * v * dt; X.z += dz / d * v * dt; let r = Math.atan2(dx, dz) - this.g.rotation.y; r = Math.atan2(Math.sin(r), Math.cos(r)); this.g.rotation.y += r * Math.min(1, dt * 2.5); X.y = o.y ?? W.height(X.x, X.z); w = true; } } else this.wait -= dt;
    const f = (this.isHen ? 16 : 4.2 / Math.pow(ANI[this.type]?.h || .4, .5)) * (this.isHen ? 1 : Math.min(2, .5 + v)), a = w ? .36 : 0; this.leg.forEach((l, i) => l.rotation.x += (Math.sin(T * f + (this.isHen ? i * 3.14 : [0, 3.14, 3.14, 0][i])) * a - l.rotation.x) * Math.min(1, dt * 10));
    const g = !w && Math.sin(T * .35) > -.1 && this.talk <= 0; const down = this.isHen ? .9 + Math.max(0, Math.sin(T * 9)) * .5 : o.graze === false ? .05 : ANI[this.type].nk > .5 ? 1.35 : .8; this.neck.rotation.x += ((g ? down : this.talk > 0 ? -.3 : Math.sin(T * .9) * .05) - this.neck.rotation.x) * Math.min(1, dt * (this.isHen ? 12 : 1.8)); this.head.rotation.y = Math.sin(T * .6) * .15; this.tail.rotation.z = Math.sin(T * 2.2) * .3;
  }
}
