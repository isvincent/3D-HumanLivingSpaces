import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { gsap } from 'gsap';
import { section, setSection, setBump } from './materials.js';
import { clamp, lerp, smooth } from './rng.js';

const SKY = {
  earth: { top: '#3f78b8', hor: '#c9dbe2', dusk: '#e8955c', nTop: '#070d1d', nHor: '#1b2a40', cloud: .5, stars: 1, sun: '#fff1d8', sunI: 3.4, hemi: 1.05, gnd: '#7d7458' },
  mars: { top: '#a98a72', hor: '#e2c3a0', dusk: '#8fb0cf', nTop: '#0b0708', nHor: '#2a1a16', cloud: 0, stars: 1, sun: '#ffe9d2', sunI: 2.7, hemi: .9, gnd: '#8f6a52' },
  space: { top: '#010206', hor: '#010206', dusk: '#010206', nTop: '#010206', nHor: '#010206', cloud: 0, stars: 2, sun: '#ffffff', sunI: 3.6, hemi: .55, gnd: '#4f78a8' },
};
const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, uT: { value: 0 }, cloud: { value: .5 }, stars: { value: 0 }, day: { value: 1 }, glowI: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader: `varying vec3 d;uniform vec3 top,hor,glow,sun;uniform float uT,cloud,stars,day,glowI;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.62));
  float s=max(dot(v,sun),0.);c+=glow*glowI*(pow(s,4.)*.55+pow(max(1.-y*2.2,0.),2.)*.35*(s*.7+.3));
  if(cloud>0.&&v.y>.01){vec2 p=v.xz/(v.y+.16)*1.15+uT*.004;float f=smoothstep(.62-cloud*.2,.86,fb(p)+.08);vec3 cc=mix(hor*.9+.04,vec3(1.)*(.12+.92*day),.62)+glow*glowI*.3;c=mix(c,cc,f*smoothstep(.01,.2,v.y)*.82);}
  if(stars>0.){vec3 g=floor(v*190.);float r=fract(sin(dot(g,vec3(12.98,78.23,37.71)))*43758.54);vec3 q=fract(v*190.)-.5;float st=step(.9965,r)*smoothstep(.42,.0,length(q));c+=st*stars*(.5+.5*sin(uT*2.+r*900.))*vec3(.9,.95,1.);}
  c+=vec3(1.,.93,.8)*(smoothstep(.99955,.9998,s)*6.+pow(s,900.)*.8)*step(.02,day+stars*.5)*step(-.05,sun.y);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` });

export class Stage extends EventTarget {
  constructor(el) {
    super(); this.el = el; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true;
    el.appendChild(r.domElement); r.domElement.tabIndex = 0; r.domElement.setAttribute('aria-label', '3D 場景。拖曳旋轉、滾輪縮放、方向鍵平移');
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(46, 1, .1, 2600); this.camera.position.set(30, 20, 40);
    const c = this.controls = new OrbitControls(this.camera, r.domElement); c.enableDamping = true; c.dampingFactor = .08; c.maxPolarAngle = 1.53; c.minDistance = .6; c.maxDistance = 160; c.zoomToCursor = false; c.rotateSpeed = .75; c.addEventListener('start', () => { gsap.killTweensOf(this.fl || {}); this.flying = false; this.dispatchEvent(new Event('grab')); });
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .035; this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight('#dfeaf2', '#7d7458', 1); this.scene.add(this.hemi);
    this.skyM = skyMat(); this.sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 40, 24), this.skyM); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(this.sky.geometry, this.skyM)); this.pmrem = new THREE.PMREMGenerator(r);
    this.scene.fog = new THREE.Fog('#ccc', 60, 400); this.hour = 10; this.time = 0; this.frame = 0; this.paused = false; this.keys = new Set(); this.quality = 'mid'; this.ins = { l: 0, r: 0, t: 0, b: 0 }; this.clock = performance.now(); this.fps = 60; this.uT = this.skyM.uniforms.uT;
    addEventListener('resize', () => this.resize()); new ResizeObserver(() => this.resize()).observe(el);
    const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
    addEventListener('keydown', e => { if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if ('wasdqe'.includes(k) || (k.startsWith('arrow') && document.activeElement === r.domElement)) { this.keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); this.dispatchEvent(new Event('grab')); } }); addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase())); addEventListener('blur', () => this.keys.clear());
    this.resize(); r.setAnimationLoop(() => this.tick());
  }
  setInsets(i) { Object.assign(this.ins, i); this.resize(); }
  resize() {
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1, d = devicePixelRatio || 1, q = this.quality; this.w = w; this.h = h;
    this.renderer.setPixelRatio(q === 'low' ? Math.min(d, 1) * .8 : q === 'mid' ? Math.min(d, 1.25) : Math.min(d, 1.75)); this.renderer.setSize(w, h);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio()); this.composer?.setSize(w, h);
    const i = this.ins, vw = w - i.l - i.r, vh = h - i.t - i.b; this.camera.aspect = w / h; this.camera.fov = clamp(46 * (vw / vh < 1 ? Math.min(1.45, 1 / Math.sqrt(vw / vh)) : 1) * Math.min(1.25, h / vh), 30, 74);
    this.camera.setViewOffset(w, h, -(i.l - i.r) / 2, -(i.t - i.b) / 2, w, h);
  }
  setQuality(q) {
    this.quality = q; const s = q === 'low' ? 1024 : 2048; if (this.sun.shadow.mapSize.x !== s) { this.sun.shadow.mapSize.set(s, s); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    setBump(q !== 'low');
    if (q === 'high' && !this.composer) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }); const c = this.composer = new EffectComposer(this.renderer, rt);
      c.addPass(this.rp = new RenderPass(this.scene, this.camera)); const g = this.gtao = new GTAOPass(this.scene, this.camera, this.w, this.h); g.blendIntensity = .9; g.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 10 }); c.addPass(g);
      c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), .22, .5, .92)); c.addPass(new OutputPass());
    }
    this.world?.setDetail?.(q); this.resize(); this.renderer.shadowMap.needsUpdate = true;
  }
  /** 時刻 0–24 → 日照、天空、霧 */
  setHour(h, force) {
    this.hour = h; const W = this.world?.env || {}, S = { ...SKY[W.sky || 'earth'], ...(W.colors || {}) }, U = this.skyM.uniforms, space = W.sky === 'space';
    const a = (h - 6) / 12 * Math.PI, el = Math.sin(a) * (W.maxEl || 1.05), az = (W.az ?? .6) + Math.cos(a) * 1.35; const dir = space ? new THREE.Vector3(.5, .55, .6).normalize() : new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const day = space ? 1 : smooth(-.12, .28, dir.y), dusk = space ? 0 : smooth(-.22, .05, dir.y) * (1 - smooth(.1, .5, dir.y)); this.day = day; this.dusk = dusk; U.sun.value.copy(dir);
    const c = (n, d, o) => o.copy(new THREE.Color(n)).lerp(new THREE.Color(d), day); c(S.nTop, S.top, U.top.value); c(S.nHor, S.hor, U.hor.value); U.glow.value.set(S.dusk); U.glowI.value = dusk; U.cloud.value = S.cloud; U.stars.value = S.stars * (space ? 1 : 1 - smooth(-.05, .12, dir.y)); U.day.value = day;
    const night = !space && dir.y < -.02, L = night ? new THREE.Vector3(-.45, .75, .5).normalize() : dir, R = W.radius || 26; this.sunDir = L; this.sun.position.copy(L).multiplyScalar(R * 3).add(this.sun.target.position); this.sun.color.set(night ? '#8fa9d6' : S.sun).lerp(new THREE.Color(S.dusk), dusk * .6 * (night ? 0 : 1)); this.sun.intensity = night ? .5 : S.sunI * smooth(-.03, .22, space ? 1 : dir.y);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = R * .5; sc.far = R * 6; sc.updateProjectionMatrix();
    this.hemi.color.copy(U.top.value).lerp(U.hor.value, .8).lerp(new THREE.Color('#fff0dc'), .3 * day); this.hemi.groundColor.set(S.gnd).multiplyScalar(lerp(.35, 1, day)); this.hemi.intensity = lerp(.95, S.hemi, day) * (W.hemi || 1); this.scene.environmentIntensity = lerp(.5, .42, day) * (W.envI ?? 1);
    this.renderer.toneMappingExposure = lerp(space ? 1.25 : 2.1, 1, day) * (W.exposure || 1);
    const f = this.scene.fog; f.color.copy(U.hor.value).lerp(U.glow.value, dusk * .25); f.near = W.fog?.[0] ?? 70; f.far = W.fog?.[1] ?? 420;
    this.renderer.shadowMap.needsUpdate = true; this.world?.onHour?.(h, day);
    clearTimeout(this.envT); if (force) this.bakeEnv(); else this.envT = setTimeout(() => this.bakeEnv(), 250); this.dispatchEvent(new Event('hour'));
  }
  bakeEnv() { const o = this.env, U = this.skyM.uniforms, s = U.stars.value; U.stars.value = 0; this.env = this.pmrem.fromScene(this.envScene, .03, 1, 1200); U.stars.value = s; this.scene.environment = this.env.texture; o?.dispose(); }
  setWorld(w) {
    if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); } gsap.killTweensOf(this.fl || {}); this.cut(0); this.world = w; this.scene.add(w.group); const e = w.env; this.sun.target.position.set(...(e.center || [0, 0, 0])); this.controls.maxDistance = e.maxDist || 150; this.controls.maxPolarAngle = e.free ? Math.PI : 2.75;
    this.camera.far = e.far || 2600; this.setHour(w.hour ?? 10, true); w.setDetail?.(this.quality); this.renderer.compile(this.scene, this.camera);
  }
  /** 剖切：mode 0 關、1 立剖面、2 平剖面；v 0..1 */
  cut(mode, v) {
    const s = this.world?.section; if (mode && !s) mode = 0; this.cutMode = mode; if (v != null) this.cutV = v;
    if (mode === 1) { const a = s.dir || 0, n = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)); section.plane.normal.copy(n); section.plane.constant = lerp(s.max, s.min, this.cutV ?? s.v ?? .5); }
    if (mode === 2) { section.plane.normal.set(0, -1, 0); section.plane.constant = lerp(s.h1, s.h0, this.cutV ?? s.hv ?? .6); }
    if (this.world) this.world.cutPlane = mode ? section.plane : null; if (!!mode !== section.on) setSection(!!mode); this.renderer.shadowMap.needsUpdate = true; this.dispatchEvent(new Event('cut'));
  }
  fly(p, t, d = 2.2, done) {
    if (this.reduced) d = 0; const c = this.controls, P = new THREE.Vector3(...p), T = new THREE.Vector3(...t), p0 = this.camera.position.clone(), t0 = c.target.clone(); gsap.killTweensOf(this.fl || {});
    const s0 = new THREE.Spherical().setFromVector3(p0.clone().sub(t0)), s1 = new THREE.Spherical().setFromVector3(P.clone().sub(T)); let dt = s1.theta - s0.theta; dt = Math.atan2(Math.sin(dt), Math.cos(dt)); const s = new THREE.Spherical(), o = this.fl = { k: 0 };
    const put = k => { s.set(Math.exp(lerp(Math.log(s0.radius), Math.log(s1.radius), k)), lerp(s0.phi, s1.phi, k), s0.theta + dt * k); c.target.lerpVectors(t0, T, k); this.camera.position.setFromSpherical(s).add(c.target); };
    if (!d) { put(1); c.update(); done?.(); return; } this.flying = true; gsap.to(o, { k: 1, duration: d, ease: 'power2.inOut', onUpdate: () => put(o.k), onComplete: () => { this.flying = false; done?.(); } });
  }
  overview(d) { const v = this.world.view; const k = clamp(1.25 / ((this.w - this.ins.l - this.ins.r) / (this.h - this.ins.t - this.ins.b)), 1, 1.7), t = v.t; this.fly(v.p.map((q, i) => t[i] + (q - t[i]) * k), t, d); }
  move(dt) {
    if (!this.keys.size) return; const k = this.keys, c = this.controls, f = new THREE.Vector3().subVectors(c.target, this.camera.position).setY(0).normalize(), r = new THREE.Vector3(-f.z, 0, f.x), v = new THREE.Vector3(), sp = clamp(this.camera.position.distanceTo(c.target) * .7, 1.5, 30) * dt;
    if (k.has('w') || k.has('arrowup')) v.add(f); if (k.has('s') || k.has('arrowdown')) v.sub(f); if (k.has('d') || k.has('arrowright')) v.add(r); if (k.has('a') || k.has('arrowleft')) v.sub(r); if (k.has('e')) v.y += .7; if (k.has('q')) v.y -= .7; v.multiplyScalar(sp); c.target.add(v); this.camera.position.add(v);
  }
  tick(step) {
    const n = performance.now(), dt = step ?? Math.min(.05, (n - this.clock) / 1000); if (!step) { this.fps = lerp(this.fps, 1000 / Math.max(1, n - this.clock), .04); } this.clock = n; this.frame++;
    if (this.suspend && !step) return; this.move(dt); this.controls.autoRotate = this.drift && !this.reduced && !this.flying; this.controls.autoRotateSpeed = .32; this.controls.update(dt);
    const w = this.world, p = this.camera.position; if (w) { const g = w.env.free ? -1e9 : w.height(p.x, p.z) + .25; if (p.y < g) p.y = g; if (!this.paused) { this.time += dt; this.uT.value = this.time; w.update(this.time, dt); } w.always?.(dt); }
    this.sky.position.copy(p); const ev = this.quality === 'high' ? 1 : this.quality === 'mid' ? 3 : 6; if (this.frame % ev === 0 && !this.paused) this.renderer.shadowMap.needsUpdate = true;
    this.dispatchEvent(new Event('frame')); if (this.quality === 'high' && this.composer) this.composer.render(dt); else this.renderer.render(this.scene, this.camera);
  }
}
