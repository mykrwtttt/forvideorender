// Shared set-building kit: painted textures + primitive helpers (extracted from world.ts).
import * as THREE from "three";
import { ctex, rep } from "./paint";

export const plaster = (key: string, base: string) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  // LOCAL fix: subtler blotches (sample walls read blotchy/dark)
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,244,224" : "18,22,38"},${0.015 + r() * 0.035})`; const s = 10 + r() * 60; g.beginPath(); g.ellipse(r() * 512, r() * 512, s, s * 0.55, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(20,24,40,${0.03 + r() * 0.05})`; g.lineWidth = 1 + r() * 2; g.beginPath(); const x = r() * 512; g.moveTo(x, r() * 200); g.lineTo(x + (r() - 0.5) * 30, 300 + r() * 212); g.stroke(); }
});
export const woodTex = (key: string, base: string, dark: string) => ctex(key, 512, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${dark},${0.08 + r() * 0.16})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const y = r() * 256; g.moveTo(0, y); g.bezierCurveTo(170, y + (r() - 0.5) * 14, 340, y + (r() - 0.5) * 14, 512, y + (r() - 0.5) * 8); g.stroke(); }
  for (let i = 0; i < 7; i++) { const x = r() * 512, y = r() * 256; g.strokeStyle = `rgba(${dark},0.35)`; for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(x, y, k * 5, k * 3, 0, 0, 7); g.stroke(); } }
});
export const tileTex = () => ctex("tiles", 512, 256, (g, r) => {
  g.fillStyle = "#7d8b96"; g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
    const v = 0.92 + r() * 0.16; g.fillStyle = `rgb(${Math.round(126 * v)},${Math.round(142 * v)},${Math.round(152 * v)})`;
    g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
    g.fillStyle = "rgba(255,240,214,0.10)"; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 12);
  }
});
export const photoTex = (key: string, seed: number) => ctex(key, 256, 320, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 320); grad.addColorStop(0, "#c8b490"); grad.addColorStop(1, "#8a7a5e");
  g.fillStyle = grad; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "rgba(90,110,120,0.55)"; g.fillRect(0, 210, 256, 110);
  const figure = (cx: number, cy: number, s: number, col: string, bun: boolean) => {
    g.strokeStyle = "#241726"; g.lineWidth = 5 * s; g.beginPath(); g.moveTo(cx, cy + 34 * s); g.lineTo(cx, cy + 105 * s);
    g.moveTo(cx, cy + 52 * s); g.lineTo(cx - 30 * s, cy + 86 * s); g.moveTo(cx, cy + 52 * s); g.lineTo(cx + 30 * s, cy + 86 * s);
    g.moveTo(cx, cy + 105 * s); g.lineTo(cx - 22 * s, cy + 150 * s); g.moveTo(cx, cy + 105 * s); g.lineTo(cx + 22 * s, cy + 150 * s); g.stroke();
    g.fillStyle = col; g.beginPath(); g.moveTo(cx - 24 * s, cy + 40 * s); g.lineTo(cx + 24 * s, cy + 40 * s); g.lineTo(cx + 18 * s, cy + 108 * s); g.lineTo(cx - 18 * s, cy + 108 * s); g.closePath(); g.fill();
    g.fillStyle = "#fbeadf"; g.beginPath(); g.arc(cx, cy, 30 * s, 0, 7); g.fill(); g.strokeStyle = "#241726"; g.lineWidth = 4 * s; g.stroke();
    if (bun) { g.fillStyle = "#4a3a34"; g.beginPath(); g.arc(cx + 24 * s, cy - 24 * s, 13 * s, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy - 8 * s, 30 * s, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(cx, cy - 8 * s); g.fill(); }
    g.fillStyle = "#241726"; g.beginPath(); g.arc(cx - 10 * s, cy + 2 * s, 3.4 * s, 0, 7); g.arc(cx + 10 * s, cy + 2 * s, 3.4 * s, 0, 7); g.fill();
    g.strokeStyle = "#241726"; g.lineWidth = 3.4 * s; g.beginPath(); g.arc(cx, cy + 10 * s, 11 * s, 0.25, Math.PI - 0.25); g.stroke();
  };
  figure(82, 108, 1.05, "#4f7d7a", true);
  figure(168, 118 + (seed % 3) * 8, 0.78 + (seed % 3) * 0.12, "#f3ead8", false);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(60,44,26,${r() * 0.12})`; g.fillRect(r() * 256, r() * 320, 2, 2); }
});
export const dawnTex = () => ctex("dawn", 512, 512, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#8fa8c8"); grad.addColorStop(0.45, "#d9b48c"); grad.addColorStop(0.75, "#f4c47e"); grad.addColorStop(1, "#e89a5a");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  const sun = g.createRadialGradient(330, 380, 8, 330, 380, 190);
  sun.addColorStop(0, "rgba(255,246,214,1)"); sun.addColorStop(0.25, "rgba(255,214,150,0.75)"); sun.addColorStop(1, "rgba(255,190,120,0)");
  g.fillStyle = sun; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(74,84,110,0.85)";
  g.beginPath(); g.moveTo(0, 512); g.lineTo(0, 430); g.lineTo(90, 392); g.lineTo(190, 428); g.lineTo(280, 398); g.lineTo(390, 436); g.lineTo(512, 406); g.lineTo(512, 512); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,220,160,0.9)";
  for (let i = 0; i < 26; i++) g.fillRect(20 + r() * 470, 428 + r() * 58, 5, 7);
});
export const nightTex = () => ctex("nightwin", 512, 512, (g, r) => {
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#1c2a44"); grad.addColorStop(0.7, "#2c3c58"); grad.addColorStop(1, "#3a4a66");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#f4ecd8"; g.beginPath(); g.arc(392, 108, 34, 0, 7); g.fill();
  g.fillStyle = "rgba(28,42,68,0.9)"; g.beginPath(); g.arc(372, 96, 30, 0, 7); g.fill();
  g.fillStyle = "rgba(255,246,220,0.9)";
  for (let i = 0; i < 90; i++) g.fillRect(r() * 512, r() * 340, 2.4, 2.4);
  g.fillStyle = "rgba(16,22,38,0.95)";
  g.beginPath(); g.moveTo(0, 512); g.lineTo(0, 438); g.lineTo(110, 402); g.lineTo(220, 436); g.lineTo(330, 406); g.lineTo(440, 442); g.lineTo(512, 418); g.lineTo(512, 512); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,214,150,0.95)";
  for (let i = 0; i < 22; i++) g.fillRect(20 + r() * 470, 440 + r() * 52, 5, 7);
});
export const rugTex = () => ctex("rug", 512, 384, (g, r) => {
  g.fillStyle = "#6e4a4a"; g.fillRect(0, 0, 512, 384);
  g.strokeStyle = "#c8a878"; g.lineWidth = 8; g.strokeRect(22, 22, 468, 340); g.lineWidth = 3; g.strokeRect(46, 46, 420, 292);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) {
    g.save(); g.translate(82 + x * 58, 82 + y * 56); g.rotate(Math.PI / 4);
    g.fillStyle = (x + y) % 2 ? "rgba(200,168,120,0.5)" : "rgba(120,150,150,0.45)"; g.fillRect(-13, -13, 26, 26); g.restore();
  }
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(20,14,20,${r() * 0.14})`; g.fillRect(r() * 512, r() * 384, 3, 2); }
});
export const posterTex = (key: string, bg: string, fg: string, kind: number) => ctex(key, 256, 340, (g, r) => {
  g.fillStyle = bg; g.fillRect(0, 0, 256, 340);
  g.fillStyle = fg;
  if (kind === 0) { // rocket
    g.beginPath(); g.ellipse(128, 150, 42, 92, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(86, 220); g.lineTo(52, 292); g.lineTo(104, 262); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(170, 220); g.lineTo(204, 292); g.lineTo(152, 262); g.closePath(); g.fill();
    g.fillStyle = bg; g.beginPath(); g.arc(128, 128, 24, 0, 7); g.fill();
  } else if (kind === 1) { // mountain sun
    g.beginPath(); g.arc(178, 88, 36, 0, 7); g.fill();
    g.beginPath(); g.moveTo(8, 320); g.lineTo(96, 150); g.lineTo(160, 250); g.lineTo(206, 180); g.lineTo(252, 320); g.closePath(); g.fill();
  } else { // music notes
    for (const [x, y, s] of [[70, 240, 1], [140, 170, 1.25], [196, 260, 0.9]] as const) {
      g.beginPath(); g.ellipse(x, y, 22 * s, 16 * s, -0.4, 0, 7); g.fill();
      g.fillRect(x + 18 * s, y - 96 * s, 7 * s, 96 * s);
      g.beginPath(); g.moveTo(x + 18 * s, y - 96 * s); g.quadraticCurveTo(x + 62 * s, y - 84 * s, x + 56 * s, y - 44 * s); g.quadraticCurveTo(x + 44 * s, y - 66 * s, x + 25 * s, y - 70 * s); g.closePath(); g.fill();
    }
  }
  for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(20,16,30,${r() * 0.1})`; g.fillRect(r() * 256, r() * 340, 2, 2); }
});

// ---------------- primitive helpers ----------------
export const lam = (color: string, map?: THREE.Texture) => new THREE.MeshLambertMaterial({ color, ...(map ? { map } : {}) });
export const box = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, ry = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; m.castShadow = true;
  parent.add(m); return m;
};
export const cyl = (parent: THREE.Object3D, r0: number, r1: number, h: number, x: number, y: number, z: number, mat: THREE.Material, seg = 20) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
  m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = true;
  parent.add(m); return m;
};
export const sph = (parent: THREE.Object3D, r: number, x: number, y: number, z: number, mat: THREE.Material) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m); return m;
};
export const plane = (parent: THREE.Object3D, w: number, h: number, x: number, y: number, z: number, mat: THREE.Material, ry = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true;
  parent.add(m); return m;
};
export const ground = (parent: THREE.Object3D, w: number, d: number, x: number, z: number, mat: THREE.Material, y = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  parent.add(m); return m;
};
export { rep };
