import * as THREE from 'three';
let R = null, P = null;
/** 首次使用才下載 Rapier（WASM 物理引擎） */
export const loadRapier = () => P ||= import('@dimforge/rapier3d-compat').then(async m => { const r = m.default || m; await r.init(); return R = r; });
const q = new THREE.Quaternion();
export class Physics {
  constructor(W) { this.W = W; this.acc = 0; this.drag = null; loadRapier().then(() => this.build()).catch(e => console.warn('物理引擎未載入', e)); }
  build() {
    if (this.dead) return; const w = this.w = new R.World({ x: 0, y: -(this.W.env.g ?? 9.81), z: 0 }); w.timestep = 1 / 60;
    if (!this.W.env.noFloor) w.createCollider(R.ColliderDesc.cuboid(80, 1, 80).setTranslation(0, -1 + (this.W.env.floor || 0), 0).setFriction(.9));
    for (const [x, y, z, a, h, d, ry] of this.W.solids) w.createCollider(R.ColliderDesc.cuboid(a / 2, h / 2, d / 2).setTranslation(x, y + h / 2, z).setRotation(q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry)).setFriction(.8));
    for (const m of this.W.movers) { const g = m.obj, p = g.position, b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(g.quaternion).setLinearDamping(m.damp ?? .25).setAngularDamping(m.adamp ?? .6).setCanSleep(true)); const [sw, sh, sd] = m.size; let c = m.shape === 'ball' ? R.ColliderDesc.ball(sw) : m.shape === 'cyl' ? R.ColliderDesc.cylinder(sh / 2, sw) : R.ColliderDesc.cuboid(sw / 2, sh / 2, sd / 2); if (m.shape !== 'ball' || m.lift) c.setTranslation(0, m.lift ?? sh / 2, 0); w.createCollider(c.setMass(m.mass || 1).setFriction(m.fr ?? .75).setRestitution(m.rest ?? .12), b); m.body = b; m.p0 = p.clone(); m.q0 = g.quaternion.clone(); if (!m.awake) b.sleep(); }
  }
  grab(m, pt) { if (!m.body) return false; this.drag = { m, off: pt.clone().sub(m.obj.position), to: m.obj.position.clone() }; m.body.wakeUp(); return true; }
  target(p) { if (this.drag) { this.drag.to.copy(p).sub(this.drag.off); const f = (this.W.env.floor || 0) + .02; if (!this.W.env.noFloor && this.drag.to.y < f) this.drag.to.y = f; } }
  drop() { this.drag = null; }
  reset() { for (const m of this.W.movers) if (m.body) { m.body.setTranslation(m.p0, true); m.body.setRotation(m.q0, true); m.body.setLinvel({ x: 0, y: 0, z: 0 }, true); m.body.setAngvel({ x: 0, y: 0, z: 0 }, true); } }
  step(dt) {
    if (!this.w) return; this.acc = Math.min(this.acc + dt, .06); while (this.acc >= 1 / 60) { this.acc -= 1 / 60; const d = this.drag; if (d) { const b = d.m.body, t = b.translation(), k = 11, v = new THREE.Vector3(d.to.x - t.x, d.to.y - t.y, d.to.z - t.z).multiplyScalar(k).clampLength(0, 9); b.setLinvel(v, true); const a = b.angvel(); b.setAngvel({ x: a.x * .85, y: a.y * .85, z: a.z * .85 }, true); } this.pre?.(); this.w.step(); }
    for (const m of this.W.movers) { const b = m.body; if (!b || (b.isSleeping() && !this.pre)) continue; const t = b.translation(), r = b.rotation(); m.obj.position.set(t.x, t.y, t.z); m.obj.quaternion.set(r.x, r.y, r.z, r.w); if (t.y < -12) { b.setTranslation(m.p0, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); } }
  }
  free() { this.dead = true; this.w?.free(); this.w = null; }
}
export const getR = () => R;
