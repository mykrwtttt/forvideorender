// Fiction #1 world: hero kitchen set (painted 3D, rail-template approach) + extra sets (sets.ts)
// + cast staging dispatch (staging.ts). 2D stickman cards in painted 3D rooms; nobody frozen.
import * as THREE from "three";
import { planks } from "./paint";
import { lam, box, cyl, plaster, woodTex, tileTex, photoTex, dawnTex, rugTex, rep } from "./kit";
import { NOINK } from "./ink";
import { buildSets, glows, SET_X, SetName } from "./sets";
import { Pool, Actor, Fx, CamInfo, FPS } from "./cast";
import { shotAt, Shot } from "./staging";
import type { LightName } from "./lights";

export { ME, ME_OFF, CRUSH, FRIEND, TEACHER, folk } from "./castdefs";
import type { Mood } from "./castdefs";
export type { Mood };

// ---------------- moods (kitchen relight dawn/day/golden/night/warm) ----------------
const MOODS: Record<Mood, { hemi: number; hemiSky: string; sun: number; sunCol: string; fill: number; pendant: number;
  glow: [number, number, number]; bg: string; fog: string; grade: LightName }> = {
  dawn:   { hemi: 1.3,  hemiSky: "#c4d4ea", sun: 2.9, sunCol: "#ffd9a0", fill: 0.95, pendant: 14, glow: [1, 1, 1],          bg: "#2c3644", fog: "#3d4a5c", grade: "day" },
  day:    { hemi: 1.5,  hemiSky: "#d4e2f2", sun: 3.1, sunCol: "#fff0d8", fill: 1.1,  pendant: 5,  glow: [1.12, 1.16, 1.24], bg: "#46566a", fog: "#5a6a80", grade: "day" },
  golden: { hemi: 1.05, hemiSky: "#d8c4a8", sun: 3.2, sunCol: "#ffb45a", fill: 0.7,  pendant: 16, glow: [1.19, 0.94, 0.71], bg: "#3a3648", fog: "#4c4458", grade: "golden" },
  warm:   { hemi: 1.35, hemiSky: "#d8d0c0", sun: 3.0, sunCol: "#ffc890", fill: 0.95, pendant: 15, glow: [1.11, 1.02, 0.9],  bg: "#36384a", fog: "#484a5e", grade: "golden" },
  night:  { hemi: 0.52, hemiSky: "#7a8ab0", sun: 0.35, sunCol: "#8aa8d8", fill: 0.3, pendant: 18, glow: [0.24, 0.33, 0.59], bg: "#141a28", fog: "#1c2436", grade: "night" },
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private pendant: THREE.Group;
  private pendantLight!: THREE.PointLight;
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private fill!: THREE.DirectionalLight;
  private dust: THREE.Points;
  private dustSeed: Float32Array;
  private mood: Mood | null = null;
  private glowBase = new Map<THREE.MeshBasicMaterial, THREE.Color>();
  private setGroups: Partial<Record<SetName, THREE.Group>> = {};
  private visibleSet: SetName | null = null;

  constructor() {
    const R = this.root;
    // lights: cool room fill, warm dawn key through window, pendant practical
    this.hemi = new THREE.HemisphereLight("#c4d4ea", "#5a4c40", 1.3); R.add(this.hemi);
    const sun = new THREE.DirectionalLight("#ffd9a0", 2.9); this.sun = sun;
    sun.position.set(3.4, 2.6, -0.6); sun.target.position.set(-1.2, 0.7, 0.6);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -6; sun.shadow.camera.right = 6; sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -3;
    sun.shadow.camera.near = 0.5; sun.shadow.camera.far = 16; sun.shadow.bias = -0.0004;
    R.add(sun, sun.target);
    const fill = new THREE.DirectionalLight("#a8bcd8", 0.95); fill.position.set(-2, 3, 6); R.add(fill); this.fill = fill;

    // room shell
    const wallMat = lam("#ffffff", rep(plaster("wall", "#72849a"), 3, 1.4));
    const wallMat2 = lam("#ffffff", rep(plaster("wall2", "#67788c"), 2, 1.4));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(11, 9), lam("#a8a49c", rep(planks(), 3, 2.4)));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.8); floor.receiveShadow = true; R.add(floor);
    box(R, 9.4, 3.3, 0.18, 0, 1.65, -2.55, wallMat);                 // back wall
    box(R, 0.18, 3.3, 7.4, -4.35, 1.65, 0.6, wallMat2);              // left wall
    box(R, 0.18, 3.3, 7.4, 4.35, 1.65, 0.6, wallMat2);               // right wall
    box(R, 9.4, 0.16, 7.6, 0, 3.28, 0.6, lam("#4c5866"));            // ceiling
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), lam("#ffffff", rugTex()));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0.3, 0.012, 0.35); rug.receiveShadow = true; R.add(rug);

    // counter run + cabinets (back-left)
    const cabMat = lam("#ffffff", rep(plaster("cab", "#5a6f84"), 2, 1));
    const woodMat = lam("#ffffff", woodTex("counter", "#8a6844", "58,38,20"));
    box(R, 3.6, 0.86, 0.68, -2.05, 0.43, -2.05, cabMat);
    box(R, 3.72, 0.07, 0.78, -2.05, 0.9, -2.03, woodMat);
    box(R, 3.6, 0.62, 0.05, -2.05, 1.28, -2.42, lam("#ffffff", tileTex())); // backsplash
    for (const x of [-3.35, -2.45, -1.55, -0.65]) box(R, 0.78, 0.95, 0.42, x, 2.42, -2.24, cabMat);
    for (const x of [-3.35, -2.45, -1.55, -0.65]) { // cabinet door insets + knobs
      box(R, 0.62, 0.78, 0.03, x, 2.42, -2.01, lam("#4c6076"));
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), lam("#c8a878")); knob.position.set(x + 0.24, 2.42, -1.97); R.add(knob);
    }
    for (const x of [-3.3, -2.4, -1.5, -0.6]) box(R, 0.72, 0.62, 0.03, x, 0.45, -1.69, lam("#4c6076"));
    // stove + kettle (hero prop)
    box(R, 0.78, 0.05, 0.6, -2.45, 0.955, -2.03, lam("#2c2c34"));
    for (const [x, z, r] of [[-2.62, -2.18, 0.11], [-2.28, -2.18, 0.085], [-2.62, -1.88, 0.085], [-2.28, -1.88, 0.11]] as const)
      cyl(R, r, r, 0.018, x, 0.985, z, lam("#17171e"));
    const steel = new THREE.MeshPhongMaterial({ color: "#b9c2cc", shininess: 70, specular: "#ffffff" });
    const kettle = new THREE.Group(); kettle.position.set(-2.45, 0.99, -2.03); R.add(kettle);
    const kb = new THREE.Mesh(new THREE.SphereGeometry(0.155, 24, 18), steel); kb.scale.y = 0.88; kb.position.y = 0.13; kb.castShadow = true; kettle.add(kb);
    cyl(kettle, 0.075, 0.095, 0.05, 0, 0.265, 0, steel);
    const knob2 = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), lam("#241726")); knob2.position.y = 0.31; kettle.add(knob2);
    const spout = cyl(kettle, 0.028, 0.045, 0.19, 0.155, 0.19, 0, steel); spout.rotation.z = -0.8;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 10, 24, Math.PI), lam("#241726"));
    handle.position.set(-0.02, 0.24, 0); handle.rotation.z = 0.25; kettle.add(handle);
    // sink + faucet
    box(R, 0.72, 0.04, 0.5, -1.05, 0.93, -2.03, lam("#8d99a4"));
    const faucet = cyl(R, 0.022, 0.022, 0.3, -1.05, 1.08, -2.3, steel);
    const sp = cyl(R, 0.018, 0.018, 0.3, -1.05, 1.22, -2.16, steel); sp.rotation.x = Math.PI / 2;
    void faucet;
    // counter props: jars, fruit bowl, cutting board, mug
    for (const [x, h, c] of [[-3.55, 0.3, "#c8b490"], [-3.32, 0.24, "#a87a52"], [-3.12, 0.34, "#7d8b96"]] as const) {
      cyl(R, 0.075, 0.075, h, x, 0.935 + h / 2, -2.28, lam(c)); cyl(R, 0.08, 0.08, 0.035, x, 0.95 + h, -2.28, lam("#5a4632"));
    }
    cyl(R, 0.19, 0.1, 0.09, -0.55, 0.98, -2.1, lam("#7a4a3a"));
    for (const [x, z, c] of [[-0.62, -2.14, "#c8553a"], [-0.48, -2.06, "#e09a3a"], [-0.55, -2.0, "#a83a3a"]] as const) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), lam(c)); s.position.set(x, 1.05, z); s.castShadow = true; R.add(s);
    }
    box(R, 0.34, 0.025, 0.24, -1.62, 0.95, -1.95, lam("#ffffff", woodTex("board", "#b08a5a", "90,60,30")), 0.3);
    cyl(R, 0.045, 0.04, 0.1, -1.78, 0.985, -1.82, lam("#c8553a"));

    // photo wall (back wall centre): mother + son in every frame
    const frameMat = lam("#ffffff", woodTex("frame", "#6e4f30", "40,26,14"));
    const photos: [number, number, number, number][] = [
      [0.05, 2.18, 0.42, 0.52], [0.55, 2.3, 0.34, 0.43], [0.98, 2.12, 0.4, 0.5],
      [0.12, 1.52, 0.36, 0.45], [0.6, 1.62, 0.46, 0.56], [1.08, 1.48, 0.32, 0.4],
    ];
    photos.forEach(([x, y, w, h], i) => {
      box(R, w + 0.05, h + 0.05, 0.04, x, y, -2.43, frameMat);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam("#ffffff", photoTex(`photo${i}`, i + 1)));
      p.position.set(x, y, -2.405); R.add(p);
    });

    // window (back-right) with dawn outside
    const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.5),
      (() => { const m = new THREE.MeshBasicMaterial({ map: dawnTex(), color: new THREE.Color(1.35, 1.22, 1.05) }); glows.push(m); return m; })());
    winGlow.position.set(2.25, 1.92, -2.44); R.add(winGlow);
    const frameM = lam("#3e4a56");
    box(R, 1.66, 0.09, 0.1, 2.25, 2.71, -2.4, frameM); box(R, 1.66, 0.09, 0.14, 2.25, 1.13, -2.38, frameM);
    box(R, 0.09, 1.66, 0.1, 1.44, 1.92, -2.4, frameM); box(R, 0.09, 1.66, 0.1, 3.06, 1.92, -2.4, frameM);
    box(R, 0.055, 1.5, 0.06, 2.25, 1.92, -2.41, frameM); box(R, 1.55, 0.055, 0.06, 2.25, 1.92, -2.41, frameM);
    // sill plant
    cyl(R, 0.07, 0.055, 0.11, 1.72, 1.23, -2.34, lam("#a85a3a"));
    for (let i = 0; i < 7; i++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.24, 6), lam(i % 2 ? "#4a7a4a" : "#5d8a52"));
      leaf.position.set(1.72 + Math.sin(i * 2.4) * 0.045, 1.4, -2.34 + Math.cos(i * 2.4) * 0.045);
      leaf.rotation.set(Math.cos(i * 2.4) * 0.55, 0, Math.sin(i * 2.4) * 0.55); R.add(leaf);
    }
    // doorway (right, dark hall beyond)
    box(R, 0.95, 2.25, 0.1, 3.78, 1.12, -2.42, lam("#232a36"));
    box(R, 1.06, 0.1, 0.14, 3.78, 2.3, -2.4, frameM);
    box(R, 0.09, 2.3, 0.14, 3.28, 1.15, -2.4, frameM); box(R, 0.09, 2.3, 0.14, 4.28, 1.15, -2.4, frameM);
    const door = box(R, 0.88, 2.18, 0.05, 3.32, 1.09, -1.95, lam("#ffffff", woodTex("door", "#7a5a3e", "52,36,20")));
    door.rotation.y = -0.62;

    // table + chairs + cups
    const tableMat = lam("#ffffff", woodTex("table", "#7d5c3a", "50,34,18"));
    box(R, 1.7, 0.06, 1.0, 0.35, 0.76, 0.45, tableMat);
    for (const [x, z] of [[-0.38, 0.05], [1.08, 0.05], [-0.38, 0.85], [1.08, 0.85]] as const)
      box(R, 0.07, 0.76, 0.07, x, 0.38, z, tableMat);
    const chair = (x: number, z: number, ry: number) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; R.add(g);
      box(g, 0.46, 0.05, 0.44, 0, 0.47, 0, tableMat);
      for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]] as const) box(g, 0.05, 0.47, 0.05, lx, 0.235, lz, tableMat);
      box(g, 0.46, 0.5, 0.045, 0, 0.78, -0.2, tableMat);
      box(g, 0.38, 0.09, 0.03, 0, 0.86, -0.185, lam("#6e4f30"));
    };
    chair(-0.15, -0.28, 0.12); chair(0.85, -0.3, -0.08); chair(0.3, 1.22, Math.PI + 0.15); chair(1.42, 0.5, -Math.PI / 2);
    for (const [x, z, c] of [[0.05, 0.32, "#e8e2d4"], [0.68, 0.58, "#c8553a"]] as const) {
      cyl(R, 0.05, 0.042, 0.085, x, 0.835, z, lam(c));
      cyl(R, 0.045, 0.045, 0.012, x, 0.875, z, lam("#5a3a26"));
    }
    cyl(R, 0.16, 0.16, 0.02, 0.38, 0.8, 0.42, lam("#e8e2d4")); // plate
    box(R, 0.3, 0.04, 0.22, 0.38, 0.83, 0.42, lam("#c89a5e"), 0.4); // bread board loaf-ish

    // pendant lamp over table
    this.pendant = new THREE.Group(); this.pendant.position.set(0.35, 3.2, 0.45); R.add(this.pendant);
    cyl(this.pendant, 0.012, 0.012, 0.62, 0, -0.31, 0, lam("#241726"));
    const shadeM = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 24, 1, true),
      new THREE.MeshLambertMaterial({ color: "#b56a3a", side: THREE.DoubleSide, emissive: "#5a2c10" }));
    shadeM.position.y = -0.68; this.pendant.add(shadeM);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 12),
      (() => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 1.15) }); glows.push(m); return m; })());
    bulb.position.y = -0.76; this.pendant.add(bulb);
    const pl = new THREE.PointLight("#ffb45a", 14, 7, 1.9); pl.position.y = -0.8; this.pendant.add(pl); this.pendantLight = pl;

    // fridge (left foreground framing) + shelf clutter
    box(R, 0.85, 1.95, 0.72, -3.85, 0.975, -0.9, lam("#ffffff", plaster("fridge", "#9aa7ae")));
    box(R, 0.8, 0.03, 0.03, -3.85, 1.32, -0.52, lam("#6a767e"));
    for (let i = 0; i < 6; i++) box(R, 0.11, 0.14, 0.012, -4.05 + (i % 3) * 0.2, 1.62 - Math.floor(i / 3) * 0.24, -0.53,
      lam(["#e8e2d4", "#f4d98a", "#c8d8e8"][i % 3]), (i - 2) * 0.06);
    // wall clock
    const clock = cyl(R, 0.21, 0.21, 0.045, -3.3, 2.62, -2.42, lam("#e8e2d4")); clock.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.022, 10, 32), lam("#3e4a56")); rim.position.set(-3.3, 2.62, -2.4); R.add(rim);

    // dust motes in window light
    const N = 140; this.dustSeed = new Float32Array(N * 3);
    const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { this.dustSeed.set([Math.random(), Math.random(), Math.random()], i * 3); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: "#ffe2b0", size: 0.016, transparent: true, opacity: 0.55, depthWrite: false }));
    this.dust.layers.set(NOINK); R.add(this.dust);
      // group kitchen meshes so only the current shot's set is drawn (render speed)
    const kitchen = new THREE.Group();
    for (const c of [...R.children]) if (!(c instanceof THREE.Light)) { R.remove(c); kitchen.add(c); }
    R.add(kitchen);
    this.setGroups.kitchen = kitchen;
    const before = new Set(R.children);
    buildSets(R);
    for (const c of R.children) {
      if (before.has(c)) continue;
      const name = (Object.keys(SET_X) as SetName[]).find((n) => SET_X[n] === c.position.x);
      if (name) this.setGroups[name] = c as THREE.Group;
    }
  }

  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  private setMood(m: Mood, scene: THREE.Scene) {
    if (this.mood === m) return;
    this.mood = m;
    const P = MOODS[m];
    this.hemi.intensity = P.hemi; this.hemi.color.set(P.hemiSky);
    this.sun.intensity = P.sun; this.sun.color.set(P.sunCol);
    this.fill.intensity = P.fill;
    this.pendantLight.intensity = P.pendant;
    scene.background = new THREE.Color(P.bg);
    scene.fog = new THREE.Fog(P.fog, 10, 30);
    for (const g of glows) {
      let base = this.glowBase.get(g);
      if (!base) { base = g.color.clone(); this.glowBase.set(g, base); }
      const practical = base.r + base.g + base.b > 4.2; // bulbs/lamps stay lit at night
      const f = practical && m === "night" ? [1.15, 1.15, 1.15] : P.glow;
      g.color.setRGB(base.r * f[0], base.g * f[1], base.b * f[2]);
    }
  }

  /** pose everything for frame f; returns camera focus + grade name */
  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene): { focus: THREE.Vector3; grade: LightName } {
    const t = f / FPS;
    const shot: Shot = shotAt(t);
    this.setMood(shot.mood, scene);
    if (this.visibleSet !== shot.set) {
      this.visibleSet = shot.set;
      for (const [name, g] of Object.entries(this.setGroups)) if (g) g.visible = name === shot.set;
    }
    const u = Math.min(1, Math.max(0, (t - shot.t0) / Math.max(0.001, shot.t1 - shot.t0)));
    const e = u * u * (3 - 2 * u);
    const sway = 0.012 * Math.sin(t * 0.6) + 0.008 * Math.sin(t * 1.13 + 2);
    const camPos: [number, number, number] = [
      shot.cam[0][0] + (shot.cam[1][0] - shot.cam[0][0]) * e + sway * 0.4,
      shot.cam[0][1] + (shot.cam[1][1] - shot.cam[0][1]) * e + sway * 0.25,
      shot.cam[0][2] + (shot.cam[1][2] - shot.cam[0][2]) * e,
    ];
    const look: [number, number, number] = [
      shot.cam[2][0] + (shot.cam[3][0] - shot.cam[2][0]) * e,
      shot.cam[2][1] + (shot.cam[3][1] - shot.cam[2][1]) * e,
      shot.cam[2][2] + (shot.cam[3][2] - shot.cam[2][2]) * e,
    ];
    cam.position.set(...camPos); cam.fov = shot.fov ?? 42; cam.near = 0.15; cam.far = 80;
    cam.lookAt(...look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const right = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    const ci: CamInfo = { pos: cam.position, right, fov: cam.fov };
    const st = shot.stage(ci, t, f);
    // ambient life: pendant sway, dust drift (kitchen)
    this.pendant.rotation.z = 0.012 * Math.sin(t * 0.9); this.pendant.rotation.x = 0.009 * Math.sin(t * 0.73 + 1);
    const dp = this.dust.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < dp.count; i++) {
      const [a, b, c] = [this.dustSeed[i * 3], this.dustSeed[i * 3 + 1], this.dustSeed[i * 3 + 2]];
      dp.setXYZ(i, 0.6 + a * 2.6 + 0.08 * Math.sin(t * 0.24 + i), 0.5 + b * 2.1 + 0.06 * Math.sin(t * 0.31 + i * 1.7), -2.2 + c * 2.6);
    }
    dp.needsUpdate = true;
    let ai = 0;
    for (const p of st.places) {
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [600, 1000, 1];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      const sc = p.scale ?? 1;
      a.mesh.scale.set(p.mirror ? -sc : sc, sc * (p.sy ?? 1), sc);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    for (const p of st.fx) {
      const fxm = this.fx(fi++);
      fxm.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      fxm.use(p.mode ?? "cut", p.tint ?? 1);
      fxm.mesh.visible = true;
      fxm.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) fxm.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.wallYaw !== undefined) fxm.mesh.rotation.set(0, p.wallYaw, p.rot ?? 0);
      else { fxm.mesh.quaternion.copy(cam.quaternion); fxm.mesh.rotateZ(p.rot ?? 0); }
      fxm.mesh.scale.set(p.w, p.h, 1);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (let i = 0; i < ai; i++) this.actors[i].bind();
    for (let i = 0; i < fi; i++) this.fxs[i].bind();
    return { focus: new THREE.Vector3(...look), grade: MOODS[shot.mood].grade };
  }
}
