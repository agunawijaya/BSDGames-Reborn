// The guided camera. Every place in the hall is a "stop" (a position and a
// point to look at). Moving between stops flies along the aisle — never
// through a rack — on an eased Catmull-Rom path. With reduced motion the
// camera cuts instead (the hall fades the frame around the cut).
//
// On top of the stop, the visitor can look around (drag) and step closer or
// back (wheel); both reset at the next stop.

import * as THREE from 'three';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.pos = new THREE.Vector3(0, 1.7, 6);
    this.look = new THREE.Vector3(0, 1.5, -10);
    this.anim = null;
    this.yaw = 0; this.pitch = 0; this.dolly = 0;
    this.targetYaw = 0; this.targetPitch = 0; this.targetDolly = 0;
    this.reducedMotion = false;
    this._v = new THREE.Vector3();
  }

  get moving() { return Boolean(this.anim) || Math.abs(this.yaw - this.targetYaw) > 1e-4 || Math.abs(this.pitch - this.targetPitch) > 1e-4 || Math.abs(this.dolly - this.targetDolly) > 1e-4; }

  jump(stop) {
    this.anim = null;
    this.pos.fromArray(stop.pos);
    this.look.fromArray(stop.look);
    this.resetLook(true);
    this.apply();
  }

  go(stop, { instant = false } = {}) {
    const p1 = new THREE.Vector3().fromArray(stop.pos);
    const l1 = new THREE.Vector3().fromArray(stop.look);
    this.resetLook(false);
    if (instant || this.reducedMotion) { this.anim = null; this.pos.copy(p1); this.look.copy(l1); this.apply(); return 0; }
    const p0 = this.pos.clone();
    const l0 = this.look.clone();
    const pts = [p0];
    if (Math.abs(p1.z - p0.z) > 2.5 || Math.abs(p1.x - p0.x) > 4) {
      // route through the aisle so the flight never cuts through racks or cabinets
      const clampX = (x) => Math.max(-1.3, Math.min(1.3, x));
      pts.push(new THREE.Vector3(clampX(p0.x), Math.max(1.62, p0.y), p0.z + (p1.z - p0.z) * 0.12));
      pts.push(new THREE.Vector3(clampX(p1.x), Math.max(1.62, p1.y), p1.z - (p1.z - p0.z) * 0.12));
    }
    pts.push(p1);
    const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal') : new THREE.LineCurve3(p0, p1);
    const len = curve.getLength();
    const dur = Math.min(2.6, Math.max(0.75, 0.6 + len * 0.075));
    this.anim = { curve, l0, l1, t: 0, dur };
    return dur;
  }

  resetLook(hard) {
    this.targetYaw = this.targetPitch = this.targetDolly = 0;
    if (hard) this.yaw = this.pitch = this.dolly = 0;
  }

  addLook(dx, dy) {
    this.targetYaw = THREE.MathUtils.clamp(this.targetYaw - dx * 0.0032, -0.75, 0.75);
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * 0.0026, -0.42, 0.32);
  }

  addDolly(d) {
    this.targetDolly = THREE.MathUtils.clamp(this.targetDolly + d, -1.6, 1.3);
  }

  update(dt) {
    let moved = false;
    if (this.anim) {
      const a = this.anim;
      a.t = Math.min(1, a.t + dt / a.dur);
      const k = ease(a.t);
      a.curve.getPointAt(k, this.pos);
      // look ahead down the path early in the flight, settle on the target at the end
      const lk = ease(Math.min(1, a.t * 1.25));
      this.look.lerpVectors(a.l0, a.l1, lk);
      if (a.t >= 1) this.anim = null;
      moved = true;
    }
    const s = 1 - Math.pow(0.0015, dt);
    for (const [cur, tgt] of [['yaw', 'targetYaw'], ['pitch', 'targetPitch'], ['dolly', 'targetDolly']]) {
      const d = this[tgt] - this[cur];
      if (Math.abs(d) > 1e-4) { this[cur] += d * s; moved = true; } else this[cur] = this[tgt];
    }
    if (moved) this.apply();
    return moved;
  }

  apply() {
    const cam = this.camera;
    const dir = this._v.subVectors(this.look, this.pos).normalize();
    const pos = this.pos.clone().addScaledVector(dir, this.dolly);
    cam.position.copy(pos);
    cam.lookAt(this.look);
    if (this.yaw || this.pitch) {
      cam.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), this.yaw);
      cam.rotateX(this.pitch);
    }
  }
}
