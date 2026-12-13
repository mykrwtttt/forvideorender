// Fiction-04 staging: headphone story. QA FIX ROUND 2 — every narrated event is shown
// with a readable visual (slap star, shoelace, wave, hiccup, spoon, lap pat, head ON lap,
// fart puff+rings, drool, burp, held headphones, dance, implied truck, aftermath).
// Standing rules: girl pretty/cute blush+lashes; NO harsh lines radiating from heads
// (soft dots/sweat/blush/hearts/rings ok); truck implied only, never impact/body.
import { Pen, fxPuff, fxBurst, fxNote, Expr } from "./toon";
import { Stage, CamInfo, stand, walk, exprMorph, keys, FPS, clamp01, V3, Opt } from "./cast";
import { ME, ME_OFF, CRUSH, FRIEND, folk, Mood } from "./castdefs";
import { SET_X, SetName } from "./sets";
import { L, TOTAL } from "./lines";

export type Shot = {
  t0: number; t1: number; mood: Mood; fov?: number; set: SetName;
  cam: [V3, V3, V3, V3];
  stage: (ci: CamInfo, t: number, f: number) => Stage;
};
type StageFn = (ci: CamInfo, t: number, f: number) => Stage;

const F = (s: number) => Math.round(s * FPS);
const em = (f: number, seq: [number, Expr, number?][]) =>
  exprMorph(f, seq.map(([s, e, d]) => [F(s), e, d] as [number, Expr, number?]));
const kk = (f: number, ks: [number, number][]) => keys(f, ks.map(([s, v]) => [F(s), v] as [number, number]));
const seg = (t: number, t0: number, t1: number) => clamp01((t - t0) / (t1 - t0));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const ls = (n: number) => L(n)[0];
const le = (n: number) => L(n)[1];
const q2 = (v: number) => Math.round(v * 20) / 20;

function S(set: SetName, t0: number, t1: number, mood: Mood,
  cam: [V3, V3, V3, V3], stage: StageFn, fov = 42): Shot {
  const ox = SET_X[set];
  const off = (v: V3): V3 => [v[0] + ox, v[1], v[2]];
  return { t0, t1, mood, fov, set, cam: [off(cam[0]), off(cam[1]), off(cam[2]), off(cam[3])], stage };
}
function local(set: SetName, fn: (out: Stage, ci: CamInfo, t: number, f: number) => void): StageFn {
  const ox = SET_X[set];
  return (ci, t, f) => {
    const out: Stage = { places: [], fx: [] };
    fn(out, ci, t, f);
    for (const p of out.places) p.x += ox;
    for (const p of out.fx) p.x += ox;
    return out;
  };
}
const talkAt = (t: number, t0: number, t1: number) => (t > t0 && t < t1 ? Math.abs(Math.sin(t * 17)) * 0.8 : 0);

// ---------------- fx helpers ----------------
/** soft pink whisper dots drifting from her mouth (x,y) toward his earcup (+x) */
const wisp = (out: Stage, t: number, x: number, y: number, z: number, big = 1) => {
  for (let k = 0; k < 5; k++) {
    const u = ((t * 0.5 + k * 0.22) % 1), kq = Math.round(u * 16) / 16;
    out.fx.push({ key: `dot${kq}`, cw: 90, ch: 90, mode: "soft", tint: 1.05,
      x: x + u * 0.42 * big, y: y + 0.05 * Math.sin(u * 7 + k * 2) + u * 0.04, z, w: 0.13 * big, h: 0.13 * big,
      draw: (p: Pen) => { const g = p.g; g.globalAlpha = 0.75 * Math.sin(Math.PI * kq);
        g.fillStyle = "#f2a8c0"; g.beginPath(); g.arc(45, 45, 22, 0, 7); g.fill();
        g.fillStyle = "#ffd9e6"; g.beginPath(); g.arc(45, 45, 11, 0, 7); g.fill(); g.globalAlpha = 1; } });
  }
};
const heart = (out: Stage, x: number, y: number, z: number, w: number, t: number, col = "#d84a5a", pulse = 0.12) => {
  const s = w * (1 + pulse * Math.sin(t * 6));
  out.fx.push({ key: `heart${col}`, cw: 200, ch: 200, x, y, z, w: s, h: s,
    draw: (p: Pen) => { const g = p.g; g.fillStyle = col; g.strokeStyle = "#241726"; g.lineWidth = 9; g.lineJoin = "round";
      g.beginPath(); g.moveTo(100, 168);
      g.bezierCurveTo(16, 104, 30, 26, 72, 30); g.bezierCurveTo(94, 32, 100, 50, 100, 62);
      g.bezierCurveTo(100, 50, 106, 32, 128, 30); g.bezierCurveTo(170, 26, 184, 104, 100, 168);
      g.fill(); g.stroke(); } });
};
const steam = (out: Stage, t: number, x: number, y: number, z: number, size = 0.3) => {
  for (let k = 0; k < 3; k++) {
    const u = ((t * 0.9 + k * 0.36) % 1), kq = Math.round(u * 16) / 16;
    out.fx.push({ key: `stm${kq}`, cw: 140, ch: 140, mode: "soft", tint: 0.95,
      x: x + (k - 1) * 0.09, y: y + 0.3 * u, z, w: size * (0.55 + 0.7 * u), h: size * (0.55 + 0.7 * u),
      draw: (p: Pen) => { p.g.globalAlpha = 0.55 * (1 - u); fxPuff(p, kq); p.g.globalAlpha = 1; } });
  }
};
const bubble = (out: Stage, x: number, y: number, z: number, w: number, text: string, col = "#2c2c3a") => {
  out.fx.push({ key: `bub${text}${col}`, cw: 420, ch: 240, x, y, z, w, h: w * 0.57,
    draw: (p: Pen) => { const g = p.g;
      p.ell(210, 100, 196, 86, "#f6f1e2", 8); p.poly([[150, 172], [196, 168], [128, 232]], "#f6f1e2", 7);
      g.fillStyle = col; g.font = `bold ${text.length > 4 ? 62 : 92}px 'DejaVu Sans', sans-serif`; g.textAlign = "center";
      g.fillText(text, 210, 132); } });
};
const dayStamp = (out: Stage, x: number, y: number, z: number, w: number, label: string) => {
  out.fx.push({ key: `day${label}`, cw: 420, ch: 190, x, y, z, w, h: w * 0.45, rot: -0.05,
    draw: (p: Pen) => { const g = p.g;
      p.poly([[16, 16], [404, 16], [404, 174], [16, 174]], "#f4ecd8", 8);
      p.poly([[16, 16], [404, 16], [404, 66], [16, 66]], "#a83a3a", 5);
      g.fillStyle = "#ffffff"; g.font = "bold 34px 'DejaVu Sans', sans-serif"; g.textAlign = "center";
      g.fillText("MORNING WALK", 210, 52);
      g.fillStyle = "#2c2c3a"; g.font = "bold 72px 'DejaVu Sans', sans-serif";
      g.fillText(label, 210, 142); } });
};
const teaCup = (out: Stage, t: number, x: number, y: number, z: number, w = 0.3) => {
  out.fx.push({ key: "teacup2", cw: 200, ch: 200, x, y, z, w, h: w,
    draw: (p: Pen) => { p.poly([[30, 58], [148, 58], [136, 168], [42, 168]], "#e8e2d4", 8);
      p.ell(89, 60, 59, 15, "#a86a3a", 6); p.ell(89, 58, 40, 9, "#c98a4a", 0);
      p.arc(158, 112, 30, 38, -70, 70, 9); p.poly([[30, 96], [144, 96], [141, 122], [34, 122]], "#c8553a", 0); } });
  steam(out, t, x, y + w * 0.55, z, 0.2);
};
const tiffin = (out: Stage, x: number, y: number, z: number, w = 0.42) => {
  out.fx.push({ key: "tiffin2", cw: 300, ch: 230, x, y, z, w, h: w * 0.77,
    draw: (p: Pen) => { p.poly([[34, 84], [266, 84], [252, 210], [48, 210]], "#b9c2cc", 8);
      p.poly([[26, 52], [274, 52], [266, 86], [34, 86]], "#8d99a4", 7);
      p.ell(150, 46, 40, 16, "#6a7682", 6);
      p.ell(108, 80, 34, 15, "#f4d98a", 5); p.ell(192, 80, 32, 15, "#e8a86a", 5);
      p.poly([[34, 140], [262, 140], [258, 162], [38, 162]], "#7d8b96", 0); } });
};
/** BIG spoon with food, angled from her hand toward his mouth */
const spoonBig = (out: Stage, x: number, y: number, z: number, w = 0.62, rot = -0.5) => {
  out.fx.push({ key: "spoonbig", cw: 420, ch: 200, x, y, z, w, h: w * 0.48, rot,
    draw: (p: Pen) => { p.band([[20, 130], [268, 92]], "#aab4be", 17, 5, "round");
      p.ell(330, 84, 76, 52, "#c9d2da", 8); p.ell(330, 78, 56, 36, "#e8eef2", 0);
      p.ell(316, 62, 34, 24, "#f4d98a", 5); p.ell(352, 70, 26, 19, "#e8a86a", 5); p.ell(334, 48, 18, 14, "#7ab648", 4); } });
};
const headlights = (out: Stage, x: number, y: number, z: number, w: number, a: number) => {
  const kq = q2(a);
  out.fx.push({ key: `hl${kq}`, cw: 512, ch: 256, mode: "add", tint: 1.2, x, y, z, w, h: w * 0.5,
    draw: (p: Pen) => { const g = p.g;
      for (const cx of [150, 362]) {
        const grad = g.createRadialGradient(cx, 128, 6, cx, 128, 130);
        grad.addColorStop(0, `rgba(255,250,220,${0.98 * kq})`);
        grad.addColorStop(0.35, `rgba(255,226,160,${0.75 * kq})`);
        grad.addColorStop(1, "rgba(255,200,120,0)");
        g.fillStyle = grad; g.fillRect(cx - 140, 0, 280, 256);
        g.fillStyle = `rgba(255,255,240,${kq})`; g.beginPath(); g.arc(cx, 128, 26, 0, 7); g.fill();
      } } });
};
const crackedPhones = (out: Stage, x: number, y: number, z: number, w = 0.95) => {
  out.fx.push({ key: "cracked", cw: 420, ch: 260, x, y, z, w, h: w * 0.62, rot: -0.1,
    draw: (p: Pen) => { const g = p.g;
      g.strokeStyle = "#16181e"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath();
      g.arc(210, 190, 150, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      g.strokeStyle = "#2e3440"; g.lineWidth = 17; g.beginPath();
      g.arc(210, 190, 150, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      p.ell(66, 196, 52, 62, "#2e3440", 8); p.ell(354, 196, 52, 62, "#2e3440", 8);
      p.ell(66, 196, 26, 32, "#c0392b", 5); p.ell(354, 196, 26, 32, "#c0392b", 5);
      g.strokeStyle = "#e8e2d4"; g.lineWidth = 6; g.beginPath();
      g.moveTo(340, 150); g.lineTo(362, 188); g.lineTo(344, 214); g.lineTo(368, 240); g.stroke(); } });
};
/** headphones held in hand (band + two cups), readable at thumbnail size */
const heldPhones = (out: Stage, x: number, y: number, z: number, w = 0.5, rot = 0.15) => {
  out.fx.push({ key: "heldphones", cw: 360, ch: 320, x, y, z, w, h: w * 0.89, rot,
    draw: (p: Pen) => { const g = p.g;
      g.strokeStyle = "#16181e"; g.lineWidth = 30; g.lineCap = "round"; g.beginPath();
      g.arc(180, 210, 128, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      g.strokeStyle = "#2e3440"; g.lineWidth = 19; g.beginPath();
      g.arc(180, 210, 128, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      p.ell(56, 222, 50, 64, "#2e3440", 8); p.ell(304, 222, 50, 64, "#2e3440", 8);
      p.ell(56, 222, 25, 34, "#c0392b", 5); p.ell(304, 222, 25, 34, "#c0392b", 5); } });
};
const sweat = (out: Stage, t: number, x: number, y: number, z: number) => {
  for (let k = 0; k < 3; k++) {
    const u = ((t * 1.6 + k * 0.37) % 1), kq = Math.round(u * 12) / 12;
    out.fx.push({ key: `sw${kq}`, cw: 80, ch: 110, mode: "soft", tint: 1,
      x: x + (k - 1) * 0.22 + u * (k - 1) * 0.14, y: y + 0.16 * u - 0.3 * u * u, z, w: 0.1, h: 0.14,
      draw: (p: Pen) => { p.g.globalAlpha = 0.9 * (1 - u); p.ell(40, 62, 22, 34, "#9fd4ff", 5); p.g.globalAlpha = 1; } });
  }
};
/** impact star (slap / trip / bush) — age 0..1 */
const star = (out: Stage, x: number, y: number, z: number, w: number, age: number) => {
  if (age < 0 || age > 1) return;
  const kq = q2(age);
  out.fx.push({ key: `burst${kq}`, cw: 500, ch: 500, mode: "soft", x, y, z, w: w * (0.75 + 0.6 * age), h: w * (0.75 + 0.6 * age),
    draw: (p: Pen) => { p.g.globalAlpha = 1 - age * 0.65;
      const pts: [number, number][] = [];
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 92 : 232;
        pts.push([250 + Math.cos(a) * r, 250 + Math.sin(a) * r]); }
      p.poly(pts, "#ffd84a", 13); p.ell(250, 250, 74, 74, "#fff3b0", 9); p.g.globalAlpha = 1; } });
};
/** expanding soft sound rings (fart / burp / horn) — age 0..1, no harsh lines */
const rings = (out: Stage, x: number, y: number, z: number, w: number, age: number, col = "#7ab648") => {
  if (age < 0 || age > 1) return;
  const kq = q2(age);
  out.fx.push({ key: `rings${col}${kq}`, cw: 420, ch: 300, mode: "soft", x, y, z, w: w * (0.5 + age), h: w * 0.72 * (0.5 + age),
    draw: (p: Pen) => { const g = p.g;
      for (let i = 0; i < 3; i++) { const r = 34 + i * 52 + kq * 40;
        g.globalAlpha = (0.85 - i * 0.22) * (1 - kq * 0.75);
        g.strokeStyle = col; g.lineWidth = 13 - i * 2.5; g.beginPath();
        g.ellipse(210, 150, r * 1.25, r * 0.85, 0, 0, 7); g.stroke(); }
      g.globalAlpha = 1; } });
};
/** green fart puff cloud / pale burp cloud — age 0..1, drifts +x and up, tasteful cartoon */
const puffCloud = (out: Stage, x: number, y: number, z: number, w: number, age: number, green = true) => {
  if (age < 0 || age > 1) return;
  const kq = q2(age), cols = green ? ["#a8d878", "#8fc65e", "#c4e8a0"] : ["#e8e4d4", "#d8d2c0", "#f2eee0"];
  out.fx.push({ key: `puff${green ? "g" : "p"}${kq}`, cw: 460, ch: 320, mode: "soft",
    x: x + age * 0.38, y: y + age * 0.3, z, w: w * (0.85 + 0.8 * age), h: w * 0.7 * (0.85 + 0.8 * age),
    draw: (p: Pen) => { const g = p.g; g.globalAlpha = 0.92 * (1 - kq * 0.8);
      const blobs: [number, number, number][] = [[150, 200, 78], [235, 160, 98], [325, 195, 76], [230, 225, 88], [300, 130, 58]];
      blobs.forEach(([bx, by, r], i) => p.ell(bx, by, r, r * 0.78, cols[i % 3], 7));
      p.ell(205, 150, 34, 22, "#eef7dc", 0); g.globalAlpha = 1; } });
};
/** music notes drifting from (x,y) toward +x; wobble = bad singing */
const notes = (out: Stage, t: number, x: number, y: number, z: number, wobble = 0, col = "#3a4a7a") => {
  for (let k = 0; k < 3; k++) {
    const u = ((t * 0.45 + k * 0.34) % 1), kq = Math.round(u * 16) / 16;
    out.fx.push({ key: `note${k % 2}${col}`, cw: 220, ch: 260, mode: "soft",
      x: x + u * 0.55, y: y + u * 0.22 + Math.sin(u * 9 + k * 2) * (0.03 + wobble * 0.09), z,
      w: 0.27, h: 0.32, rot: Math.sin(u * 7 + k) * (0.12 + wobble * 0.45),
      draw: (p: Pen) => { p.g.globalAlpha = 0.95 * Math.sin(Math.PI * Math.min(1, kq + 0.08)); fxNote(p, k % 2, col); p.g.globalAlpha = 1; } });
  }
};
const mutedNote = (out: Stage, x: number, y: number, z: number, w = 0.42) => {
  out.fx.push({ key: "mutednote", cw: 300, ch: 300, x, y, z, w, h: w,
    draw: (p: Pen) => { const g = p.g; g.save(); g.translate(42, 22); g.scale(0.95, 0.95); fxNote(p, 0, "#5a6070"); g.restore();
      g.strokeStyle = "#c0392b"; g.lineWidth = 22; g.lineCap = "round";
      g.beginPath(); g.arc(150, 150, 128, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(58, 242); g.lineTo(242, 58); g.stroke(); } });
};
const qmark = (out: Stage, x: number, y: number, z: number, w = 0.34) => bubble(out, x, y, z, w, "?", "#3a4a7a");
/** tear drops falling beside a face */
const tears = (out: Stage, t: number, x: number, y: number, z: number, spread = 0.3) => {
  for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
    const u = ((t * 1.1 + k * 0.5 + (s > 0 ? 0.25 : 0)) % 1), kq = Math.round(u * 12) / 12;
    out.fx.push({ key: `tear${kq}`, cw: 80, ch: 110, mode: "soft",
      x: x + s * spread + s * u * 0.1, y: y - u * 0.42, z, w: 0.1, h: 0.14,
      draw: (p: Pen) => { p.g.globalAlpha = 0.95 * (1 - u * 0.6); p.ell(40, 64, 23, 36, "#8fd0ff", 5);
        p.poly([[24, 52], [56, 52], [40, 8]], "#8fd0ff", 4); p.g.globalAlpha = 1; } });
  }
};
/** readable skin hand with fingers (overlay at a hand target) */
const handFx = (out: Stage, x: number, y: number, z: number, w = 0.24, rot = 0) => {
  out.fx.push({ key: "handfx", cw: 200, ch: 200, x, y, z, w, h: w, rot,
    draw: (p: Pen) => { p.ell(100, 122, 52, 46, "#ffe9dc", 7);
      for (let i = 0; i < 4; i++) p.ell(64 + i * 25, 66 - (i === 1 || i === 2 ? 12 : 0), 13, 30, "#ffe9dc", 6);
      p.ell(152, 118, 16, 30, "#ffe9dc", 6, 0, 360, -35); } });
};
/** untied shoelace loops trailing at a foot */
const lace = (out: Stage, x: number, y: number, z: number, w = 0.42) => {
  out.fx.push({ key: "lace", cw: 360, ch: 180, x, y, z, w, h: w * 0.5,
    draw: (p: Pen) => { const g = p.g; g.strokeStyle = "#241726"; g.lineWidth = 15; g.lineCap = "round";
      g.beginPath(); g.ellipse(110, 78, 72, 40, -0.5, 0, 7); g.stroke();
      g.strokeStyle = "#f2f2f2"; g.lineWidth = 9; g.beginPath(); g.ellipse(110, 78, 72, 40, -0.5, 0, 7); g.stroke();
      g.strokeStyle = "#241726"; g.lineWidth = 15; g.beginPath();
      g.moveTo(150, 100); g.quadraticCurveTo(250, 150, 330, 128); g.stroke();
      g.strokeStyle = "#f2f2f2"; g.lineWidth = 9; g.beginPath();
      g.moveTo(150, 100); g.quadraticCurveTo(250, 150, 330, 128); g.stroke();
      p.ell(336, 126, 15, 11, "#c0392b", 5); } });
};
/** lap-pat motion arcs */
const patMarks = (out: Stage, t: number, x: number, y: number, z: number) => {
  const kq = Math.round(((t * 2.2) % 1) * 12) / 12;
  out.fx.push({ key: `pat${kq}`, cw: 300, ch: 200, mode: "soft", x, y, z, w: 0.5, h: 0.34,
    draw: (p: Pen) => { const g = p.g; g.strokeStyle = "#d84a5a"; g.lineCap = "round";
      for (let i = 0; i < 3; i++) { g.globalAlpha = 0.9 - i * 0.25; g.lineWidth = 13 - i * 2;
        g.beginPath(); g.ellipse(150, 150, 46 + i * 42 + kq * 18, 30 + i * 27 + kq * 12, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
      g.globalAlpha = 1; } });
};
/** drool strand from mouth down to a wet patch */
const drool = (out: Stage, t: number, x: number, y: number, z: number, len = 0.42) => {
  const kq = Math.round(((t * 0.8) % 1) * 12) / 12;
  out.fx.push({ key: `drool${kq}`, cw: 160, ch: 420, mode: "soft", x, y: y - len / 2, z, w: 0.17, h: len,
    draw: (p: Pen) => { const g = p.g; g.globalAlpha = 0.9;
      p.poly([[70, 6], [92, 6], [86, 330], [76, 330]], "#bfe4ff", 4);
      p.ell(81, 352 + kq * 34, 21, 28, "#bfe4ff", 5); g.globalAlpha = 1; } });
};
const wetPatch = (out: Stage, x: number, y: number, z: number, w = 0.4) => {
  out.fx.push({ key: "wetpatch", cw: 320, ch: 180, mode: "soft", x, y, z, w, h: w * 0.56,
    draw: (p: Pen) => { p.g.globalAlpha = 0.85; p.ell(160, 92, 138, 66, "#9fd0f2", 6);
      p.ell(112, 74, 52, 24, "#d8f0ff", 0); p.g.globalAlpha = 1; } });
};
/** pink wig + scarf overlay: friend playing her part */
const wigScarf = (out: Stage, x: number, y: number, z: number, w = 0.78) => {
  out.fx.push({ key: "wigscarf", cw: 420, ch: 460, x, y, z, w, h: w * 1.1,
    draw: (p: Pen) => { // long pink wig drape behind/around head (open face window)
      p.ell(210, 205, 178, 198, "#e87a9a", 9);
      p.ell(210, 222, 128, 142, "#00000000", 0);
      const g = p.g; g.save(); g.globalCompositeOperation = "destination-out";
      g.beginPath(); g.ellipse(210, 228, 142, 150, 0, 0, 7); g.fill(); g.restore();
      p.ell(210, 92, 150, 62, "#f092ae", 7); // fringe cap
      p.ell(322, 66, 34, 26, "#d84a7a", 6); p.ell(322, 66, 13, 11, "#ffd9e6", 4); // bow
      p.poly([[96, 392], [324, 392], [300, 452], [120, 452]], "#d84a7a", 8); // scarf band
      p.poly([[268, 440], [322, 440], [312, 460], [276, 460]], "#c23a68", 6); } });
};
/** leaves burst (bush fall) + leaves on head */
const leaves = (out: Stage, x: number, y: number, z: number, w: number, age: number) => {
  if (age < 0 || age > 1) return;
  const kq = q2(age);
  out.fx.push({ key: `leaves${kq}`, cw: 460, ch: 360, mode: "soft", x, y: y + age * 0.16, z, w: w * (0.6 + age * 0.8), h: w * 0.78 * (0.6 + age * 0.8),
    draw: (p: Pen) => { const g = p.g; g.globalAlpha = 1 - kq * 0.75;
      const cols = ["#4a7a44", "#5d8a52", "#3f6e3c", "#7ab648"];
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, d = 60 + kq * 130 + (i % 3) * 26;
        p.ell(230 + Math.cos(a) * d, 180 + Math.sin(a) * d * 0.72 - kq * 30, 34, 20, cols[i % 4], 5, 0, 360, i * 37); }
      g.globalAlpha = 1; } });
};
const leafHat = (out: Stage, x: number, y: number, z: number, w = 0.5) => {
  out.fx.push({ key: "leafhat", cw: 360, ch: 200, x, y, z, w, h: w * 0.56,
    draw: (p: Pen) => { const cols = ["#4a7a44", "#5d8a52", "#7ab648"];
      [[90, 120, -30], [160, 84, 12], [238, 96, 38], [292, 132, 62], [126, 140, -58]].forEach(([lx, ly, r], i) =>
        p.ell(lx, ly, 52, 30, cols[i % 3], 6, 0, 360, r)); } });
};
/** red glowing ears (embarrassment) */
const redEars = (out: Stage, x: number, y: number, z: number, spread = 0.3) => {
  for (const s of [-1, 1]) out.fx.push({ key: "redear", cw: 120, ch: 160, mode: "soft",
    x: x + s * spread, y, z, w: 0.125, h: 0.17,
    draw: (p: Pen) => { p.g.globalAlpha = 0.9; p.ell(60, 80, 40, 58, "#e85a4a", 6);
      p.ell(60, 80, 20, 32, "#f28a6a", 0); p.g.globalAlpha = 1; } });
};
/** flat road + kerb foreground band (truck / aftermath) */
const roadBand = (out: Stage, z = 3.55, w = 11) => {
  out.fx.push({ key: "roadband", cw: 900, ch: 260, flat: true, x: 0, y: 0.03, z, w, h: 2.6,
    draw: (p: Pen) => { const g = p.g; g.fillStyle = "#4c5258"; g.fillRect(0, 0, 900, 260);
      g.fillStyle = "#5d646c"; g.fillRect(0, 0, 900, 44);
      g.fillStyle = "#e8e2d4"; g.fillRect(0, 40, 900, 12);
      g.fillStyle = "#f4d98a"; for (let i = 0; i < 7; i++) g.fillRect(30 + i * 132, 150, 76, 15); } });
};
/** truck FRONT silhouette approaching (implied only) */
const truck = (out: Stage, x: number, y: number, z: number, w: number) => {
  out.fx.push({ key: "truckfront", cw: 640, ch: 460, x, y, z, w, h: w * 0.72,
    draw: (p: Pen) => { const g = p.g;
      p.poly([[70, 60], [570, 60], [592, 400], [48, 400]], "#33404e", 10); // cab
      p.poly([[96, 92], [544, 92], [556, 212], [84, 212]], "#b8d4e2", 8); // windshield
      p.poly([[312, 92], [328, 92], [330, 212], [310, 212]], "#33404e", 0);
      p.ell(320, 70, 120, 20, "#e8a83a", 6); // roof marker lights bar
      for (const lx of [240, 320, 400]) p.ell(lx, 70, 17, 12, "#ffd84a", 4);
      p.poly([[150, 252], [490, 252], [490, 330], [150, 330]], "#222b34", 7); // grille
      for (let i = 0; i < 5; i++) p.poly([[166, 264 + i * 14], [474, 264 + i * 14], [474, 272 + i * 14], [166, 272 + i * 14]], "#5d6a76", 0);
      p.ell(112, 292, 52, 52, "#fff2c8", 9); p.ell(528, 292, 52, 52, "#fff2c8", 9); // headlights
      p.ell(112, 292, 26, 26, "#ffffff", 0); p.ell(528, 292, 26, 26, "#ffffff", 0);
      p.poly([[52, 372], [588, 372], [588, 412], [52, 412]], "#1c242e", 8); // bumper
      p.ell(118, 428, 56, 30, "#14181e", 7); p.ell(522, 428, 56, 30, "#14181e", 7); // wheels
      g.fillStyle = "#8a94a2"; g.font = "bold 34px 'DejaVu Sans', sans-serif"; g.textAlign = "center";
      g.fillText("KEEP DISTANCE", 320, 402); } });
};
/** grey cloud for heavy days */
const greyCloud = (out: Stage, x: number, y: number, z: number, w = 1.5) => {
  out.fx.push({ key: "greycloud", cw: 520, ch: 260, mode: "soft", x, y, z, w, h: w * 0.5,
    draw: (p: Pen) => { p.g.globalAlpha = 0.88;
      [[140, 168, 92], [250, 128, 118], [370, 160, 96], [255, 190, 110]].forEach(([bx, by, r]) =>
        p.ell(bx, by, r, r * 0.66, "#7d8896", 7));
      p.g.globalAlpha = 1; } });
};
/** boy lying along bench, head at left (on her lap). expr: content|shock|cringe|blush|sleepy */
const lyingBoy = (out: Stage, x: number, y: number, z: number, expr: string, w = 2.05) => {
  out.fx.push({ key: `lying${expr}`, cw: 920, ch: 430, x, y, z, w, h: w * 0.467,
    draw: (p: Pen) => { const g = p.g;
      // legs stretched along bench (right), slight bend, boots up at end
      p.stroke([[560, 262], [720, 248], [838, 268]], 48, "#33333f");
      p.stroke([[560, 300], [706, 306], [824, 322]], 48, "#2b2b36");
      p.poly([[818, 216], [892, 232], [886, 300], [820, 294]], "#2a2018", 8);
      p.poly([[804, 288], [876, 300], [868, 358], [806, 350]], "#2a2018", 8);
      // torso capsule (cream jacket) head-left to hips-right
      p.ell(430, 248, 205, 80, "#f3ead8", 9);
      p.ell(590, 272, 72, 62, "#4a4a58", 8);
      p.poly([[252, 196], [300, 182], [306, 300], [258, 312]], "#c0392b", 6); // red collar at neck
      for (const bx of [380, 460, 540]) { p.dot(bx, 252, 11, "#241726"); p.dot(bx, 252, 7, "#8a7a5a"); }
      // arm resting on belly
      p.stroke([[330, 300], [470, 332], [580, 306]], 30, "#d8cbb2");
      p.dot(586, 304, 21, "#fbeadf"); p.ell(586, 304, 21, 21, null, 6);
      // head (big, left) resting down
      p.ell(168, 222, 122, 112, "#fbeadf", 9);
      // hair cap under band
      p.ell(168, 150, 112, 52, "#241a12", 6);
      // headphone band + earcup on top side of head
      g.strokeStyle = "#16181e"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath();
      g.arc(168, 222, 126, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
      g.strokeStyle = "#2e3440"; g.lineWidth = 16; g.beginPath();
      g.arc(168, 222, 126, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
      p.ell(282, 226, 42, 56, "#2e3440", 8); p.ell(282, 226, 20, 30, "#c0392b", 5);
      // face
      const blush = expr === "blush" || expr === "content";
      if (blush) { g.globalAlpha = 0.65; p.ell(108, 262, 30, 17, "#f2a0b5", 0); p.ell(222, 262, 30, 17, "#f2a0b5", 0); g.globalAlpha = 1; }
      if (expr === "shock") {
        p.ell(126, 222, 26, 30, "#ffffff", 6); p.ell(208, 222, 26, 30, "#ffffff", 6);
        p.dot(126, 226, 8); p.dot(208, 226, 8);
        p.arc(126, 182, 30, 16, 200, 340, 8); p.arc(208, 182, 30, 16, 200, 340, 8);
        p.ell(167, 288, 20, 26, "#7a2e35", 6);
      } else if (expr === "cringe") {
        p.stroke([[104, 208], [140, 224], [104, 240]], 9); p.stroke([[230, 208], [194, 224], [230, 240]], 9);
        p.arc(167, 306, 34, 18, 200, 340, 9);
        p.ell(272, 160, 13, 20, "#9fd4ff", 5);
      } else { // content / blush / sleepy: closed happy eyes, small smile
        p.arc(126, 230, 26, 18, 200, 340, 9); p.arc(208, 230, 26, 18, 200, 340, 9);
        p.arc(167, 262, 30, 20, 20, 160, 9);
      }
    } });
};

// ---------------- shared staging ----------------
const me = (out: Stage, ci: CamInfo, t: number, f: number, at: V3, o: Opt = {}) =>
  stand(out, ci, t, ME, at, { scale: 0.92, ...o });
const meOff = (out: Stage, ci: CamInfo, t: number, f: number, at: V3, o: Opt = {}) =>
  stand(out, ci, t, ME_OFF, at, { scale: 0.92, ...o });
const crush = (out: Stage, ci: CamInfo, t: number, f: number, at: V3, o: Opt = {}) =>
  stand(out, ci, t, CRUSH, at, { scale: 0.9, ...o });
const friend = (out: Stage, ci: CamInfo, t: number, f: number, at: V3, o: Opt = {}) =>
  stand(out, ci, t, FRIEND, at, { scale: 0.94, ...o });

/** side-view walk pair, bodies separated (gap >= 0.95, same lane z), whisper wisp mouth->earcup */
const walkPair = (out: Stage, ci: CamInfo, t: number, f: number, t0: number, t1: number,
  o: { meExpr: [number, Expr, number?][]; herExpr: [number, Expr, number?][]; whisper?: boolean;
       blush?: boolean; day?: string; gap?: number; travel?: number; dark?: number }) => {
  const u = seg(t, t0, t1), gap = o.gap ?? 1.02, trav = o.travel ?? 0.95;
  walk(out, ci, t, CRUSH, [-trav - gap / 2, 0, 1.6], [trav - gap / 2, 0, 1.6], t0, t1, {
    scale: 0.9, ...em(f, o.herExpr), look: 0.75, dark: o.dark });
  // NOTE walk() interpolates a->b itself; recompute exact current x for fx:
  const gxNow = lerp(-trav - gap / 2, trav - gap / 2, u), bxNow = gxNow + gap;
  walk(out, ci, t, ME, [-trav + gap / 2, 0, 1.68], [trav + gap / 2, 0, 1.68], t0, t1, {
    scale: 0.92, ...em(f, o.meExpr), look: -0.15, dark: o.dark });
  if (o.whisper) { wisp(out, t, gxNow + 0.3, 1.34, 1.92, 1.25); heart(out, gxNow + 0.52, 1.72, 1.9, 0.2, t); }
  if (o.blush) { steam(out, t, bxNow, 1.8, 1.95, 0.3); heart(out, bxNow + 0.34, 1.98, 1.9, 0.2, t); }
  if (o.day && t < t0 + 2.2) dayStamp(out, -1.62, 2.02, 1.9, 0.92, o.day);
  return { gx: gxNow, bx: bxNow };
};
/** front-view strolling pair (lean / hands / headTilt work), separated bodies */
const frontPair = (out: Stage, ci: CamInfo, t: number, f: number, t0: number, t1: number,
  o: { meExpr: [number, Expr, number?][]; herExpr: [number, Expr, number?][]; gap?: number; travel?: number;
       her?: Opt; meO?: Opt; day?: string; z?: number }) => {
  const u = seg(t, t0, t1), gap = o.gap ?? 1.0, trav = o.travel ?? 0.55, z = o.z ?? 1.62;
  const cx = lerp(-trav, trav, u), gx = cx - gap / 2, bx = cx + gap / 2;
  const ph = (t * 0.85) % 1;
  const herO: Opt = { mode: "stroll", ...em(f, o.herExpr), look: 0.7, lean: 5, headTilt: -6, fo: { phase: ph }, ...(o.her ?? {}) };
  herO.lean = (herO.lean ?? 0) + Math.sin(t * 3.1) * 3.2;
  herO.headTilt = (herO.headTilt ?? 0) + Math.sin(t * 2.6 + 1) * 4.5;
  crush(out, ci, t, f, [gx, Math.abs(Math.sin(t * 5.3)) * 0.035, z], herO);
  const meOO: Opt = { mode: "stroll", ...em(f, o.meExpr), look: -0.35, fo: { phase: (ph + 0.5) % 1 }, ...(o.meO ?? {}) };
  if (!meOO.still) { meOO.lean = (meOO.lean ?? 0) + Math.sin(t * 2.9 + 2) * 2.6;
    meOO.headTilt = (meOO.headTilt ?? 0) + Math.sin(t * 2.4) * 4; }
  me(out, ci, t, f, [bx, Math.abs(Math.sin(t * 5.3 + 1.4)) * 0.035, z + 0.06], meOO);
  if (o.day && t < t0 + 2.2) dayStamp(out, -1.62, 2.02, 1.9, 0.92, o.day);
  return { gx, bx };
};
const CAM_WALK: [V3, V3, V3, V3] = [[0.15, 1.58, 5.05], [0.3, 1.52, 4.7], [0, 0.95, 1.6], [0.05, 0.95, 1.6]];
const CAM_CLOSE: [V3, V3, V3, V3] = [[0.1, 1.54, 4.45], [0.15, 1.5, 4.2], [0, 0.98, 1.6], [0, 0.98, 1.6]];
const CAM_WIDE: [V3, V3, V3, V3] = [[0.2, 1.85, 6.2], [0.3, 1.78, 5.8], [0, 0.9, 1.2], [0, 0.9, 1.2]];
const CAM_PARK: [V3, V3, V3, V3] = [[0.25, 1.6, 4.9], [0.35, 1.54, 4.55], [0.15, 0.88, 0.1], [0.15, 0.88, 0.1]];
const CAM_BENCH: [V3, V3, V3, V3] = [[0.3, 1.4, 3.55], [0.35, 1.36, 3.35], [0.08, 0.76, 0], [0.08, 0.76, 0]];
const CAM_ROOM: [V3, V3, V3, V3] = [[0.05, 1.56, 2.75], [0, 1.52, 2.5], [-0.15, 0.95, -0.6], [-0.15, 0.95, -0.6]];

let SHOTS: Shot[] = [];
export function shotAt(t: number): Shot {
  if (!SHOTS.length) SHOTS = buildShots();
  for (const s of SHOTS) if (t >= s.t0 && t < s.t1) return s;
  return t < SHOTS[0].t0 ? SHOTS[0] : SHOTS[SHOTS.length - 1];
}
export { L, TOTAL };

// ================= SHOT LIST =================
function buildShots(): Shot[] {
  const A: Shot[] = [];
  const add = (set: SetName, fromLine: number, toLine: number, mood: Mood,
    cam: [V3, V3, V3, V3], fn: (out: Stage, ci: CamInfo, t: number, f: number) => void, fov?: number) => {
    A.push(S(set, fromLine === 1 ? 0 : ls(fromLine), toLine >= 87 ? TOTAL : ls(toLine + 1), mood, cam, local(set, fn), fov));
  };
  // ---- BEAT 1 cold open: separated pair, closer camera, whisper into earcup + hearts ----
  add("street", 1, 1, "dawn", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(1), le(1) + 0.4, {
      meExpr: [[ls(1), "nervous"], [ls(1) + 2.4, "blush", 12]], herExpr: [[ls(1), "delighted"]], whisper: true, gap: 0.98 });
  });
  add("street", 2, 2, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    const { gx, bx } = frontPair(out, ci, t, f, ls(2) - 0.8, le(2) + 0.6, {
      meExpr: [[ls(2), "shock", 6], [ls(2) + 1.8, "nervous", 14]], herExpr: [[ls(2), "smile_closed"]],
      gap: 0.92, travel: 0.4, her: { lean: 13, headTilt: -14, look: 0.85 } });
    wisp(out, t, gx + 0.34, 1.32, 1.95, 1.5);
    heart(out, gx + 0.55, 1.78, 1.9, 0.24, t); heart(out, bx + 0.3, 2.0, 1.9, 0.16, t + 1.2, "#e87a8a");
    steam(out, t, bx, 1.82, 1.98, 0.3);
  });
  add("street", 3, 4, "dawn", [[0.55, 1.56, 4.15], [0.5, 1.52, 3.9], [0.05, 1.0, 1.6], [0.05, 1.0, 1.6]], (out, ci, t, f) => {
    // statue: he heard everything; she walks on oblivious, clearly separated
    walk(out, ci, t, CRUSH, [-1.7, 0, 1.45], [1.9, 0, 1.45], ls(3) - 2.5, le(4) + 1.5, {
      scale: 0.9, ...em(f, [[ls(3), "content"]]), look: 0.4 });
    me(out, ci, t, f, [0.05, 0, 1.78], {
      ...em(f, [[ls(3), "shock", 5], [ls(3) + 1.4, "worried", 18], [ls(4), "sad", 22]]),
      look: 0.1, still: true, headTilt: 2, arm: "fold", armK: 0.55, armRaw: true });
    sweat(out, t, 0.05, 1.72, 2.0);
    bubble(out, 0.72, 1.95, 1.95, 0.52, "...");
  }, 40);
  // ---- BEAT 2 park flashback ----
  add("field", 5, 5, "golden", CAM_PARK, (out, ci, t, f) => {
    meOff(out, ci, t, f, [-1.05, 0, 0.75], { ...em(f, [[ls(5), "nervous"]]), look: 0.85, arm: "fold", armK: 0.6, armRaw: true });
    friend(out, ci, t, f, [-0.12, 0, 0.62], { ...em(f, [[ls(5), "content"]]), look: 0.3 });
    crush(out, ci, t, f, [1.08, 0.34, -0.08], { mode: "sit", scale: 0.98, ...em(f, [[ls(5), "content"]]), look: -0.6 });
    heart(out, -0.62, 1.95, 1.0, 0.2, t);
    wisp(out, t, -0.72, 1.3, 1.0, 0.8);
  });
  add("field", 6, 6, "golden", CAM_PARK, (out, ci, t, f) => {
    // BUTT SLAP: wind-up arm swing -> impact star at friend's butt -> jump + scream
    const slap = 27.9;
    const swing = seg(t, slap - 0.55, slap);
    meOff(out, ci, t, f, [-0.95, 0, 0.8], {
      ...em(f, [[ls(6), "sly"], [slap - 0.4, "slygrin", 6], [slap + 0.3, "laugh", 8]]),
      look: 0.8, lean: lerp(-6, 16, swing * swing),
      fo: { handR: [lerp(360, 655, swing * swing), lerp(300, 535, swing)] } });
    const jump = t > slap ? Math.max(0, Math.sin(Math.min(1, (t - slap) / 0.55) * Math.PI)) * 0.34 : 0;
    friend(out, ci, t, f, [0.02, jump, 0.66], {
      ...em(f, [[ls(6), "content"], [slap, "shock", 3], [slap + 0.9, "furious", 10]]),
      look: -0.8, arm: "up", armK: t > slap ? 1 : 0, armRaw: true, talk: talkAt(t, slap, slap + 0.8) });
    if (t > slap - 0.05) star(out, -0.2, 0.94, 1.1, 0.85, (t - slap) / 0.85);
    if (t > slap && t < slap + 1.5) { bubble(out, 0.55, 2.05, 1.0, 0.62, "!!", "#c0392b"); steam(out, t, 0.02, 1.95, 0.95, 0.34); }
    crush(out, ci, t, f, [1.08, 0.34, -0.08], { mode: "sit", scale: 0.98,
      ...em(f, [[ls(6), "content"], [slap + 0.35, "shock", 6], [le(6) - 0.4, "delighted", 10]]), look: -0.85 });
  });
  add("field", 7, 7, "golden", CAM_PARK, (out, ci, t, f) => {
    // kettle scream -> chase around bench (front of bench, readable) -> bush fall, leaves, legs up
    const fall = 34.1;
    crush(out, ci, t, f, [1.08, 0.34, -0.08], { mode: "sit", scale: 0.98,
      ...em(f, [[ls(7), "delighted"], [fall, "shock", 6], [fall + 0.7, "laugh_xd", 10]]),
      look: -0.85, laugh: F(fall + 0.6), laughFor: 34 });
    if (t < fall) {
      const u = seg(t, ls(7), fall);
      const bx = lerp(0.9, -1.45, u), fx2 = lerp(1.75, -0.55, u);
      const bob = Math.abs(Math.sin(t * 11)) * 0.07;
      meOff(out, ci, t, f, [bx, bob, 1.05], { mode: "stroll",
        ...em(f, [[ls(7), "shock", 5], [ls(7) + 1.2, "laugh", 10]]), look: -0.6, lean: -10,
        fo: { phase: (t * 1.7) % 1, handR: [540, 260 + Math.sin(t * 13) * 60], handL: [70, 280 + Math.cos(t * 13) * 60] } });
      friend(out, ci, t, f, [fx2, Math.abs(Math.sin(t * 11 + 1)) * 0.07, 0.92], { mode: "stroll",
        ...em(f, [[ls(7), "furious"]]), look: -0.85, lean: -12, talk: talkAt(t, ls(7), ls(7) + 1),
        fo: { phase: (t * 1.7 + 0.5) % 1, handR: [80, 300], handL: [520, 380] } });
      steam(out, t, bx + 0.35, 0.12, 1.25, 0.3); steam(out, t, fx2 + 0.35, 0.12, 1.12, 0.3);
      if (t < ls(7) + 1.6) { bubble(out, fx2 + 0.1, 1.98, 1.2, 0.66, "!!", "#c0392b"); steam(out, t, fx2, 1.9, 1.15, 0.36); }
    } else {
      meOff(out, ci, t, f, [-1.68, 0.12, 0.72], { mode: "fall", tilt: -34,
        ...em(f, [[fall, "dazed", 6]]), look: 0.5 });
      leaves(out, -1.68, 0.85, 1.05, 1.15, (t - fall) / 1.1);
      star(out, -1.68, 1.25, 1.05, 0.55, (t - fall) / 0.9);
      friend(out, ci, t, f, [-0.55, 0, 0.85], { ...em(f, [[fall, "furious", 6], [fall + 0.8, "smug", 12]]),
        look: -0.7, arm: "fold", armK: 0.85, armRaw: true });
    }
  });
  add("field", 8, 9, "golden", [[0.75, 1.52, 4.35], [0.65, 1.48, 4.05], [0.35, 0.92, 0.1], [0.35, 0.92, 0.1]], (out, ci, t, f) => {
    // her holding-stomach laugh + laugh tears; friend softens early; boy in bush, leaves on head
    crush(out, ci, t, f, [0.78, 0.34, 0.02], { mode: "sit", scale: 1.02,
      ...em(f, [[ls(8), "laugh_xd"], [ls(8) + 4.2, "delighted", 16], [ls(9), "smile_closed", 16]]),
      look: -0.85, laugh: F(ls(8)), laughFor: 95, lean: 9,
      fo: { handR: [348, 768], handL: [256, 758] }, talk: talkAt(t, ls(8) + 5.2, le(8) - 0.4) + talkAt(t, ls(9), ls(9) + 3.4) });
    if (t < ls(8) + 4.4) { tears(out, t, 0.78, 1.3, 0.42, 0.32); handFx(out, 0.6, 0.84, 0.58, 0.3, 0.7); handFx(out, 0.98, 0.82, 0.58, 0.3, -0.7); }
    heart(out, 0.42, 1.78, 0.35, 0.2, t);
    meOff(out, ci, t, f, [-1.5, 0.05, 0.62], { mode: "fall", tilt: -26,
      ...em(f, [[ls(8), "dazed"], [ls(8) + 2.2, "blush", 16], [ls(9), "delighted", 14]]), look: 0.85 });
    leafHat(out, -1.72, 1.02, 0.95, 0.55);
    friend(out, ci, t, f, [-0.42, 0, 0.78], {
      ...em(f, [[ls(8), "shock", 6], [ls(8) + 1.6, "smug", 16], [ls(9), "smug_content", 16]]),
      look: 0.55, arm: "fold", armK: 0.85, armRaw: true, talk: talkAt(t, le(9) - 2.6, le(9)) });
  });
  // ---- BEAT 3 walks + misunderstanding ----
  add("street", 10, 10, "dawn", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(10), le(10) + 0.5, {
      meExpr: [[ls(10), "nervous"]], herExpr: [[ls(10), "delighted"]], day: "DAY 1", whisper: true });
  });
  add("street", 11, 12, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // shoelace trip: untied lace visible, big tilt/flail, her hand catches his arm, red ears
    const trip = 64.6;
    const u = seg(t, ls(11), trip), bx = lerp(-0.55, 0.42, u), gx = bx - 1.0;
    lace(out, bx + 0.26, 0.24, 2.08, 0.66);
    if (t < trip) {
      crush(out, ci, t, f, [gx, Math.abs(Math.sin(t * 5.3)) * 0.02, 1.58], { mode: "stroll",
        ...em(f, [[ls(11), "content"]]), look: 0.7, lean: 5, fo: { phase: (t * 0.85) % 1 } });
      meOff(out, ci, t, f, [bx, Math.abs(Math.sin(t * 5.3 + 1.4)) * 0.02, 1.68], { mode: "stroll",
        ...em(f, [[ls(11), "cool"], [trip - 0.3, "shock", 5]]), look: 0.2, headTilt: -5, fo: { phase: (t * 0.85 + 0.5) % 1 } });
    } else {
      const rec = seg(t, trip, trip + 1.1);
      crush(out, ci, t, f, [gx + 0.18, 0, 1.6], {
        ...em(f, [[trip, "alarmed", 5], [ls(12) + 0.6, "smile_closed", 14]]), look: 0.8, lean: 12,
        fo: { handR: [620, 520], handL: [560, 600] } });
      handFx(out, bx - 0.28, 0.98, 2.02, 0.26, -0.6);
      meOff(out, ci, t, f, [bx + 0.12, 0, 1.72], {
        ...em(f, [[trip, "shock", 4], [ls(12), "blush", 14]]), look: -0.7,
        lean: lerp(24, 2, rec), headTilt: lerp(16, 0, rec),
        fo: { handR: [540, lerp(240, 560, rec)], handL: [70, lerp(260, 560, rec)] } });
      star(out, bx + 0.3, 0.22, 2.05, 0.5, (t - trip) / 0.8);
      if (t > ls(12) - 0.4) { redEars(out, bx + 0.12, 1.34, 2.02, 0.31); steam(out, t, bx + 0.12, 1.86, 2.0, 0.32);
        heart(out, bx + 0.48, 2.02, 1.95, 0.2, t); }
    }
    if (t < ls(11) + 2) dayStamp(out, -1.62, 2.02, 1.9, 0.92, "DAY 1");
  });
  add("street", 13, 14, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // headphones reveal: her hand waves IN FRONT of his face, muted-music icon, question, head-shake
    const shake = 81.6;
    const waveX = 640 + Math.sin(t * 9) * 55;
    crush(out, ci, t, f, [-0.58, 0, 1.58], {
      ...em(f, [[ls(13), "content"], [ls(14), "puzzled", 12]]), look: 0.85, lean: 9, headTilt: -8,
      fo: { handR: t < shake - 0.4 ? [waveX, 300] : [430, 560] },
      talk: talkAt(t, ls(14), ls(14) + 1.5) });
    if (t < shake - 0.4) handFx(out, 0.18 + Math.sin(t * 9) * 0.11, 1.36, 2.08, 0.3, Math.sin(t * 9) * 0.4);
    me(out, ci, t, f, [0.42, 0, 1.72], {
      ...em(f, [[ls(13), "cool"], [ls(14), "nervous", 10], [shake, "awkward", 8]]),
      look: kk(f, [[ls(13), 0.1], [shake, -0.9], [shake + 0.32, 0.9], [shake + 0.64, -0.9], [shake + 0.96, 0.9], [shake + 1.3, 0]]),
      headTilt: kk(f, [[shake, -14], [shake + 0.32, 14], [shake + 0.64, -14], [shake + 0.96, 14], [shake + 1.3, 0]]),
      still: true });
    mutedNote(out, 0.92, 1.76, 1.95, 0.46);
    if (t > ls(14) - 0.3) qmark(out, -0.92, 1.84, 1.9, 0.42);
    if (t < ls(13) + 2) dayStamp(out, -1.62, 2.02, 1.9, 0.92, "DAY 2");
  });
  add("street", 15, 16, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    const { gx, bx } = frontPair(out, ci, t, f, ls(15) - 0.6, le(16) + 0.6, {
      meExpr: [[ls(15), "nervous"], [ls(16), "shock", 8], [le(16) - 1.2, "worried", 18]],
      herExpr: [[ls(15), "relief"], [ls(16), "delighted", 14]],
      gap: 0.94, travel: 0.42, her: { lean: 12, headTilt: -12, look: 0.85 } });
    wisp(out, t, gx + 0.34, 1.32, 1.95, 1.4);
    heart(out, gx + 0.56, 1.8, 1.9, 0.22, t);
    sweat(out, t, bx, 1.74, 2.0);
  });
  add("street", 17, 18, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // collar fix -> hands swinging close, small heart between, heartbeat pulse
    const collar = ls(17) + 1.1, brush = ls(17) + 3.2;
    const { gx, bx } = frontPair(out, ci, t, f, ls(17) - 0.6, le(18) + 0.6, {
      meExpr: [[ls(17), "blush"], [ls(18), "overwhelmed", 16]], herExpr: [[ls(17), "smile_closed"]],
      gap: 0.92, travel: 0.42,
      her: { lean: 10, headTilt: -10, look: 0.85,
        fo: { phase: (t * 0.85) % 1, handR: t < brush ? [630, 430] : [470 + Math.sin(t * 5.3) * 26, 640] } },
      meO: { fo: { phase: (t * 0.85 + 0.5) % 1, handL: [150 + Math.sin(t * 5.3 + 0.6) * 26, 640] } } });
    if (t > collar - 0.6 && t < brush) handFx(out, bx - 0.16, 1.1, 2.05, 0.26, -0.8);
    if (t >= brush) heart(out, (gx + bx) / 2 + 0.02, 0.82, 2.05, 0.2, t);
    if (t > ls(18) - 0.3) { heart(out, bx - 0.05, 1.12, 2.1, 0.34, t, "#d84a5a", 0.3); steam(out, t, bx, 1.84, 2.0, 0.3); }
  });
  // ---- BEAT 4 every day ----
  add("street", 19, 19, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // confession whisper: her head leans to earcup, big wisp, heart, boy freeze statue
    const { gx, bx } = frontPair(out, ci, t, f, ls(19) - 0.6, le(19) + 0.6, {
      meExpr: [[ls(19), "shock", 6], [ls(19) + 2.2, "nervous", 16]], herExpr: [[ls(19), "smile_closed"]],
      gap: 0.88, travel: 0.38, day: "DAY 3",
      her: { lean: 16, headTilt: -18, look: 0.9 },
      meO: { still: true, mode: "stand", fo: {} } });
    wisp(out, t, gx + 0.36, 1.3, 1.98, 1.7);
    heart(out, gx + 0.58, 1.84, 1.92, 0.28, t); heart(out, bx + 0.34, 2.06, 1.9, 0.17, t + 1.1, "#e87a8a");
    steam(out, t, bx, 1.86, 2.0, 0.34);
  });
  add("bedroom", 20, 22, "night", CAM_ROOM, (out, ci, t, f) => {
    me(out, ci, t, f, [-0.72, 0, -0.55], { ...em(f, [[ls(20), "worried"], [ls(21), "nervous", 12], [ls(22), "cringe", 14]]),
      look: 0.8, arm: "shrug", armK: kk(f, [[ls(21), 0.2], [ls(21) + 0.8, 0.95], [ls(22), 0.3]]), armRaw: true });
    friend(out, ci, t, f, [0.42, 0, -0.68], { ...em(f, [[ls(20), "deadpan"], [ls(21), "smug", 14], [ls(22), "smug_content", 12]]),
      look: -0.85, fo: { handL: [70, 470] },
      talk: talkAt(t, ls(20) + 0.8, ls(21) + 2.5) + talkAt(t, ls(22), le(22)) });
    if (t > ls(20) + 1.4) { bubble(out, 0.42, 1.94, -0.3, 0.5, "..."); handFx(out, -0.02, 1.02, -0.25, 0.25, -1.2); }
  });
  add("street", 23, 24, "day", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(23), le(24) + 0.5, {
      meExpr: [[ls(23), "nervous"], [ls(24), "shock", 8]], herExpr: [[ls(23), "delighted"]],
      whisper: true, day: "DAY 4" });
  });
  add("street", 25, 25, "day", CAM_CLOSE, (out, ci, t, f) => {
    // bad singing (wobbly notes mouth->earcup) -> HIC! bubble + boy jolt -> her giggle
    const hic = 148.3; // synced to audio hiccup cue 148.1
    const jolt = t > hic && t < hic + 0.7 ? Math.sin((t - hic) / 0.7 * Math.PI) * 0.09 : 0;
    const { gx, bx } = frontPair(out, ci, t, f, ls(25) - 0.6, le(25) + 0.6, {
      meExpr: [[ls(25), "pained"], [hic, "shock", 4], [hic + 1.2, "blush", 14]],
      herExpr: [[ls(25), "joy"], [hic + 0.5, "laugh", 8], [le(25) - 1.6, "smile_closed", 14]],
      gap: 0.92, travel: 0.5, day: "DAY 6",
      her: { lean: 13, headTilt: -12, look: 0.85, talk: t < hic ? Math.abs(Math.sin(t * 7)) * 0.9 : 0,
        laugh: t > hic ? F(hic + 0.5) : undefined, laughFor: 55 },
      meO: { sy: 1 + jolt * 0.6 } });
    if (t < hic) notes(out, t, gx + 0.36, 1.36, 1.98, 1, "#7a4a8c");
    if (t > hic - 0.15 && t < hic + 1.7) bubble(out, bx + 0.32, 1.85, 2.0, 0.72, "HIC!", "#c8553a");
    if (t > hic + 0.4) { heart(out, gx + 0.58, 1.84, 1.92, 0.24, t); steam(out, t, bx, 1.86, 2.0, 0.32); }
    void jolt;
  });
  add("corridor", 26, 26, "day", [[0.25, 1.56, 3.15], [0.18, 1.52, 2.9], [-0.1, 0.98, -0.55], [-0.1, 0.98, -0.55]], (out, ci, t, f) => {
    // tiffin: BIG spoon with food reaching his mouth, box in her other hand, classmates stare
    crush(out, ci, t, f, [-0.68, 0, -0.55], { ...em(f, [[ls(26), "delighted"]]), look: 0.85, lean: 9,
      fo: { handR: [600, 400 + Math.sin(t * 2.2) * 22], handL: [185, 545] } });
    me(out, ci, t, f, [0.38, 0, -0.42], { ...em(f, [[ls(26), "blush"], [le(26) - 1.2, "overwhelmed", 14]]),
      look: -0.7, still: true, talk: talkAt(t, ls(26) + 2.2, ls(26) + 3) });
    spoonBig(out, -0.02, 1.24 + Math.sin(t * 2.2) * 0.035, -0.05, 0.66, -0.42);
    tiffin(out, -0.9, 0.8, -0.12, 0.46); handFx(out, -0.9, 1.02, -0.02, 0.24, 0.2);
    steam(out, t, 0.38, 1.86, -0.05, 0.32); heart(out, 0.66, 2.02, -0.1, 0.2, t);
    stand(out, ci, t, folk(41, "#8c6a3a", "#241a12"), [1.45, 0, -1.35], { scale: 0.9, expr: "shock", look: -0.65 });
    stand(out, ci, t, folk(43, "#4a7a6e", "#3a2a1a"), [-1.85, 0, -1.45], { scale: 0.9, expr: "delighted", look: 0.65 });
    bubble(out, 1.45, 2.0, -1.0, 0.44, "!");
  });
  // ---- lap scene: invitation (pat) -> head ON lap -> fart -> drool ----
  add("field", 27, 27, "golden", CAM_BENCH, (out, ci, t, f) => {
    const patT = ls(27) + 1.6;
    const patY = 742 + (t > patT ? Math.abs(Math.sin((t - patT) * 7)) * -46 : 0);
    crush(out, ci, t, f, [-0.62, 0.42, -0.02], { mode: "sit", scale: 1.05,
      ...em(f, [[ls(27), "smile_closed"]]), look: 0.6, headTilt: 7, lean: 4,
      fo: { handR: [468, patY] }, talk: talkAt(t, ls(27) + 2.4, le(27)) });
    if (t > patT) { patMarks(out, t, -0.04, 0.64, 0.48); handFx(out, -0.04, 0.7 + Math.abs(Math.sin((t - patT) * 7)) * 0.1, 0.52, 0.3, 0.4); }
    me(out, ci, t, f, [0.62, 0, 0.28], { ...em(f, [[ls(27), "shock", 6], [le(27) - 1, "blush", 14]]),
      look: -0.75, still: true });
    bubble(out, 0.72, 2.0, 0.55, 0.46, "!");
    heart(out, -0.15, 1.66, 0.35, 0.2, t);
  });
  add("field", 28, 29, "golden", CAM_BENCH, (out, ci, t, f) => {
    // he lies down: head actually ON her lap, body along bench, her hand plays with his hair
    const lie = seg(t, ls(28) + 1.2, ls(28) + 2.6);
    crush(out, ci, t, f, [-0.62, 0.42, -0.02], { mode: "sit", scale: 1.05,
      ...em(f, [[ls(28), "smile_closed"], [ls(29), "content", 22]]), look: 0.55, headTilt: 9, lean: 6,
      fo: { handR: [392 + Math.sin(t * 2.4) * 26, 716 + Math.cos(t * 2.4) * 14] },
      talk: talkAt(t, ls(29), ls(29) + 1.6) });
    if (lie < 1) me(out, ci, t, f, [lerp(0.62, 0.3, lie), lerp(0, -0.18, lie), 0.28], {
      ...em(f, [[ls(28), "blush"]]), look: -0.6, lean: lerp(0, -34, lie), still: true });
    else {
      lyingBoy(out, 0.26, 0.72 + Math.sin(t * 1.8) * 0.008, 0.3, t > ls(29) ? "content" : "blush");
      handFx(out, -0.36 + Math.sin(t * 2.4) * 0.05, 0.9, 0.52, 0.24, -0.5);
      heart(out, 0.1, 1.5, 0.4, 0.22, t); heart(out, 0.48, 1.66, 0.38, 0.15, t + 1.2, "#e87a8a");
      steam(out, t, -0.2, 1.18, 0.5, 0.24);
      if (t > ls(29)) notes(out, t, -0.2, 1.28, 0.45, 0, "#c86a8a"); // her humming
    }
  });
  add("field", 30, 33, "golden", CAM_BENCH, (out, ci, t, f) => {
    // FART: silence -> green puff + sound rings at bench -> boy freeze statue -> her shock ->
    // shaking silent laughter (hand over mouth) -> lean to earcup whisper "I heard that"
    const fart = 183.2, shakeT = ls(32), whisperT = ls(32) + 2.6; // fart synced to audio stomach cue 182.7
    const shaking = t > shakeT && t < whisperT + 0.6;
    const jx = shaking ? Math.sin(t * 26) * 0.022 : 0;
    crush(out, ci, t, f, [-0.55 + jx, 0.34, -0.02], { mode: "sit",
      ...em(f, [[ls(30), "content"], [fart + 0.25, "shock", 4], [fart + 1.3, "laugh_xd", 9],
        [ls(33), "smug", 16]]),
      look: 0.6, headTilt: 9, lean: kk(f, [[ls(30), 6], [whisperT, 17], [le(33), 8]]),
      sy: 1 + (shaking ? Math.abs(Math.sin(t * 13)) * 0.03 : 0),
      fo: { handR: shaking || (t > fart + 1 && t < shakeT)
        ? [372, 640] : [392 + Math.sin(t * 2.4) * 20, 716] },
      talk: talkAt(t, whisperT, whisperT + 1.4) });
    const boyExpr = t < fart ? "content" : t < fart + 0.9 ? "shock" : "cringe";
    lyingBoy(out, 0.26, 0.72, 0.3, boyExpr);
    if (t > fart - 0.1) {
      puffCloud(out, 0.45, 0.54, 0.72, 0.95, (t - fart) / 2.6, true);
      rings(out, 0.45, 0.58, 0.74, 1.05, (t - fart) / 1.5, "#7ab648");
    }
    if (t > fart + 2.2 && t < shakeT) puffCloud(out, 0.95, 0.78, 0.5, 0.55, (t - fart - 2.2) / 5.5, true);
    if (t > fart && t < fart + 2.4) bubble(out, 0.35, 1.62, 0.55, 0.5, "...");
    if (shaking) tears(out, t, -0.55, 1.24, 0.3, 0.3);
    if (t > whisperT - 0.2) { wisp(out, t, -0.3, 1.02, 0.55, 1.1); heart(out, -0.05, 1.52, 0.45, 0.18, t, "#e87a8a"); }
    sweat(out, t, -0.28, 1.06, 0.58);
  });
  add("field", 34, 35, "golden", CAM_BENCH, (out, ci, t, f) => {
    // DROOL: strand + wet patch on her lap, he sits up cringing, she points and laughs
    const sitUp = ls(34) + 1.3;
    crush(out, ci, t, f, [-0.62, 0.42, -0.02], { mode: "sit", scale: 1.05,
      ...em(f, [[ls(34), "laugh_xd"], [ls(35), "smile_closed", 20]]), look: 0.65, headTilt: 8,
      laugh: F(ls(34) + 0.4), laughFor: 70,
      fo: { handR: t > sitUp ? [560, 700] : [392, 716] }, talk: talkAt(t, ls(34) + 2.6, le(34) - 0.4) });
    wetPatch(out, -0.5, 0.66, 0.5, 0.4);
    if (t < sitUp) {
      lyingBoy(out, 0.26, 0.72, 0.3, "sleepy");
      drool(out, t, -0.42, 0.62, 0.55, 0.3);
    } else {
      me(out, ci, t, f, [0.34, 0.34, 0.1], { mode: "sit",
        ...em(f, [[sitUp, "cringe", 8], [ls(35), "awkward", 18]]), look: -0.55, headTilt: 11, lean: -5,
        fo: { handR: [330, 640] } });
      drool(out, t, 0.3, 1.06, 0.42, 0.34);
      sweat(out, t, 0.34, 1.5, 0.45);
    }
    heart(out, -0.1, 1.58, 0.4, 0.17, t, "#e87a8a");
  });
  // ---- BEAT 5 heavier ----
  add("street", 36, 39, "dawn", CAM_WALK, (out, ci, t, f) => {
    const { gx } = walkPair(out, ci, t, f, ls(36), le(39) + 0.5, {
      meExpr: [[ls(36), "worried"], [ls(38), "sad", 24]], herExpr: [[ls(36), "sad"], [ls(38), "sad", 26]],
      whisper: true, day: "DAY 9", dark: 0.16 });
    greyCloud(out, gx + 0.5, 2.16, 1.2, 1.7);
    tears(out, t, gx, 1.3, 1.95, 0.26);
  });
  add("street", 40, 42, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // head resting ON his shoulder, whole weight lean, slower walk, tender heart
    const { gx, bx } = frontPair(out, ci, t, f, ls(40) - 0.8, le(42) + 0.8, {
      meExpr: [[ls(40), "blush"], [ls(41), "sad", 26], [ls(42), "worried", 22]],
      herExpr: [[ls(40), "sleepy"], [ls(42), "sad", 24]],
      gap: 0.66, travel: 0.3, day: "DAY 11",
      her: { lean: 19, headTilt: -24, look: 0.3 },
      meO: { lean: -4, headTilt: 7, look: -0.5 } });
    heart(out, (gx + bx) / 2, 1.98, 1.92, 0.22, t, "#c86a8a");
    greyCloud(out, gx + 0.35, 2.2, 1.15, 1.35);
  });
  add("bedroom", 43, 45, "night", CAM_ROOM, (out, ci, t, f) => {
    me(out, ci, t, f, [-0.72, 0, -0.55], { ...em(f, [[ls(43), "sad"], [ls(45), "sad", 20]]),
      look: 0.7, headTilt: 9, arm: "fold", armK: 0.75, armRaw: true });
    friend(out, ci, t, f, [0.42, 0, -0.68], { ...em(f, [[ls(43), "stern"], [ls(44), "worried", 18], [ls(45), "sad", 16]]),
      look: -0.85, lean: 7, arm: "point", armK: kk(f, [[ls(43) + 2.4, 0], [ls(43) + 3.1, 0.9], [ls(45), 0.2]]), armRaw: true,
      talk: talkAt(t, ls(43) + 2.4, le(44)) });
  });
  // ---- BEAT 6 plan + Monday ----
  add("street", 46, 46, "dawn", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(46), le(46) + 0.5, {
      meExpr: [[ls(46), "determined"]], herExpr: [[ls(46), "content"]], whisper: true });
    bubble(out, 0.55, 2.05, 1.95, 0.62, "FRIDAY", "#3a4a7a");
  });
  add("street", 47, 48, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // Friday: she BOUNCES on toes, dance spin + notes; headphones stay on (he touches earcup)
    const bounce = Math.abs(Math.sin(t * 7.5)) * 0.13;
    crush(out, ci, t, f, [-0.62, bounce, 1.58], {
      ...em(f, [[ls(47), "delighted"], [ls(48), "joy", 12]]), look: 0.8,
      lean: Math.sin(t * 3.8) * 11, headTilt: Math.sin(t * 3.8 + 1) * 13,
      arm: "up", armK: 0.95, armRaw: true, sy: 1 + Math.abs(Math.sin(t * 7.5)) * 0.035,
      talk: talkAt(t, ls(47) + 1.8, ls(47) + 3) + talkAt(t, ls(48), le(48) - 0.6) });
    notes(out, t, -0.35, 1.72, 1.95, 0, "#c86a8a");
    heart(out, -0.62, 2.12, 1.9, 0.2, t);
    me(out, ci, t, f, [0.45, 0, 1.72], {
      ...em(f, [[ls(47), "shock", 7], [ls(48), "awkward", 16]]), look: -0.7, still: true,
      fo: { handR: [438, 292] } });
    handFx(out, 0.73, 1.38, 2.02, 0.24, 0.5);
    sweat(out, t, 0.45, 1.78, 2.0);
    if (t < ls(47) + 2) dayStamp(out, -1.62, 2.02, 1.9, 0.92, "FRIDAY");
  });
  add("field", 49, 50, "golden", CAM_PARK, (out, ci, t, f) => {
    // rehearsal: friend plays HER part — pink wig + scarf, squeaky pose, boy cringes
    friend(out, ci, t, f, [-0.62, Math.abs(Math.sin(t * 6)) * 0.05, 0.62], {
      ...em(f, [[ls(49), "smug"], [ls(50), "slygrin", 12]]), look: 0.85, lean: 8, headTilt: -15,
      fo: { handR: [330, 560], handL: [250, 600] }, talk: talkAt(t, ls(49) + 2.2, le(50)) });
    wigScarf(out, -0.16, 1.38, 0.98, 0.62);
    wisp(out, t, -0.28, 1.3, 1.05, 1.1);
    meOff(out, ci, t, f, [0.52, 0, 0.8], { ...em(f, [[ls(49), "awkward"], [ls(50), "cringe", 14]]),
      look: -0.75, lean: -7, arm: "fold", armK: 0.85, armRaw: true });
    sweat(out, t, 0.52, 1.76, 1.1);
    bubble(out, -0.62, 2.18, 0.95, 0.56, "~hi~", "#c23a68");
  });
  add("street", 51, 53, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // Monday teas: both hold BIG steaming cups; she hands him his
    const hand = seg(t, ls(53), ls(53) + 1.4);
    crush(out, ci, t, f, [-0.6, 0, 1.58], { ...em(f, [[ls(51), "delighted"], [ls(53), "smile_closed", 16]]),
      look: 0.85, lean: 8, headTilt: -8,
      fo: { handR: [lerp(470, 610, hand), 560], handL: [150, 580] },
      talk: talkAt(t, ls(53), le(53) - 0.4) });
    me(out, ci, t, f, [0.45, 0, 1.72], { ...em(f, [[ls(51), "nervous"], [ls(53), "blush", 14]]),
      look: -0.7, still: true, fo: { handL: [170, 580] } });
    teaCup(out, t, -0.92, 0.88, 1.95, 0.32); // her own cup in left hand
    teaCup(out, t, lerp(0.02, 0.22, hand), 0.9, 2.0, 0.32); // his cup being handed over
    heart(out, -0.05, 1.82, 1.92, 0.2, t);
    if (t < ls(51) + 2.2) dayStamp(out, -1.62, 2.02, 1.9, 0.92, "MONDAY");
  });
  add("street", 54, 54, "dawn", [[0.35, 1.56, 4.0], [0.3, 1.52, 3.8], [0, 1.05, 1.62], [0, 1.05, 1.62]], (out, ci, t, f) => {
    // chin wipe close-up: her thumb to his chin, tea drop visible, blush
    const wipe = seg(t, ls(54) + 1.7, ls(54) + 3.0);
    crush(out, ci, t, f, [-0.58, 0, 1.58], { ...em(f, [[ls(54), "smile_closed"]]),
      look: 0.85, lean: 12, headTilt: -10,
      fo: { handR: [lerp(480, 645, wipe), lerp(560, 452, wipe)], handL: [150, 580] },
      talk: talkAt(t, ls(54), ls(54) + 1.8) });
    me(out, ci, t, f, [0.42, 0, 1.72], { ...em(f, [[ls(54), "blush"]]), look: -0.7, still: true,
      fo: { handL: [170, 580] } });
    if (wipe > 0.15) handFx(out, 0.3, 1.2, 2.08, 0.27, -0.9);
    // tea drop on chin, wiped away
    if (wipe < 0.95) out.fx.push({ key: "teadrop", cw: 90, ch: 120, mode: "soft",
      x: 0.36, y: 1.19 - wipe * 0.05, z: 2.1, w: 0.11 * (1 - wipe * 0.6), h: 0.15 * (1 - wipe * 0.6),
      draw: (p: Pen) => { p.ell(45, 72, 26, 40, "#a86a3a", 5); p.ell(38, 58, 10, 14, "#d8a86a", 0); } });
    teaCup(out, t, -0.9, 0.88, 1.95, 0.3); teaCup(out, t, 0.2, 0.88, 2.0, 0.3);
    redEars(out, 0.42, 1.36, 2.05, 0.31);
    heart(out, -0.05, 1.86, 1.92, 0.22, t);
  }, 40);
  add("street", 55, 57, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // BURP: gulp (cup tilts to mouth) -> burp cloud+rings -> silence -> her burst laugh shake
    const gulp = seg(t, ls(55) + 1.2, ls(55) + 2.2), burp = ls(55) + 2.7; // burp synced to audio cue 323.8
    const shaking = t > burp + 0.9;
    crush(out, ci, t, f, [-0.6 + (shaking ? Math.sin(t * 24) * 0.02 : 0), 0, 1.58], {
      ...em(f, [[ls(55), "smile_closed"], [burp + 0.25, "shock", 4], [burp + 1, "laugh_xd", 9], [ls(57), "smile_closed", 20]]),
      look: 0.85, lean: 8, headTilt: -8, laugh: F(burp + 0.9), laughFor: 80,
      fo: { handL: [150, 580] }, talk: talkAt(t, ls(55), ls(55) + 1.2) + talkAt(t, ls(56), ls(56) + 1.4) });
    me(out, ci, t, f, [0.45, 0, 1.72], {
      ...em(f, [[ls(55), "nervous"], [burp, "shock", 4], [burp + 0.8, "cringe", 10], [ls(56) + 2, "determined", 18]]),
      look: -0.65, still: true,
      fo: { handL: [lerp(170, 255, gulp), lerp(580, 400, gulp)] } });
    teaCup(out, t, -0.92, 0.88, 1.95, 0.32);
    // his cup rises to mouth for the gulp, then lowers
    const cupY = 0.9 + Math.sin(Math.min(1, gulp) * Math.PI) * 0.34;
    out.fx.push({ key: "teacup2", cw: 200, ch: 200, x: 0.24, y: cupY, z: 2.02, w: 0.32, h: 0.32,
      rot: Math.sin(Math.min(1, gulp) * Math.PI) * -0.55,
      draw: (p: Pen) => { p.poly([[30, 58], [148, 58], [136, 168], [42, 168]], "#e8e2d4", 8);
        p.ell(89, 60, 59, 15, "#a86a3a", 6); p.arc(158, 112, 30, 38, -70, 70, 9);
        p.poly([[30, 96], [144, 96], [141, 122], [34, 122]], "#c8553a", 0); } });
    if (t > burp - 0.05) {
      puffCloud(out, 0.66, 1.36, 2.05, 0.74, (t - burp) / 2.2, false);
      rings(out, 0.55, 1.34, 2.08, 0.7, (t - burp) / 1.3, "#a89a7a");
      if (t < burp + 1.6) bubble(out, 0.05, 1.86, 2.0, 0.56, "BURP!", "#8a6a3a");
    }
    if (shaking && t < ls(57)) tears(out, t, -0.6, 1.36, 1.95, 0.3);
    if (t > ls(56)) heart(out, -0.05, 1.86, 1.92, 0.2, t);
  });
  // ---- BEAT 7 answer ----
  add("street", 58, 59, "golden", CAM_CLOSE, (out, ci, t, f) => {
    // headphones OFF and HELD in his hand; determined -> nervous; her blink/shock
    const off = seg(t, ls(58) + 0.3, ls(58) + 1.3);
    crush(out, ci, t, f, [-0.6, 0, 1.58], {
      ...em(f, [[ls(58), "smile_closed"], [ls(59), "shock", 5]]), look: 0.85, lean: 6, headTilt: -7,
      talk: talkAt(t, ls(59) + 0.5, le(59)) });
    if (off < 0.55) me(out, ci, t, f, [0.45, 0, 1.72], {
      ...em(f, [[ls(58), "determined"]]), look: -0.7, still: true,
      fo: { handR: [lerp(430, 470, off * 2), lerp(560, 270, off * 2)], handL: [lerp(170, 130, off * 2), lerp(580, 280, off * 2)] } });
    else meOff(out, ci, t, f, [0.45, 0, 1.72], {
      ...em(f, [[ls(58) + 1, "worried", 10], [ls(59), "nervous", 12]]), look: -0.75, still: true,
      fo: { handR: [470, 620], handL: [170, 580] } });
    if (off >= 0.55) heldPhones(out, 0.8, 0.98, 2.05, 0.5, 0.32);
    teaCup(out, t, 0.2, 0.88, 2.0, 0.3);
    if (t > ls(59)) bubble(out, -0.95, 2.02, 1.9, 0.44, "!");
  });
  add("street", 60, 64, "golden", CAM_CLOSE, (out, ci, t, f) => {
    // confession: her awe / teary-smile (NO crying face yet), hearts, held headphones + tea
    crush(out, ci, t, f, [-0.6, 0, 1.58], {
      ...em(f, [[ls(60), "awe"], [ls(62), "awe", 18], [ls(63), "smile_closed", 20], [ls(64), "delighted", 16]]),
      look: 0.85, lean: 7, headTilt: -8 });
    if (t > ls(63)) tears(out, t, -0.6, 1.34, 1.95, 0.3);
    meOff(out, ci, t, f, [0.45, 0, 1.72], {
      ...em(f, [[ls(60), "nervous", 10], [ls(61), "smile_closed", 14], [ls(63), "sad", 20], [ls(64), "smile", 16]]),
      look: -0.75, still: true, fo: { handR: [470, 620], handL: [170, 580] },
      talk: talkAt(t, ls(60), le(60)) + talkAt(t, ls(62), le(64)) });
    heldPhones(out, 0.8, 0.98, 2.05, 0.5, 0.32);
    teaCup(out, t, 0.2, 0.88, 2.0, 0.3);
    heart(out, -0.08, 1.92, 1.92, 0.26, t); heart(out, 0.32, 2.02, 1.88, 0.15, t + 1.3, "#e87a8a");
  });
  add("street", 65, 71, "golden", CAM_CLOSE, (out, ci, t, f) => {
    // stare -> park laugh -> crying-laughing (tears HERE) -> sleeve grab visible
    const grab = ls(68) + 1.2;
    crush(out, ci, t, f, [-0.6, 0, 1.58], {
      ...em(f, [[ls(65), "awe"], [ls(66) + 2.2, "laugh_xd", 10], [ls(68), "laugh_xd", 14], [ls(69), "joy", 14]]),
      look: 0.85, lean: kk(f, [[ls(65), 4], [grab, 13]]), headTilt: -9,
      laugh: F(ls(66) + 2.2), laughFor: 130,
      fo: { handR: t > grab ? [628, 540] : [450, 600] },
      talk: talkAt(t, ls(67), ls(67) + 2.6) + talkAt(t, ls(68) + 1, le(68)) + talkAt(t, ls(70), le(70)) });
    if (t > ls(68)) tears(out, t, -0.6, 1.36, 1.95, 0.31);
    if (t > grab) handFx(out, 0.14, 0.98, 2.06, 0.27, -0.7);
    meOff(out, ci, t, f, [0.45, 0, 1.72], {
      ...em(f, [[ls(65), "nervous"], [ls(66), "awkward", 14], [ls(67) + 3, "grin", 12], [ls(69), "smile_closed", 14]]),
      look: -0.75, still: true, fo: { handR: [470, 620], handL: [170, 580] },
      talk: talkAt(t, ls(67) + 3, le(67)) + talkAt(t, ls(69), le(69)) + talkAt(t, ls(71), le(71)) });
    heldPhones(out, 0.8, 0.98, 2.05, 0.5, 0.32);
    heart(out, -0.08, 1.94, 1.92, 0.27, t); heart(out, 0.32, 2.04, 1.88, 0.15, t + 1.3, "#e87a8a");
    steam(out, t, 0.45, 1.86, 2.0, 0.26);
  });
  add("street", 72, 72, "golden", [[0.35, 1.58, 4.6], [0.4, 1.52, 4.3], [0.15, 0.95, 1.7], [0.15, 0.95, 1.7]], (out, ci, t, f) => {
    // she dances BIG in morning light: spin sway, tea cup in raised hand, notes/hearts; boy delighted
    const u = seg(t, ls(72) + 0.4, le(72) + 0.6);
    const dx = lerp(-0.15, 0.85, u), dz = lerp(1.75, 2.3, u);
    const bounce = Math.abs(Math.sin(t * 6.4)) * 0.11;
    crush(out, ci, t, f, [dx, bounce, dz], {
      ...em(f, [[ls(72), "joy"]]), look: 0.3,
      lean: Math.sin(t * 6.4) * 15, headTilt: Math.sin(t * 6.4 + 1) * 16,
      arm: "up", armK: 0.98, armRaw: true, sy: 1 + Math.abs(Math.sin(t * 6.4)) * 0.04,
      talk: talkAt(t, ls(72) + 3.4, le(72)) });
    teaCup(out, t, dx + 0.37, 1.6 + bounce, dz + 0.25, 0.3);
    notes(out, t, dx - 0.55, 1.66, dz + 0.2, 0, "#c86a8a");
    heart(out, dx + 0.05, 2.08, dz + 0.15, 0.24, t); heart(out, dx - 0.52, 2.05, dz + 0.15, 0.15, t + 1.1, "#e87a8a");
    meOff(out, ci, t, f, [-0.85, 0, 1.72], { ...em(f, [[ls(72), "delighted"]]), look: 0.8,
      arm: "chest", armK: 0.75, armRaw: true });
    heldPhones(out, -0.5, 0.96, 2.05, 0.46, 0.32);
  });
  // ---- BEAT 8 truck (implied only: silhouette + headlights + horn rings, then cut) ----
  add("street", 73, 75, "golden", [[0.1, 1.7, 5.6], [0.2, 1.62, 5.2], [0.25, 0.9, 2.0], [0.25, 0.9, 2.0]], (out, ci, t, f) => {
    const horn = 411.6, gone = ls(75) - 0.2; // horn synced to audio horn cue 411.57
    roadBand(out, 3.7, 12);
    const u = seg(t, ls(73), horn);
    const dx = lerp(0.7, 0.98, u);
    if (t < gone) crush(out, ci, t, f, [dx, Math.abs(Math.sin(t * 6.4)) * 0.09, 2.55], {
      ...em(f, [[ls(73), "joy"], [horn, "delighted", 10]]), look: kk(f, [[ls(73), 0.2], [horn, 0.95]]),
      lean: Math.sin(t * 6.4) * (t > horn ? 3 : 13), headTilt: kk(f, [[ls(73), 8], [horn, -8]]),
      arm: "up", armK: kk(f, [[ls(73), 0.95], [horn + 0.4, 0.45]]), armRaw: true });
    if (t < gone) teaCup(out, t, dx + 0.37, 1.58, 2.8, 0.28);
    meOff(out, ci, t, f, [-0.85, 0, 1.95], {
      ...em(f, [[ls(73), "delighted"], [horn, "shock", 4], [ls(75), "terror", 9]]),
      look: 0.85, lean: kk(f, [[ls(73), 0], [horn + 0.4, 17]]),
      fo: { handR: [kk(f, [[ls(73), 450], [horn + 0.35, 650]]), 430] },
      talk: talkAt(t, ls(75), le(75)) });
    if (t > ls(73) + 0.4 && t < gone + 0.4) {
      const a = seg(t, ls(73) + 0.4, horn + 0.7);
      truck(out, lerp(2.9, 1.82, a), 0.96, 3.15, lerp(1.45, 2.1, a));
      headlights(out, lerp(2.9, 1.82, a), 0.7, 3.45, lerp(1.35, 1.9, a), a * 0.85);
      if (t > horn - 0.2) rings(out, 1.82, 1.12, 3.55, 1.05, (t - horn + 0.2) / 1.4, "#e8a83a");
    }
    if (t >= gone) headlights(out, 1.6, 0.8, 3.4, 3.2, Math.max(0, 1 - (t - gone) / 1.6));
  });
  add("street", 76, 78, "dawn", [[0.25, 1.95, 6.3], [0.3, 1.88, 5.9], [0.1, 0.82, 2.0], [0.1, 0.82, 2.0]], (out, ci, t, f) => {
    // aftermath crowd: full bodies, heads uncropped, cracked headphones fully on road foreground,
    // people running in, friend holding boy back by shirt/arm
    roadBand(out, 3.7, 12);
    crackedPhones(out, 0.8, 0.44, 3.0, 1.0);
    meOff(out, ci, t, f, [-0.35, 0, 2.05], { ...em(f, [[ls(76), "terror"], [ls(77), "sad", 26], [ls(78), "sad", 26]]),
      look: 0.85, lean: 15, fo: { handR: [640, 460], handL: [560, 560] } });
    friend(out, ci, t, f, [-1.25, 0, 1.95], { ...em(f, [[ls(76), "shock"], [ls(78), "sad", 24]]),
      look: 0.75, lean: -9, fo: { handR: [655, 500], handL: [590, 590] } });
    handFx(out, -0.68, 1.02, 2.35, 0.27, 0.7); // gripping his shirt/arm
    walk(out, ci, t, folk(51, "#7a5a8c", "#2a2018"), [3.4, 0, 1.7], [1.85, 0, 2.1], ls(76) + 0.4, ls(77) + 1.4, { scale: 0.9, expr: "alarmed" });
    walk(out, ci, t, folk(53, "#3a6e8c", "#4a3220"), [-3.6, 0, 1.6], [-2.15, 0, 2.0], ls(76) + 0.7, ls(77) + 1.8, { scale: 0.9, expr: "worried" });
    stand(out, ci, t, folk(57, "#8c6a3a", "#241a12"), [2.75, 0, 1.35], { scale: 0.88, expr: "sad", look: -0.6 });
    if (t > ls(77)) tears(out, t, -0.35, 1.38, 2.4, 0.3);
  }, 40);
  // ---- BEAT 9 aftermath alone: sad closed mouth, empty space, echo wisp ----
  add("street", 79, 81, "dawn", CAM_WALK, (out, ci, t, f) => {
    walk(out, ci, t, ME, [-0.55, 0, 1.72], [1.35, 0, 1.72], ls(79), le(81) + 0.6, {
      scale: 0.92, ...em(f, [[ls(79), "sad"], [ls(81), "sad", 30]]), look: -0.4 });
    const u = seg(t, ls(79), le(81) + 0.6);
    if (t > ls(80)) { wisp(out, t, lerp(-1.6, 0.3, u) + 0.05, 1.34, 1.95, 0.95);
      heart(out, lerp(-1.6, 0.3, u) + 0.42, 1.78, 1.9, 0.15, t, "#c86a8a"); }
    greyCloud(out, -0.4, 2.22, 1.1, 1.6);
  });
  add("street", 82, 84, "dawn", CAM_WALK, (out, ci, t, f) => {
    // friend matching his pace, empty space on the other side
    walk(out, ci, t, ME, [-0.35, 0, 1.72], [1.15, 0, 1.72], ls(82), le(84) + 0.6, {
      scale: 0.92, ...em(f, [[ls(82), "sad"], [ls(84), "sad", 26]]), look: -0.35 });
    walk(out, ci, t, FRIEND, [-1.45, 0, 1.58], [0.05, 0, 1.58], ls(82), le(84) + 0.6, {
      scale: 0.94, ...em(f, [[ls(82), "sad"]]), look: 0.55 });
  });
  add("street", 85, 87, "dawn", [[0.5, 1.54, 4.05], [0.45, 1.5, 3.8], [0.05, 1.02, 1.68], [0.05, 1.02, 1.68]], (out, ci, t, f) => {
    // final close-up: respectful grief, closed mouth, quiet tears, echo wisp, small heart
    me(out, ci, t, f, [0.28, 0, 1.72], {
      ...em(f, [[ls(85), "sad"], [ls(86), "sad", 24], [ls(87), "sad", 26]]),
      look: -0.25, still: true, headTilt: kk(f, [[ls(85), 4], [ls(87), 10]]),
      arm: "chest", armK: kk(f, [[ls(85), 0.15], [ls(87), 0.85]]), armRaw: true });
    if (t > ls(85) && t < ls(87) + 0.6) wisp(out, t, -0.62, 1.34, 1.95, 0.9);
    if (t > ls(86)) tears(out, t, 0.28, 1.36, 2.02, 0.3);
    if (t > ls(87) + 0.6) heart(out, -0.42, 1.86, 1.9, 0.19, t, "#c86a8a");
  }, 40);
  return splitShots(A);
}

/** ENGAGEMENT: no long static holds — split shots >5.2s into ~4s sub-shots with
 *  alternating framing (punch-in / wide-pan / low angle / push), same staging fn. */
function splitShots(A: Shot[]): Shot[] {
  const out: Shot[] = [];
  let vi = 0;
  const variants: { f: number; dx: number; dy: number; ly: number }[] = [
    { f: 1.0, dx: 0, dy: 0, ly: 0 },
    { f: 0.84, dx: 0.1, dy: 0.04, ly: 0.07 },   // punch-in on punchline/reaction
    { f: 1.09, dx: -0.28, dy: 0.14, ly: -0.03 }, // wide + pan
    { f: 0.9, dx: -0.12, dy: -0.2, ly: 0.05 },  // low angle
    { f: 0.8, dx: 0.22, dy: 0.08, ly: 0.1 },    // tighter reaction
    { f: 1.04, dx: 0.3, dy: 0.1, ly: 0 },       // pan other way
  ];
  for (const s of A) {
    const dur = s.t1 - s.t0;
    if (dur <= 5.2) { out.push(s); vi++; continue; }
    const n = Math.ceil(dur / 4.1);
    const camAt = (u: number): [V3, V3] => {
      const e = u * u * (3 - 2 * u);
      const pos: V3 = [0, 1, 2].map((i) => s.cam[0][i] + (s.cam[1][i] - s.cam[0][i]) * e) as V3;
      const look: V3 = [0, 1, 2].map((i) => s.cam[2][i] + (s.cam[3][i] - s.cam[2][i]) * e) as V3;
      return [pos, look];
    };
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1) / n;
      const v = variants[(vi + k) % variants.length];
      const mk = (u: number, push: number): [V3, V3] => {
        const [pos, look] = camAt(u);
        const f = v.f * push;
        const p2: V3 = [look[0] + (pos[0] - look[0]) * f + v.dx,
                        look[1] + (pos[1] - look[1]) * f + v.dy,
                        look[2] + (pos[2] - look[2]) * f];
        const l2: V3 = [look[0] + v.dx * 0.55, look[1] + v.ly, look[2]];
        return [p2, l2];
      };
      const [p0, l0] = mk(u0, 1.05), [p1, l1] = mk(u1, 0.96); // slow push within sub-shot
      out.push({ ...s, t0: s.t0 + dur * u0, t1: s.t0 + dur * u1, cam: [p0, p1, l0, l1] });
    }
    vi += n;
  }
  return out;
}
