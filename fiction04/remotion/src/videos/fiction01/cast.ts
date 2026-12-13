// Cast system adapted from templates/rail/cast.ts (cartoon-3d-short skill): canvas pool, yaw billboards
// shaded by cardShade, contact blobs, idle life, hit() acting curves, exprMorph, stand/profile/walk.
// Story-specific staging removed; FPS 24 for long-form render feasibility on a no-GPU VM.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxContact, fxShadow, Outfit, Expr, ExprIn, exprSnaps, FrontOpts, SideOpts, Prop } from "./toon";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

export const FPS = 24;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export type V3 = [number, number, number];

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(BODY, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1080; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; add: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.add = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, color: new THREE.Color(1.6, 1.6, 1.6) });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(mode: "cut" | "soft" | "add", tint = 1) {
    this.mesh.material = mode === "soft" ? this.soft : mode === "add" ? this.add : this.mat;
    this.mat.color.setScalar(tint);
    this.add.color.setScalar(1.6 * Math.max(1, tint));
  }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else { this.mat.map = t; this.soft.map = t; this.add.map = t; this.mesh.renderOrder = this.mesh.material === this.add ? 2 : 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; roll?: number; size?: [number, number, number]; sy?: number;
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number;
  flat?: boolean; rot?: number; mode?: "cut" | "soft" | "add"; tint?: number; wallYaw?: number };
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3; fov?: number };
export type Stage = { places: Place[]; fx: FxPlace[] };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 48) => Math.round(v * n) / n;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [600, 1000, 1.0] : d < 6.5 ? [480, 800, 0.8] : d < 16 ? [360, 600, 0.6] : [240, 400, 0.4]; // LOCAL: smaller canvases, no-GPU VM

const SUN = new THREE.Vector3(0.55, 0.6, -0.35).normalize();
const tmp = new THREE.Vector3();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks, morphs ----------------
export const LEADF = 2;
const LID = [0.5, 1, 1, 0.5];
const swapLid = (t: number, swaps?: number[]) => {
  if (!swaps) return undefined;
  const f = Math.round(t * FPS);
  for (const fs of swaps) { const k = f - (fs - 2); if (k >= 0 && k < 4) return LID[k]; }
  return undefined;
};
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(12 + 43 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));
export const MORPH = 8;
const ease5 = (x: number) => { const u = clamp01(x); return u * u * u * (u * (6 * u - 15) + 10); };
export const exprMorph = (f: number, seq: [number, Expr, number?][]): { expr: ExprIn; blinks: number[] } => {
  let e: ExprIn = seq[0][1];
  const blinks: number[] = [];
  for (let i = 1; i < seq.length; i++) {
    const [fk, to, dur = MORPH] = seq[i], mid = fk - LEADF, f0 = mid - dur / 2;
    if (exprSnaps(seq[i - 1][1], to)) blinks.push(Math.round(mid));
    if (f < f0) continue;
    const k = ease5((f - f0) / dur);
    e = k >= 1 ? to : { from: e, to, k };
  }
  return { expr: e, blinks };
};

// ---------------- acting curves ----------------
export const ANTIC = 3;
export const hit = (n: number, d = 4, os = 0.28, s = 8) =>
  n <= 0 ? (n > -ANTIC ? -0.08 * Math.sin((Math.PI * (n + ANTIC)) / ANTIC) : 0)
    : n < d ? 1 - (1 - n / d) ** 2 : n < d + s ? 1 + os * Math.sin((Math.PI * (n - d)) / s) * (1 - (n - d) / s) : 1;
export const keys = (f: number, ks: [number, number][]) => {
  let v = ks[0][1];
  for (let i = 1; i < ks.length; i++) if (f > ks[i][0] - ANTIC) { const prev = v; v = prev + (ks[i][1] - prev) * hit(f - ks[i][0]); } else break;
  return v;
};
export const laughAt = (f: number, f0: number, dur = 30) => {
  const n = f - f0;
  if (n < 0 || n > dur) return { sy: 0, roll: 0, head: 0 };
  const env = Math.min(1, n / 2) * (1 - (n / dur) ** 2), b = Math.abs(Math.sin((Math.PI * n) / 5));
  return { sy: 0.035 * b * env, roll: 0.02 * Math.sin((Math.PI * n) / 5) * env, head: 4 * Math.sin((Math.PI * n) / 10) * env };
};
const pulse = (n: number) => (n < 0 || n > 14 ? 0 : n < 3 ? 1 - (1 - n / 3) ** 2 : Math.exp(-(n - 3) / 4) * Math.cos((n - 3) * 0.45));

// ---------------- person placement ----------------
export type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1, dark = 0): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = (who.i % 7) + 1;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const dk = q(dark, 20), key = (view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`) + (dk ? `|d${dk}` : "");
  const draw = (p: Pen) => {
    if (view.side) bodySide(p, who.o, s2); else bodyFront(p, who.o, f2);
    if (dk) { const g = p.g; g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = `rgba(14,10,24,${dk})`; g.fillRect(0, 0, 600, 1000); g.restore(); }
  };
  return { key, x, y, z, scale, mirror, draw, size: [w, h, k] };
};
const hexOf = (c: [number, number, number], k: number) => {
  const toSrgb = (v: number) => { const u = clamp01(v); return u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055; };
  return "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
};
const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  const cc = hexOf([0.2, 0.21, 0.33], 1);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x - 0.03, y: y + 0.02, z: z + 0.03, w: 0.55 * sc, h: 0.42 * sc, flat: true, rot: 0.4 });
};

// ---------------- staging helpers ----------------
export type Opt = { expr?: ExprIn; blinks?: number[]; prop?: Prop; arm?: FrontOpts["arm"]; mode?: FrontOpts["mode"]; wave?: number; look?: number; headTilt?: number; scale?: number; noBlob?: boolean; lid?: number;
  tilt?: number; reach?: number; swaps?: number[]; dark?: number; armK?: number; talk?: number; sy?: number; still?: boolean;
  lean?: number; armRaw?: boolean; laugh?: number; laughFor?: number;
  /** rig.ts output (FrontOpts) merged over the idle life; skip own sway when set */
  fo?: FrontOpts };
export const stand = (out: Stage, cam: CamInfo, t: number, who: Who, at: V3, o: Opt = {}) => {
  const fo: FrontOpts = { mode: o.mode ?? "stand", expr: o.expr ?? "neutral", prop: o.prop ?? null, arm: o.arm, wave: o.wave, look: o.look ?? 0,
    headTilt: o.headTilt ?? 0, tilt: o.tilt ?? 0, reach: o.reach, blink: o.lid ?? swapLid(t, o.swaps) ?? swapLid(t, o.blinks) ?? lidAt(t, who.i),
    armK: o.armK, talk: o.talk, lean: o.lean, armRaw: o.armRaw ?? o.armK !== undefined, ...(o.fo ?? {}) };
  const f = Math.round(t * FPS), lead = !who.okey.startsWith("folk") && !o.still && fo.mode !== "fall", ph = who.i * 1.7;
  let sy = o.sy ?? 1, roll = 0;
  if (lead) {
    // ENGAGEMENT: constant acting — breath/bounce, weight sway, head life (also with rig hands)
    sy += 0.024 * Math.sin((2 * Math.PI * t) / 2.3 + ph) + 0.01 * Math.abs(Math.sin((2 * Math.PI * t) / 1.15 + ph));
    roll += 0.024 * Math.sin((2 * Math.PI * t) / 3.4 + ph);
    fo.headTilt = (fo.headTilt ?? 0) + Math.round(14 * Math.sin((2 * Math.PI * t) / 3.9 + ph)) / 2 + (who.i % 2 ? 4 : -4);
    if (o.tilt === undefined && o.lean === undefined) fo.tilt = (who.i % 2 ? 5 : -5) + 3.5 * Math.sin((2 * Math.PI * t) / 4.7 + ph);
    if (o.look === undefined) { const slot = Math.floor(t / 1.7 + hh(who.i, 3)); fo.look = [0, 0.35, 0, -0.35][Math.floor(hh(slot, who.i) * 4)]; }
  } else if (fo.mode !== "fall") {
    sy += 0.014 * Math.sin((2 * Math.PI * t) / 2.6 + ph);
    roll += 0.013 * Math.sin((2 * Math.PI * t) / 3.8 + ph);
  }
  if (o.laugh !== undefined) { const l = laughAt(f, o.laugh, o.laughFor); sy += l.sy; roll += l.roll; fo.headTilt = (fo.headTilt ?? 0) + l.head; }
  for (const fs of o.swaps ?? []) {
    const k = f - fs;
    if (k >= -2 && k < 0) sy -= 0.015 * (k + 3) / 3;
    else if (k >= 0 && k < 9) sy += 0.02 * Math.cos(k * 0.75) * (1 - k / 9);
    roll += 0.052 * pulse(k) * (who.i % 2 ? 1 : -1);
  }
  out.places.push(person(cam, who, at[0], at[1], at[2], { side: false, mirror: false }, fo, {}, o.scale ?? 1, o.dark ?? 0));
  const pl = out.places[out.places.length - 1]; pl.sy = sy; pl.roll = (pl.roll ?? 0) + roll;
  if (!o.noBlob && fo.mode !== "sit") blob(out, at[0], at[1], at[2], o.scale ?? 1);
};
export const profile = (out: Stage, cam: CamInfo, t: number, who: Who, at: V3, dx: number, dz: number,
  so: SideOpts & { dark?: number; blinks?: number[]; scale?: number } = {}) => {
  const mirror = dx * cam.right.x + dz * cam.right.z < 0, { dark, blinks, scale, ...so2 } = so;
  const ph = who.i * 1.7;
  out.places.push(person(cam, who, at[0], at[1], at[2], { side: true, mirror }, {}, { mode: "stand", blink: swapLid(t, blinks) ?? lidAt(t, who.i), ...so2 }, scale ?? 1, dark ?? 0));
  const pl = out.places[out.places.length - 1];
  pl.sy = 1 + 0.01 * Math.sin((2 * Math.PI * t) / 3.3 + ph); pl.roll = (pl.roll ?? 0) + 0.008 * Math.sin((2 * Math.PI * t) / 4.7 + ph);
  blob(out, at[0], at[1], at[2], scale ?? 1);
};
export const walk = (out: Stage, cam: CamInfo, t: number, who: Who, a: V3, b: V3, t0: number, t1: number, o: Opt = {}) => {
  const u = clamp01((t - t0) / (t1 - t0)), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, z = a[2] + (b[2] - a[2]) * u;
  const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz) || 1, v = L / (t1 - t0);
  const phase = q(((t * v) / 1.4 + hh(who.i, 5)) % 1, 120), view = viewOf(cam, x, z, dx / L, dz / L), moving = u > 0 && u < 1;
  const f = Math.round(t * FPS), st = moving ? Math.cos(4 * Math.PI * phase) : 0, drag = moving ? Math.round(2 * 2.5 * Math.sin(4 * Math.PI * phase - 1.2)) / 2 : 0;
  const fo: FrontOpts = { mode: moving ? "stroll" : "stand", phase, expr: o.expr ?? "neutral", look: o.look ?? 0, blink: swapLid(t, o.blinks) ?? lidAt(t, who.i), prop: o.prop ?? null, wave: o.wave, drag, headTilt: o.headTilt ?? 0, tilt: o.tilt ?? 0, lean: o.lean, arm: o.arm, armK: o.armK };
  const so: SideOpts = { mode: moving ? "march" : "stand", phase, expr: o.expr ?? "neutral", stomp: 0.55, stride: 0.875 * view.fs, blink: swapLid(t, o.blinks) ?? lidAt(t, who.i), prop: o.prop ?? undefined, drag };
  out.places.push(person(cam, who, x, y, z, view, fo, so, o.scale ?? 1, o.dark ?? 0));
  const pl = out.places[out.places.length - 1];
  pl.sy = 1 - 0.032 * st + 0.012 * Math.sin((2 * Math.PI * t) / 2.6 + who.i);
  pl.roll = (pl.roll ?? 0) + (moving ? 0.02 * Math.sin(4 * Math.PI * phase) : 0.01 * Math.sin((2 * Math.PI * t) / 3.8 + who.i));
  blob(out, x, y, z, o.scale ?? 1);
};
