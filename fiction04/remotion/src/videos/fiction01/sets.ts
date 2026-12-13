// Additional sets for fiction #1, each built at an x-offset in one scene graph.
// Camera travels between sets; fog hides neighbours. Kitchen (hero set) lives in world.ts at x=0.
import * as THREE from "three";
import { lam, box, cyl, sph, plane, ground, plaster, woodTex, dawnTex, posterTex, rugTex, rep } from "./kit";
import { planks, grass, cobble, brick, roof } from "./paint";

export const SET_X = { kitchen: 0, bedroom: 30, corridor: 60, classroom: 90, street: 120, stairwell: 150, rooftops: 180, field: 210 } as const;
export type SetName = keyof typeof SET_X;

/** window/sky glow planes whose tint follows the mood */
export const glows: THREE.MeshBasicMaterial[] = [];
const glowPlane = (parent: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, ry = 0) => {
  const m = new THREE.MeshBasicMaterial({ map: dawnTex(), color: new THREE.Color(1.35, 1.22, 1.05) });
  glows.push(m);
  const p = plane(parent, w, h, x, y, z, m, ry);
  p.receiveShadow = false;
  return p;
};
const windowUnit = (R: THREE.Group, x: number, y: number, z: number, w = 1.5, h = 1.45) => {
  glowPlane(R, w, h, x, y, z - 0.02);
  const fm = lam("#3e4a56");
  box(R, w + 0.12, 0.09, 0.1, x, y + h / 2 + 0.04, z, fm); box(R, w + 0.12, 0.09, 0.14, x, y - h / 2 - 0.04, z, fm);
  box(R, 0.09, h + 0.12, 0.1, x - w / 2 - 0.04, y, z, fm); box(R, 0.09, h + 0.12, 0.1, x + w / 2 + 0.04, y, z, fm);
  box(R, 0.05, h, 0.06, x, y, z + 0.01, fm); box(R, w, 0.05, 0.06, x, y, z + 0.01, fm);
};
const roomShell = (R: THREE.Group, ox: number, wall: string, wall2: string, floorMat: THREE.Material, w = 9.4, ceil = "#4c5866") => {
  const g = new THREE.Group(); g.position.x = ox; R.add(g);
  ground(g, 11, 9, 0, 0.8, floorMat);
  box(g, w, 3.3, 0.18, 0, 1.65, -2.55, lam("#ffffff", rep(plaster(`w${ox}`, wall), 3, 1.4)));
  box(g, 0.18, 3.3, 7.4, -4.35, 1.65, 0.6, lam("#ffffff", rep(plaster(`w2${ox}`, wall2), 2, 1.4)));
  box(g, 0.18, 3.3, 7.4, 4.35, 1.65, 0.6, lam("#ffffff", rep(plaster(`w3${ox}`, wall2), 2, 1.4)));
  box(g, w, 0.16, 7.6, 0, 3.28, 0.6, lam(ceil));
  return g;
};
const chairAt = (g: THREE.Group, x: number, z: number, ry: number, mat: THREE.Material) => {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  box(c, 0.46, 0.05, 0.44, 0, 0.47, 0, mat);
  for (const [lx, lz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]] as const) box(c, 0.05, 0.47, 0.05, lx, 0.235, lz, mat);
  box(c, 0.46, 0.5, 0.045, 0, 0.78, -0.2, mat);
  return c;
};
const tree = (g: THREE.Group, x: number, z: number, s = 1, col = "#4a6e42") => {
  cyl(g, 0.09 * s, 0.14 * s, 1.5 * s, x, 0.75 * s, z, lam("#5a4632"));
  sph(g, 0.85 * s, x, 2.0 * s, z, lam(col));
  sph(g, 0.6 * s, x - 0.55 * s, 1.65 * s, z + 0.15, lam(col));
  sph(g, 0.55 * s, x + 0.55 * s, 1.75 * s, z - 0.1, lam(col));
};

/** dynamic props staging can toggle/pose per shot */
export const dyn: Record<string, THREE.Object3D> = {};

export const setGroups: Partial<Record<SetName, THREE.Group>> = {};
export function buildSets(R: THREE.Group) {
  // ---------- BEDROOM (son's room) ----------
  {
    const g = roomShell(R, SET_X.bedroom, "#6a7a94", "#5d6d84", lam("#b4ac9e", rep(planks(), 3, 2.4)));
    const wood = lam("#ffffff", woodTex("bedwood", "#7d5c3a", "50,34,18"));
    // bed (left): frame, mattress, pillow, blanket
    box(g, 1.15, 0.32, 2.2, -3.1, 0.24, -1.2, wood);
    box(g, 1.05, 0.2, 2.05, -3.1, 0.5, -1.2, lam("#d8d2c2"));
    box(g, 1.08, 0.14, 1.35, -3.1, 0.58, -0.85, lam("#5a6e8c"));
    box(g, 0.62, 0.14, 0.4, -3.1, 0.62, -2.0, lam("#f0ead8"));
    box(g, 1.15, 0.85, 0.08, -3.1, 0.62, -2.32, wood);
    // desk + chair + drawer unit (right) — notebook goes in this drawer
    box(g, 1.7, 0.06, 0.75, 1.6, 0.76, -2.0, wood);
    box(g, 0.62, 0.72, 0.68, 2.15, 0.38, -2.0, lam("#5a6f84"));
    box(g, 0.54, 0.2, 0.03, 2.15, 0.58, -1.64, lam("#4c6076"));
    box(g, 0.54, 0.2, 0.03, 2.15, 0.34, -1.64, lam("#4c6076"));
    const drawer = box(g, 0.54, 0.2, 0.6, 2.15, 0.58, -1.95, lam("#6a7f96"));
    drawer.visible = false; dyn.bedroomDrawer = drawer;
    box(g, 0.07, 0.76, 0.07, 0.85, 0.38, -2.28, wood); box(g, 0.07, 0.76, 0.07, 0.85, 0.38, -1.72, wood);
    chairAt(g, 1.45, -1.25, Math.PI + 0.2, wood);
    // desk clutter: lamp, books, mug, alarm clock
    cyl(g, 0.09, 0.11, 0.04, 0.95, 0.81, -2.2, lam("#3e4a56"));
    const arm = cyl(g, 0.018, 0.018, 0.42, 1.02, 1.0, -2.2, lam("#3e4a56")); arm.rotation.z = -0.4;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.16, 18, 1, true),
      new THREE.MeshLambertMaterial({ color: "#c8553a", side: THREE.DoubleSide, emissive: "#4a1808" }));
    shade.position.set(1.12, 1.22, -2.2); shade.rotation.z = 0.5; g.add(shade);
    const lampGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.7, 0.85) });
    glows.push(lampGlow);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), lampGlow);
    bulb.position.set(1.14, 1.18, -2.2); g.add(bulb);
    const pl = new THREE.PointLight("#ffb45a", 6, 5, 1.9); pl.position.set(1.15, 1.2, -2.1); g.add(pl);
    for (let i = 0; i < 4; i++) box(g, 0.3 - i * 0.02, 0.045, 0.22, 1.85, 0.815 + i * 0.047, -2.15, lam(["#a83a3a", "#3a5a7a", "#c89a3a", "#4a7a4a"][i]), i * 0.12);
    cyl(g, 0.045, 0.04, 0.1, 1.35, 0.84, -1.85, lam("#c8553a"));
    // wardrobe + posters + rug + window
    box(g, 1.1, 2.25, 0.62, 3.6, 1.12, -2.05, lam("#ffffff", woodTex("ward", "#6e5136", "44,30,16")));
    box(g, 0.03, 2.0, 0.03, 3.6, 1.12, -1.72, lam("#4c3822"));
    plane(g, 0.72, 0.96, -1.15, 1.95, -2.44, lam("#ffffff", posterTex("poster1", "#2c3c58", "#e8b45a", 0)));
    plane(g, 0.72, 0.96, -0.25, 1.9, -2.44, lam("#ffffff", posterTex("poster2", "#7a4a3a", "#f0d8a8", 1)));
    plane(g, 0.62, 0.82, 0.55, 2.0, -2.44, lam("#ffffff", posterTex("poster3", "#3a4a3a", "#e8e2d4", 2)));
    const rug = plane(g, 2.6, 1.9, 0.2, 0.012, -0.4, lam("#ffffff", rugTex())); rug.rotation.x = -Math.PI / 2;
    windowUnit(g, -2.2, 1.95, -2.44, 1.35, 1.4);
    // door (right wall suggestion) + shelf with trophies/books
    box(g, 0.9, 2.15, 0.08, 4.24, 1.08, 0.4, lam("#ffffff", woodTex("bdoor", "#7a5a3e", "52,36,20")));
    box(g, 1.5, 0.05, 0.3, 1.4, 2.15, -2.32, wood);
    for (let i = 0; i < 6; i++) box(g, 0.07, 0.3 + (i % 3) * 0.05, 0.2, 0.85 + i * 0.11, 2.33, -2.32, lam(["#a83a3a", "#3a5a7a", "#c89a3a", "#4a7a4a", "#7a4a7a", "#c8553a"][i]));
    cyl(g, 0.05, 0.09, 0.22, 2.0, 2.29, -2.32, lam("#d8a83a"));
  }
  // ---------- CORRIDOR (school) ----------
  {
    const g = roomShell(R, SET_X.corridor, "#8a94a2", "#7c8694", lam("#9aa2a8", rep(plaster("corfloor", "#8d99a4"), 4, 3)));
    // lockers along back wall
    for (let i = 0; i < 9; i++) {
      const x = -3.6 + i * 0.62;
      box(g, 0.56, 1.85, 0.42, x, 0.93, -2.28, lam(i % 2 ? "#5a728c" : "#54708a"));
      box(g, 0.44, 0.5, 0.03, x, 1.45, -2.05, lam("#48627c"));
      for (let v = 0; v < 3; v++) box(g, 0.3, 0.035, 0.02, x, 1.62 - v * 0.09, -2.03, lam("#3a5068"));
      box(g, 0.05, 0.16, 0.04, x + 0.18, 1.0, -2.04, lam("#c8ccd2"));
    }
    // classroom doors + notice board + high windows
    for (const x of [2.2, 3.6]) {
      box(g, 0.95, 2.2, 0.08, x, 1.1, -2.44, lam("#ffffff", woodTex(`cdoor${x}`, "#8a6a44", "58,40,22")));
      box(g, 0.4, 0.55, 0.03, x, 1.62, -2.39, lam("#b8ccd8"));
      sph(g, 0.035, x + 0.36, 1.05, -2.36, lam("#c8a878"));
    }
    box(g, 1.5, 1.0, 0.05, 0.9, 1.75, -2.44, lam("#8a6a4a"));
    for (let i = 0; i < 8; i++) plane(g, 0.26, 0.34, 0.38 + (i % 4) * 0.36, 1.92 - Math.floor(i / 4) * 0.42, -2.41,
      lam(["#e8e2d4", "#f4d98a", "#c8d8e8", "#e8c8c8"][i % 4]), (i - 3) * 0.04);
    windowUnit(g, -2.6, 2.45, -2.44, 1.9, 0.85);
    windowUnit(g, 1.4, 2.45, -2.44, 1.9, 0.85);
    // bench + trophy case hint
    box(g, 1.8, 0.07, 0.45, 2.9, 0.46, -1.5, lam("#ffffff", woodTex("bench", "#7d5c3a", "50,34,18")));
    box(g, 0.08, 0.46, 0.4, 2.15, 0.23, -1.5, lam("#3e4a56")); box(g, 0.08, 0.46, 0.4, 3.65, 0.23, -1.5, lam("#3e4a56"));
  }
  // ---------- CLASSROOM ----------
  {
    const g = roomShell(R, SET_X.classroom, "#93a0ae", "#8492a2", lam("#b0a894", rep(planks(), 3, 2.4)));
    // board + teacher desk
    box(g, 3.4, 1.35, 0.06, -0.6, 1.85, -2.44, lam("#33523f"));
    box(g, 3.55, 0.08, 0.09, -0.6, 2.56, -2.43, lam("#6e4f30")); box(g, 3.55, 0.08, 0.12, -0.6, 1.14, -2.42, lam("#6e4f30"));
    for (let i = 0; i < 5; i++) box(g, 0.7 + (i % 3) * 0.35, 0.035, 0.02, -1.7 + (i % 2) * 1.3, 2.25 - i * 0.19, -2.4, lam("#b9cdc0"));
    const wood = lam("#ffffff", woodTex("tdesk", "#7d5c3a", "50,34,18"));
    box(g, 1.6, 0.08, 0.75, -0.6, 0.78, -1.55, wood);
    box(g, 1.5, 0.68, 0.65, -0.6, 0.38, -1.55, lam("#6e5136"));
    chairAt(g, -0.6, -2.15, 0.1, wood);
    // student desks 3x3
    for (let rI = 0; rI < 3; rI++) for (let cI = 0; cI < 3; cI++) {
      const x = -1.9 + cI * 1.55, z = -0.35 + rI * 1.15;
      box(g, 0.95, 0.06, 0.6, x, 0.74, z, lam("#c8b490"));
      box(g, 0.85, 0.6, 0.5, x, 0.38, z, lam("#8a94a2"));
      chairAt(g, x, z + 0.58, Math.PI + (cI - 1) * 0.08, wood);
      if ((rI + cI) % 2 === 0) box(g, 0.34, 0.04, 0.26, x + 0.12, 0.79, z, lam(["#a83a3a", "#3a5a7a", "#c89a3a"][(rI + cI) % 3]), 0.2);
    }
    windowUnit(g, 2.9, 1.95, -2.44, 1.6, 1.5);
    const clock = cyl(g, 0.2, 0.2, 0.045, 1.55, 2.66, -2.42, lam("#e8e2d4")); clock.rotation.x = Math.PI / 2;
    plane(g, 0.66, 0.88, -3.3, 1.95, -2.44, lam("#ffffff", posterTex("cposter", "#3a5a7a", "#f4d98a", 1)));
  }
  // ---------- STREET / FRIEND'S DOOR ----------
  {
    const g = new THREE.Group(); g.position.x = SET_X.street; R.add(g);
    ground(g, 16, 12, 0, 1.5, lam("#a9b596", rep(grass(), 5, 4)));
    ground(g, 16, 2.6, 0, 4.6, lam("#6a7076", rep(cobble(), 6, 1)), 0.01); // road
    ground(g, 1.3, 5.4, -0.6, 1.2, lam("#a89a84", rep(cobble(), 1, 4)), 0.02); // path
    // house facade
    box(g, 6.4, 3.6, 0.3, -0.6, 1.8, -2.2, lam("#d8c4b4", rep(brick(), 3, 1.6)));
    const rf = box(g, 7.0, 0.18, 2.2, -0.6, 3.95, -1.7, lam("#ffffff", rep(roof("#7a4a3a"), 3, 1))); rf.rotation.x = 0.42;
    // door + frame + step + porch light
    plane(g, 1.0, 2.24, -0.6, 1.12, -2.14, lam("#241c20")); // dark interior
    box(g, 1.14, 0.1, 0.14, -0.6, 2.3, -2.02, lam("#e8e2d4"));
    box(g, 0.1, 2.3, 0.14, -1.12, 1.15, -2.02, lam("#e8e2d4"));
    box(g, 0.1, 2.3, 0.14, -0.08, 1.15, -2.02, lam("#e8e2d4"));
    const doorPivot = new THREE.Group(); doorPivot.position.set(-1.06, 0, -1.98); g.add(doorPivot);
    box(doorPivot, 0.92, 2.18, 0.07, 0.46, 1.09, 0, lam("#4a6e5a"));
    box(doorPivot, 0.6, 0.7, 0.03, 0.46, 1.55, 0.05, lam("#3e5e4c"));
    sph(doorPivot, 0.04, 0.82, 1.05, 0.07, lam("#d8a83a"));
    dyn.streetDoor = doorPivot;
    box(g, 1.3, 0.14, 0.6, -0.6, 0.07, -1.72, lam("#9aa2a8"));
    const porch = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.6, 0.8) }); glows.push(porch);
    sph(g, 0.06, 0.25, 2.35, -1.95, porch);
    // windows with warm interiors
    for (const x of [-2.6, 1.5]) {
      const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.15, 0.92, 0.62) }); glows.push(wm);
      plane(g, 1.05, 1.15, x, 1.85, -2.03, wm);
      box(g, 1.17, 0.08, 0.1, x, 2.47, -2.02, lam("#e8e2d4")); box(g, 1.17, 0.08, 0.12, x, 1.23, -2.02, lam("#e8e2d4"));
      box(g, 0.05, 1.15, 0.06, x, 1.85, -2.0, lam("#e8e2d4")); box(g, 1.05, 0.05, 0.06, x, 1.85, -2.0, lam("#e8e2d4"));
    }
    // fence, tree, lamp, neighbour silhouettes
    for (let i = 0; i < 12; i++) { const x = -4.4 + i * 0.72; if (Math.abs(x + 0.6) < 0.85) continue; box(g, 0.09, 0.85, 0.04, x, 0.43, 0.85, lam("#e2dcc8")); }
    box(g, 8.6, 0.07, 0.04, -0.6, 0.68, 0.87, lam("#e2dcc8"));
    tree(g, 3.7, -0.5, 1.1); tree(g, -4.2, -0.6, 1.0, "#557a4a");
    cyl(g, 0.04, 0.05, 2.9, 3.6, 1.45, 3.4, lam("#3e4a56"));
    const lampM = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.0) }); glows.push(lampM);
    sph(g, 0.11, 3.6, 3.0, 3.4, lampM);
    for (const [x, c] of [[-6.8, "#5d6a7c"], [6.0, "#6a5f68"]] as const) {
      box(g, 4.2, 3.0, 0.3, x, 1.5, -3.1, lam(c));
      const r2 = box(g, 4.6, 0.16, 1.8, x, 3.3, -2.2, lam("#5a4a44")); r2.rotation.x = 0.42;
    }
    // sky backdrop
    glowPlane(g, 56, 20, 0, 6, -14);
  }
  // ---------- STAIRWELL ----------
  {
    const g = roomShell(R, SET_X.stairwell, "#7c8896", "#6e7a88", lam("#8d99a4", rep(plaster("stfloor", "#7d8894"), 4, 3)));
    const stepM = lam("#9aa2a8"), railM = lam("#3e4a56");
    for (let i = 0; i < 9; i++) box(g, 1.7, 0.16, 0.34, -1.6, 0.1 + i * 0.19, -0.4 - i * 0.32, stepM);
    box(g, 1.7, 0.16, 1.1, -1.6, 1.78, -3.4, stepM); // landing (clips back wall, fine)
    for (let i = 0; i < 9; i++) cyl(g, 0.022, 0.022, 0.85, -0.82, 0.55 + i * 0.19, -0.4 - i * 0.32, railM);
    const rail = cyl(g, 0.035, 0.035, 3.3, -0.82, 1.55, -1.68, railM); rail.rotation.x = Math.atan2(8 * 0.32, 8 * 0.19) - Math.PI / 2 + 0.0; rail.rotation.x = -0.53;
    windowUnit(g, 1.8, 2.1, -2.44, 1.4, 1.6);
    box(g, 0.95, 2.2, 0.08, 3.4, 1.1, -2.44, lam("#ffffff", woodTex("sdoor", "#8a6a44", "58,40,22")));
    box(g, 1.4, 0.9, 0.05, 0.6, 1.8, -2.44, lam("#8a6a4a"));
    for (let i = 0; i < 6; i++) plane(g, 0.28, 0.36, 0.12 + (i % 3) * 0.44, 1.98 - Math.floor(i / 3) * 0.44, -2.41, lam(["#e8e2d4", "#f4d98a", "#c8d8e8"][i % 3]), (i - 2) * 0.05);
  }
  // ---------- ROOFTOPS (sunrise reset motif) ----------
  {
    const g = new THREE.Group(); g.position.x = SET_X.rooftops; R.add(g);
    glowPlane(g, 72, 26, 0, 7, -17);
    // hero roof foreground
    const hero = box(g, 9, 0.25, 6, 0, -0.35, 0.5, lam("#c0a08c", rep(roof("#8a5540"), 2.5, 1.8))); hero.rotation.x = 0.1;
    box(g, 0.55, 1.1, 0.55, -2.6, 0.35, -0.9, lam("#ffffff", rep(brick(), 1, 1)));
    box(g, 0.7, 0.12, 0.7, -2.6, 0.95, -0.9, lam("#6a7076"));
    cyl(g, 0.02, 0.02, 1.5, 2.8, 0.6, -1.2, lam("#3e4a56"));
    box(g, 0.7, 0.04, 0.04, 2.8, 1.2, -1.2, lam("#3e4a56"));
    // mid + far rooftops
    const rows: [number, number, string][] = [[-4.5, -0.5, "#5d6a80"], [0.5, -0.9, "#66738a"], [5, -0.4, "#5d6a80"], [-7, -1.6, "#4c5a70"], [-1.5, -2.0, "#54637a"], [4, -1.8, "#4c5a70"], [8.5, -1.4, "#54637a"]];
    for (const [x, y, c] of rows) {
      box(g, 4.0, 3.6, 0.4, x, y - 0.4, -6.2, lam(c));
      const r = box(g, 4.4, 0.16, 1.7, x, y + 1.62, -5.75, lam("#7a5546")); r.rotation.x = 0.45;
      box(g, 0.42, 0.85, 0.42, x + 1.2, y + 1.85, -6.1, lam("#6a5a52"));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
        const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 0.9, 0.55) }); glows.push(wm);
        plane(g, 0.44, 0.58, x - 1.15 + i * 1.15, y + 0.55 - j * 1.25, -5.98, wm);
      }
    }
    tree(g, -4.6, 1.8, 1.1, "#3f5e3c"); tree(g, 4.8, 2.2, 0.9, "#3f5e3c");
  }
  // ---------- FIELD (race / golden hand-holding) ----------
  {
    const g = new THREE.Group(); g.position.x = SET_X.field; R.add(g);
    ground(g, 20, 14, 0, 1, lam("#a9b596", rep(grass(), 6, 4)));
    // track lanes
    for (let i = 0; i < 4; i++) ground(g, 16, 0.07, 0, -0.6 + i * 0.85, lam("#e8e2d4"), 0.015);
    ground(g, 0.14, 3.4, 1.8, 0.68, lam("#f4f0e2"), 0.02); // finish line
    for (const z of [-0.9, 2.3]) { cyl(g, 0.04, 0.04, 1.7, 1.8, 0.85, z, lam("#c8553a")); sph(g, 0.07, 1.8, 1.74, z, lam("#f4d98a")); }
    // podium
    box(g, 0.62, 0.55, 0.62, -2.6, 0.28, -1.6, lam("#d8a83a"));
    box(g, 0.62, 0.38, 0.62, -3.3, 0.19, -1.6, lam("#b8bcc2"));
    box(g, 0.62, 0.26, 0.62, -1.9, 0.13, -1.6, lam("#b07a4a"));
    // fence + trees + school block silhouette
    for (let i = 0; i < 16; i++) box(g, 0.08, 0.9, 0.04, -7 + i * 0.95, 0.45, -3.4, lam("#d8d2c2"));
    box(g, 15, 0.07, 0.04, 0, 0.72, -3.42, lam("#d8d2c2"));
    tree(g, -5.2, -2.6, 1.3); tree(g, 5.6, -2.4, 1.15, "#557a4a"); tree(g, 7.4, 0.8, 1.0);
    box(g, 9, 3.4, 0.4, 1.5, 1.7, -6.5, lam("#8a94a4"));
    for (let i = 0; i < 6; i++) {
      const wm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.05, 0.95, 0.75) }); glows.push(wm);
      plane(g, 0.85, 1.05, -1.8 + i * 1.35, 2.0, -6.28, wm);
    }
    glowPlane(g, 64, 24, 0, 7, -16);
  }

  // ---------- FICTION-04 DRESSING: park bench/bush, tea stall, school gate, pavement ----------
  {
    const g = new THREE.Group(); g.position.x = SET_X.field; R.add(g);
    const wood = lam("#ffffff", woodTex("benchwood", "#8a6844", "58,38,20"));
    const iron = lam("#2e3a34");
    // hero park bench at origin area (seat y .46)
    for (const dz of [-0.16, 0, 0.16]) box(g, 1.9, 0.045, 0.13, 0, 0.46, dz, wood);
    for (const dy of [0.68, 0.86]) box(g, 1.9, 0.13, 0.04, 0, dy, -0.24, wood);
    for (const dx of [-0.85, 0.85]) { box(g, 0.07, 0.46, 0.5, dx, 0.23, 0, iron); box(g, 0.07, 0.95, 0.07, dx, 0.48, -0.24, iron); }
    // second bench right (crush's bench in flashback)
    for (const dz of [-0.16, 0, 0.16]) box(g, 1.9, 0.045, 0.13, 2.6, 0.46, -0.5 + dz, wood);
    for (const dy of [0.68, 0.86]) box(g, 1.9, 0.13, 0.04, 2.6, dy, -0.74, wood);
    for (const dx of [1.75, 3.45]) { box(g, 0.07, 0.46, 0.5, dx, 0.23, -0.5, iron); box(g, 0.07, 0.95, 0.07, dx, 0.48, -0.74, iron); }
    // bush he falls into + path
    sph(g, 0.62, -1.7, 0.42, 0.55, lam("#3f6e3c")); sph(g, 0.48, -2.15, 0.34, 0.35, lam("#4a7a44")); sph(g, 0.44, -1.3, 0.32, 0.8, lam("#557a4a"));
    ground(g, 12, 1.5, 0, 1.55, lam("#c2b096", rep(cobble(), 6, 1)), 0.02);
    tree(g, -3.6, -1.4, 1.25); tree(g, 4.4, -1.2, 1.1, "#557a4a");
    // lamp post
    cyl(g, 0.035, 0.045, 2.7, -2.9, 1.35, 1.3, lam("#3e4a56"));
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.6, 1.0) }); glows.push(lm);
    sph(g, 0.1, -2.9, 2.8, 1.3, lm);
  }
  {
    const g = new THREE.Group(); g.position.x = SET_X.street; R.add(g);
    // pavement strip in front of houses (walk route)
    ground(g, 16, 1.7, 0, 2.15, lam("#b8b0a0", rep(cobble(), 8, 1)), 0.025);
    ground(g, 16, 0.14, 0, 3.02, lam("#e8e2d4"), 0.03); // kerb line
    // tea stall right side
    const wood = lam("#ffffff", woodTex("stallwood", "#7d5c3a", "50,34,18"));
    box(g, 1.7, 0.95, 0.8, 3.1, 0.48, -0.9, wood);
    box(g, 1.85, 0.06, 0.95, 3.1, 0.99, -0.9, lam("#5a4632"));
    for (const dx of [2.35, 3.85]) cyl(g, 0.035, 0.035, 1.15, dx, 1.55, -1.25, lam("#3e4a56"));
    const canopy = box(g, 2.0, 0.06, 1.25, 3.1, 2.16, -0.95, lam("#c8553a")); canopy.rotation.x = 0.16;
    cyl(g, 0.16, 0.13, 0.3, 2.75, 1.17, -0.95, lam("#b9c2cc")); // kettle pot
    for (let i = 0; i < 4; i++) cyl(g, 0.045, 0.038, 0.09, 3.25 + i * 0.16, 1.07, -0.7, lam("#e8e2d4"));
    // school gate left: pillars + arch sign
    box(g, 0.42, 2.5, 0.42, -3.6, 1.25, -1.1, lam("#8a5a4a", rep(brick(), 1, 2)));
    box(g, 0.42, 2.5, 0.42, -1.7, 1.25, -1.1, lam("#8a5a4a", rep(brick(), 1, 2)));
    box(g, 2.5, 0.4, 0.3, -2.65, 2.62, -1.1, lam("#4a5a6e"));
    for (let i = 0; i < 7; i++) box(g, 0.05, 1.7, 0.05, -3.3 + i * 0.22, 0.85, -1.1, lam("#2e3a44"));
    // moving boxes near crush house (shifted in)
    box(g, 0.62, 0.5, 0.5, 1.9, 0.25, -1.55, lam("#b08a5a")); box(g, 0.5, 0.42, 0.44, 1.95, 0.71, -1.5, lam("#c09a68"), 0.2);
    box(g, 0.55, 0.45, 0.48, 2.55, 0.23, -1.7, lam("#a87f52"), -0.15);
  }

  // ---------- ENGAGEMENT DRESSING: flowers, props, foreground parallax ----------
  {
    // park: flower beds, picnic blanket + ball, kite in tree, foreground lamp/branch
    const g = new THREE.Group(); g.position.x = SET_X.field; R.add(g);
    const cols = ["#e87a9a", "#f4d98a", "#e85a4a", "#b48ce8", "#ffffff"];
    for (let i = 0; i < 26; i++) {
      const x = -3.4 + (i % 13) * 0.55, z = i < 13 ? -1.55 : 2.15;
      sph(g, 0.055, x, 0.16, z + ((i * 37) % 10) / 40, lam(cols[i % 5]));
      cyl(g, 0.012, 0.012, 0.16, x, 0.08, z + ((i * 37) % 10) / 40, lam("#4a7a44"));
    }
    const blanket = box(g, 1.5, 0.03, 1.05, 3.3, 0.03, 1.35, lam("#c8553a")); blanket.rotation.y = 0.3;
    box(g, 1.5, 0.035, 0.24, 3.3, 0.035, 1.35, lam("#f4ecd8")).rotation.y = 0.3;
    sph(g, 0.17, -2.75, 0.17, 1.7, lam("#e8a83a")); sph(g, 0.17, -2.75, 0.17, 1.7, lam("#c8553a")).scale.set(1, 0.45, 1);
    const kite = box(g, 0.42, 0.55, 0.03, -3.45, 2.55, -1.25, lam("#e87a9a")); kite.rotation.z = 0.5;
    cyl(g, 0.04, 0.05, 3.1, -3.9, 1.55, 3.1, lam("#2e3a34")); // foreground lamp (parallax)
    const lm2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.6, 1.0) }); glows.push(lm2);
    sph(g, 0.11, -3.9, 3.18, 3.1, lm2);
    sph(g, 0.75, 4.35, 3.05, 2.9, lam("#3f6e3c")); sph(g, 0.55, 3.8, 2.8, 3.05, lam("#4a7a44")); // fg branch corner
  }
  {
    // street: flower pots, tea-stall sign, bunting, foreground lamp + bush corner
    const g = new THREE.Group(); g.position.x = SET_X.street; R.add(g);
    const cols = ["#e87a9a", "#f4d98a", "#e85a4a", "#ffffff"];
    for (let i = 0; i < 18; i++) {
      const x = -4.1 + i * 0.48;
      if (Math.abs(x + 0.6) < 0.75) continue;
      sph(g, 0.05, x, 0.13, 0.62 + ((i * 29) % 10) / 50, lam(cols[i % 4]));
    }
    for (const x of [-1.55, 0.45]) { cyl(g, 0.17, 0.13, 0.3, x, 0.15, -1.55, lam("#b8623a"));
      sph(g, 0.21, x, 0.44, -1.55, lam("#4a7a44")); sph(g, 0.07, x + 0.1, 0.56, -1.45, lam("#e87a9a")); }
    box(g, 1.25, 0.34, 0.05, 3.1, 2.52, -0.95, lam("#f4ecd8")); // tea stall sign board
    box(g, 1.05, 0.1, 0.06, 3.1, 2.52, -0.94, lam("#c8553a"));
    for (let i = 0; i < 9; i++) { // bunting across street (foreground-top parallax)
      const x = -3.6 + i * 0.9, y = 3.15 - Math.sin((i / 8) * Math.PI) * 0.32;
      const tri = box(g, 0.3, 0.36, 0.02, x, y, 2.85, lam(cols[i % 4])); tri.rotation.z = 0.12 * Math.sin(i * 2.1);
    }
    cyl(g, 0.04, 0.05, 3.1, 4.15, 1.55, 3.2, lam("#2e3a34"));
    const lm3 = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.0, 1.6, 1.0) }); glows.push(lm3);
    sph(g, 0.11, 4.15, 3.18, 3.2, lm3);
    sph(g, 0.7, -4.4, 0.42, 3.0, lam("#3f6e3c")); sph(g, 0.5, -3.85, 0.34, 3.15, lam("#4a7a44"));
  }
  {
    // corridor: extra posters + plant + trophy shelf sparkle
    const g = new THREE.Group(); g.position.x = SET_X.corridor; R.add(g);
    plane(g, 0.66, 0.88, -3.85, 1.9, -2.44, lam("#ffffff", posterTex("cposter2", "#7a4a3a", "#f0d8a8", 2)));
    cyl(g, 0.16, 0.12, 0.34, 3.95, 0.17, -1.7, lam("#b8623a"));
    sph(g, 0.3, 3.95, 0.62, -1.7, lam("#4a7a44")); sph(g, 0.2, 3.75, 0.85, -1.6, lam("#5d8a52"));
  }
}
