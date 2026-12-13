// Fiction-04 staging: headphone story. Shots keyed to narration line timings (lines.ts L()).
// Nobody frozen: idle life in every shot. Truck implied only (headlights/horn/cut), never impact.
import { Pen, fxPuff, Expr } from "./toon";
import { Stage, CamInfo, stand, profile, walk, exprMorph, keys, FPS, clamp01, smooth, V3, Opt } from "./cast";
import { ME, ME_OFF, CRUSH, FRIEND, TEACHER, folk, Mood } from "./castdefs";
import { SET_X, SetName, dyn } from "./sets";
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
const wisp = (out: Stage, t: number, x: number, y: number, z: number, big = 1) => {
  // soft drifting dots only — no lines (user design fix)
  for (let k = 0; k < 4; k++) {
    const u = ((t * 0.55 + k * 0.27) % 1), kq = Math.round(u * 16) / 16;
    out.fx.push({ key: `dot${kq}`, cw: 90, ch: 90, mode: "soft", tint: 1.05,
      x: x + u * 0.36 * big, y: y + 0.06 * Math.sin(u * 7 + k * 2), z, w: 0.11 * big, h: 0.11 * big,
      draw: (p: Pen) => { const g = p.g; g.globalAlpha = 0.65 * Math.sin(Math.PI * kq);
        g.fillStyle = "#f2a8c0"; g.beginPath(); g.arc(45, 45, 20, 0, 7); g.fill();
        g.fillStyle = "#ffd9e6"; g.beginPath(); g.arc(45, 45, 10, 0, 7); g.fill(); g.globalAlpha = 1; } });
  }
};
const heart = (out: Stage, x: number, y: number, z: number, w: number, t: number, col = "#d84a5a") => {
  const s = w * (1 + 0.12 * Math.sin(t * 6));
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
const thought = (out: Stage, x: number, y: number, z: number, w: number, text: string) => {
  out.fx.push({ key: `th${text}`, cw: 420, ch: 220, x, y, z, w, h: w * 0.52,
    draw: (p: Pen) => { const g = p.g;
      p.ell(210, 96, 196, 82, "#f6f1e2", 7); p.ell(120, 168, 30, 22, "#f6f1e2", 6); p.ell(82, 198, 15, 12, "#f6f1e2", 5);
      g.fillStyle = "#2c2c3a"; g.font = "bold 44px 'DejaVu Sans', sans-serif"; g.textAlign = "center";
      g.fillText(text, 210, 112); } });
};
const dayStamp = (out: Stage, x: number, y: number, z: number, w: number, label: string) => {
  out.fx.push({ key: `day${label}`, cw: 420, ch: 190, x, y, z, w, h: w * 0.45, rot: -0.06,
    draw: (p: Pen) => { const g = p.g;
      p.poly([[16, 16], [404, 16], [404, 174], [16, 174]], "#f4ecd8", 8);
      p.poly([[16, 16], [404, 16], [404, 66], [16, 66]], "#a83a3a", 5);
      g.fillStyle = "#ffffff"; g.font = "bold 34px 'DejaVu Sans', sans-serif"; g.textAlign = "center";
      g.fillText("MORNING WALK", 210, 52);
      g.fillStyle = "#2c2c3a"; g.font = "bold 72px 'DejaVu Sans', sans-serif";
      g.fillText(label, 210, 142); } });
};
const teaCup = (out: Stage, x: number, y: number, z: number, w = 0.16) => {
  out.fx.push({ key: "teacup", cw: 160, ch: 160, x, y, z, w, h: w,
    draw: (p: Pen) => { p.poly([[28, 44], [118, 44], [108, 128], [38, 128]], "#e8e2d4", 7);
      p.ell(73, 46, 45, 12, "#a86a3a", 5);
      p.arc(126, 84, 24, 30, -70, 70, 7); } });
};
const tiffin = (out: Stage, x: number, y: number, z: number, w = 0.3) => {
  out.fx.push({ key: "tiffin", cw: 260, ch: 200, x, y, z, w, h: w * 0.77,
    draw: (p: Pen) => { p.poly([[30, 70], [230, 70], [218, 178], [42, 178]], "#b9c2cc", 7);
      p.poly([[24, 44], [236, 44], [230, 72], [30, 72]], "#8d99a4", 6);
      p.ell(130, 40, 34, 14, "#6a7682", 5);
      p.ell(96, 66, 26, 12, "#f4d98a", 4); p.ell(162, 66, 24, 12, "#e8a86a", 4); } });
};
const headlights = (out: Stage, x: number, y: number, z: number, w: number, a: number) => {
  const kq = Math.round(a * 20) / 20;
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
const crackedPhones = (out: Stage, x: number, y: number, z: number, w = 0.55) => {
  out.fx.push({ key: "cracked", cw: 420, ch: 260, x, y, z, w, h: w * 0.62, rot: -0.12,
    draw: (p: Pen) => { const g = p.g;
      g.strokeStyle = "#16181e"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath();
      g.arc(210, 190, 150, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      g.strokeStyle = "#2e3440"; g.lineWidth = 17; g.beginPath();
      g.arc(210, 190, 150, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
      p.ell(66, 196, 52, 62, "#2e3440", 8); p.ell(354, 196, 52, 62, "#2e3440", 8);
      p.ell(66, 196, 26, 32, "#c0392b", 5); p.ell(354, 196, 26, 32, "#c0392b", 5);
      g.strokeStyle = "#e8e2d4"; g.lineWidth = 5; g.beginPath();
      g.moveTo(340, 150); g.lineTo(362, 188); g.lineTo(344, 214); g.lineTo(368, 240); g.stroke(); } });
};
const sweat = (out: Stage, t: number, x: number, y: number, z: number) => {
  for (let k = 0; k < 3; k++) {
    const u = ((t * 1.6 + k * 0.37) % 1), kq = Math.round(u * 12) / 12;
    out.fx.push({ key: `sw${kq}`, cw: 80, ch: 110, mode: "soft", tint: 1,
      x: x + (k - 1) * 0.22 + u * (k - 1) * 0.14, y: y + 0.16 * u - 0.3 * u * u, z, w: 0.09, h: 0.12,
      draw: (p: Pen) => { p.g.globalAlpha = 0.9 * (1 - u); p.ell(40, 62, 22, 34, "#9fd4ff", 5); p.g.globalAlpha = 1; } });
  }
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

const walkPair = (out: Stage, ci: CamInfo, t: number, f: number, t0: number, t1: number,
  o: { meExpr: [number, Expr, number?][]; herExpr: [number, Expr, number?][]; whisper?: boolean;
       blush?: boolean; leanHer?: number; day?: string }) => {
  const u = seg(t, t0, t1);
  const x = lerp(-1.7, 1.5, u);
  walk(out, ci, t, CRUSH, [-2.15, 0, 1.55], [1.05, 0, 1.55], t0, t1, {
    scale: 0.9, ...em(f, o.herExpr), look: 0.75, lean: o.leanHer ?? 6, headTilt: -8,
  });
  walk(out, ci, t, ME, [-1.35, 0, 1.75], [1.85, 0, 1.75], t0, t1, {
    scale: 0.92, ...em(f, o.meExpr), look: -0.15, headTilt: 2,
  });
  if (o.whisper) wisp(out, t, x + 0.02, 1.52, 1.95, 1);
  if (o.blush) { steam(out, t, x + 0.45, 1.78, 1.95, 0.26); heart(out, x + 0.62, 1.95, 1.9, 0.17, t); }
  if (o.day && t < t0 + 1.6) dayStamp(out, -2.5, 2.15, 0.4, 0.85, o.day);
};
const CAM_WALK: [V3, V3, V3, V3] = [[0.4, 1.66, 5.1], [0.55, 1.6, 4.55], [-0.25, 1.05, 1.2], [-0.1, 1.05, 1.2]];
const CAM_CLOSE: [V3, V3, V3, V3] = [[0.55, 1.64, 3.85], [0.5, 1.6, 3.5], [-0.1, 1.08, 1.3], [-0.05, 1.06, 1.3]];
const CAM_WIDE: [V3, V3, V3, V3] = [[0.2, 1.9, 6.4], [0.3, 1.82, 5.8], [-0.2, 1.0, 0.6], [-0.1, 1.0, 0.6]];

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
  // ---- BEAT 1 cold open: whisper, wide eyes, blush flash ----
  add("street", 1, 1, "dawn", CAM_WIDE, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(1), le(1) + 0.4, {
      meExpr: [[ls(1), "nervous"], [ls(1) + 2.2, "blush", 12]], herExpr: [[ls(1), "delighted"]], whisper: true });
  });
  add("street", 2, 2, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(2) - 1.2, le(2) + 0.6, {
      meExpr: [[ls(2), "shock", 6], [ls(2) + 1.6, "nervous", 14]], herExpr: [[ls(2), "smile_closed"]],
      whisper: true, blush: true });
  });
  add("street", 3, 4, "dawn", [[0.9, 1.6, 3.05], [0.85, 1.57, 2.8], [0.1, 1.14, 1.55], [0.1, 1.12, 1.55]], (out, ci, t, f) => {
    // statue close-up: he heard everything; she walks on oblivious
    walk(out, ci, t, CRUSH, [-1.5, 0, 1.5], [1.6, 0, 1.5], ls(3) - 2, le(4) + 1, {
      scale: 0.9, ...em(f, [[ls(3), "content"]]), look: 0.4, lean: 3 });
    me(out, ci, t, f, [0.28, 0, 1.72], {
      ...em(f, [[ls(3), "shock", 5], [ls(3) + 1.2, "worried", 20], [ls(4), "sad", 24]]),
      look: 0.1, still: true, headTilt: 0 });
    steam(out, t, 0.28, 1.82, 1.9, 0.22);
  }, 38);
  // ---- BEAT 2 park flashback ----
  add("field", 5, 5, "golden", CAM_WIDE, (out, ci, t, f) => {
    meOff(out, ci, t, f, [-0.9, 0, 0.9], { ...em(f, [[ls(5), "nervous"]]), look: 0.8, arm: "fold", armK: 0.6, armRaw: true });
    friend(out, ci, t, f, [-0.15, 0, 0.75], { ...em(f, [[ls(5), "content"]]), look: -0.4 });
    crush(out, ci, t, f, [2.6, 0.34, -0.5], { mode: "sit", ...em(f, [[ls(5), "content"]]), look: -0.5 });
    heart(out, -0.55, 2.0, 1.0, 0.16, t);
  });
  add("field", 6, 7, "golden", CAM_WALK, (out, ci, t, f) => {
    // butt-slap scare -> kettle scream -> chase -> bush
    const slap = ls(6) + (le(6) - ls(6)) * 0.62;
    if (t < slap) {
      meOff(out, ci, t, f, [-0.55, 0, 0.85], { ...em(f, [[ls(6), "sly"], [slap - 0.3, "slygrin", 8]]),
        look: 0.7, lean: kk(f, [[ls(6), 0], [slap - 0.15, 14]]), arm: "reach", armK: kk(f, [[slap - 0.4, 0.1], [slap, 1]]), armRaw: true });
      friend(out, ci, t, f, [0.25, 0, 0.7], { ...em(f, [[ls(6), "content"]]), look: 0.3 });
    } else {
      friend(out, ci, t, f, [0.25, 0, 0.7], { ...em(f, [[slap, "shock", 4], [slap + 0.8, "furious", 10]]),
        look: -0.8, sy: 1 + 0.05 * Math.max(0, Math.sin((t - slap) * 14)) * Math.exp(-(t - slap) * 2),
        arm: "up", armK: 1, armRaw: true, talk: talkAt(t, slap, slap + 0.7) });
      const u = seg(t, slap + 0.15, le(7) - 0.5);
      if (u < 0.85) walk(out, ci, t, ME_OFF, [-0.55, 0, 0.85], [-1.75, 0, 0.6], slap + 0.15, le(7) - 0.5, {
        scale: 0.92, ...em(f, [[slap, "shock", 5], [slap + 1, "laugh", 10]]), look: 0.6 });
      else meOff(out, ci, t, f, [-1.8, -0.28, 0.55], { mode: "fall", ...em(f, [[le(7) - 0.6, "dazed", 8]]), look: 0.4 });
    }
    crush(out, ci, t, f, [2.6, 0.34, -0.5], { mode: "sit", ...em(f, [[ls(6), "content"], [slap + 0.4, "shock", 8], [le(7) - 1, "laugh_xd", 12]]),
      look: -0.8, laugh: F(le(7) - 1), laughFor: 40 });
  });
  add("field", 8, 9, "golden", [[1.5, 1.62, 3.4], [1.35, 1.58, 3.0], [0.7, 1.0, 0.1], [0.7, 1.0, 0.1]], (out, ci, t, f) => {
    crush(out, ci, t, f, [2.15, 0.34, -0.5], { mode: "sit", ...em(f, [[ls(8), "laugh_xd"], [ls(8) + 2.4, "delighted", 16], [ls(9), "smile_closed", 16]]),
      look: -0.85, laugh: F(ls(8)), laughFor: 55, talk: talkAt(t, ls(9), le(9) - 1.2) });
    meOff(out, ci, t, f, [-1.55, -0.1, 0.55], { mode: "fall", ...em(f, [[ls(8), "dazed"], [ls(8) + 2, "blush", 16], [ls(9), "delighted", 14]]), look: 0.85 });
    friend(out, ci, t, f, [-0.5, 0, 0.75], { ...em(f, [[ls(8), "angry"], [ls(9), "smug", 20]]), look: 0.5, arm: "fold", armK: 0.85, armRaw: true });
    heart(out, -1.2, 1.15, 0.8, 0.18, t);
  });
  // ---- BEAT 3 walks + misunderstanding ----
  add("street", 10, 10, "dawn", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(10), le(10) + 0.5, {
      meExpr: [[ls(10), "nervous"]], herExpr: [[ls(10), "delighted"]], day: "DAY 1" });
  });
  add("street", 11, 12, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // shoelace trip, she catches his arm
    const trip = ls(11) + (le(11) - ls(11)) * 0.66;
    const u = seg(t, ls(11), trip);
    const x = lerp(-0.9, 0.15, u);
    walk(out, ci, t, CRUSH, [-1.7, 0, 1.5], [0.0, 0, 1.5], ls(11), trip + 0.4, {
      scale: 0.9, ...em(f, [[ls(11), "content"], [trip, "alarmed", 6], [ls(12), "smile_closed", 14]]), look: 0.7, lean: 5 });
    if (t < trip) walk(out, ci, t, ME_OFF, [-0.9, 0, 1.72], [0.15, 0, 1.72], ls(11), trip, {
      scale: 0.92, ...em(f, [[ls(11), "cool"], [trip - 0.25, "shock", 5]]), look: 0.2, headTilt: -5 });
    else meOff(out, ci, t, f, [0.22, 0, 1.72], { ...em(f, [[trip, "shock", 5], [ls(12), "blush", 14]]),
      look: -0.7, lean: kk(f, [[trip, -13], [trip + 0.5, -4], [ls(12) + 1, 0]]) });
    if (t > ls(12)) { steam(out, t, 0.22, 1.84, 1.95, 0.3); heart(out, 0.45, 2.0, 1.9, 0.16, t); }
    void x;
  });
  add("street", 13, 16, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // headphones reveal, head-shake lie, her relief
    const shake = ls(14) + (le(14) - ls(14)) * 0.45;
    crush(out, ci, t, f, [-0.55, 0, 1.5], { ...em(f, [[ls(13), "content"], [ls(14), "puzzled", 12], [ls(16), "relief", 14], [le(16) - 1, "delighted", 14]]),
      look: 0.8, lean: 7, headTilt: -9, arm: "reach", armK: kk(f, [[ls(14) - 0.6, 0], [ls(14), 0.9], [ls(14) + 1.2, 0.2]]), armRaw: true,
      talk: talkAt(t, ls(14), ls(14) + 1.4) + talkAt(t, ls(16), ls(16) + 2.2) });
    me(out, ci, t, f, [0.32, 0, 1.72], { ...em(f, [[ls(13), "cool"], [ls(14), "nervous", 10], [shake, "awkward", 10], [ls(16), "shock", 8], [le(16) - 1, "worried", 18]]),
      look: kk(f, [[ls(13), 0.2], [shake, -0.85], [shake + 0.35, 0.85], [shake + 0.7, -0.85], [shake + 1.05, 0.2]]),
      headTilt: kk(f, [[shake, -11], [shake + 0.35, 11], [shake + 0.7, -11], [shake + 1.05, 0]]) });
  });
  add("street", 17, 18, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(17) - 1, le(18) + 0.5, {
      meExpr: [[ls(17), "blush"], [ls(18), "overwhelmed", 16]], herExpr: [[ls(17), "smile_closed"]],
      blush: true, leanHer: 9 });
  });
  // ---- BEAT 4 every day ----
  add("street", 19, 19, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(19) - 1, le(19) + 0.6, {
      meExpr: [[ls(19), "shock", 6], [ls(19) + 1.8, "nervous", 16]], herExpr: [[ls(19), "smile_closed"]],
      whisper: true, blush: true, day: "DAY 3" });
  });
  add("bedroom", 20, 22, "night", [[1.15, 1.6, 2.9], [1.0, 1.56, 2.55], [-0.35, 1.05, -0.9], [-0.35, 1.05, -0.9]], (out, ci, t, f) => {
    me(out, ci, t, f, [-0.85, 0, -0.55], { ...em(f, [[ls(20), "worried"], [ls(21), "nervous", 12], [ls(22), "cringe", 14]]),
      look: 0.75, arm: "shrug", armK: kk(f, [[ls(21), 0.2], [ls(21) + 0.8, 0.95], [ls(22), 0.3]]), armRaw: true });
    friend(out, ci, t, f, [0.35, 0, -0.75], { ...em(f, [[ls(20), "deadpan"], [ls(21), "smug", 14], [ls(22), "smug_content", 12]]),
      look: -0.8, arm: "point", armK: kk(f, [[ls(20) + 1, 0], [ls(20) + 1.6, 0.9], [ls(22) + 1, 0.9]]), armRaw: true,
      talk: talkAt(t, ls(20) + 0.8, ls(21) + 2.5) + talkAt(t, ls(22), le(22)) });
  });
  add("street", 23, 24, "day", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(23), le(24) + 0.5, {
      meExpr: [[ls(23), "nervous"], [ls(24), "shock", 8]], herExpr: [[ls(23), "delighted"]],
      whisper: true, day: "DAY 4" });
  });
  add("street", 25, 25, "day", CAM_CLOSE, (out, ci, t, f) => {
    // bad singing + hiccup confession
    walkPair(out, ci, t, f, ls(25) - 1, le(25) + 0.6, {
      meExpr: [[ls(25), "cringe"], [ls(25) + 3, "shock", 6], [le(25) - 1.4, "blush", 14]],
      herExpr: [[ls(25), "joy"], [le(25) - 2.2, "laugh", 10]], whisper: true, blush: true, day: "DAY 6" });
  });
  add("corridor", 26, 26, "day", [[1.3, 1.6, 3.2], [1.15, 1.56, 2.85], [-0.3, 1.05, -0.8], [-0.3, 1.05, -0.8]], (out, ci, t, f) => {
    crush(out, ci, t, f, [-0.62, 0, -0.55], { ...em(f, [[ls(26), "delighted"]]), look: 0.8, lean: 8,
      arm: "reach", armK: 0.55 + 0.3 * Math.sin(t * 1.8), armRaw: true, prop: "spoon" });
    me(out, ci, t, f, [0.3, 0, -0.4], { ...em(f, [[ls(26), "blush"], [le(26) - 1.2, "overwhelmed", 14]]), look: -0.7, still: true });
    tiffin(out, -0.35, 0.95, -0.25, 0.34);
    steam(out, t, 0.3, 1.84, -0.2, 0.3); heart(out, 0.52, 2.0, -0.25, 0.17, t);
    stand(out, ci, t, folk(41, "#8c6a3a", "#241a12"), [1.7, 0, -1.5], { scale: 0.9, expr: "shock", look: -0.6 });
    stand(out, ci, t, folk(43, "#4a7a6e", "#3a2a1a"), [-2.1, 0, -1.6], { scale: 0.9, expr: "delighted", look: 0.6 });
  });
  // lap scene (field bench): invitation -> lie down -> hair play -> fart -> drool
  add("field", 27, 29, "golden", [[1.35, 1.55, 3.3], [1.2, 1.5, 2.95], [-0.1, 0.85, -0.1], [-0.1, 0.85, -0.1]], (out, ci, t, f) => {
    crush(out, ci, t, f, [-0.42, 0.34, -0.05], { mode: "sit", ...em(f, [[ls(27), "smile_closed"], [ls(29), "content", 20]]),
      look: 0.55, headTilt: 7, arm: "reach", armK: kk(f, [[ls(27) + 0.6, 0], [ls(27) + 1.3, 0.85], [ls(28), 0.3], [ls(29), 0.75]]), armRaw: true,
      talk: talkAt(t, ls(27) + 1.2, le(27)) });
    const lie = seg(t, ls(28) + 0.8, ls(28) + 2.2);
    if (lie < 0.5) me(out, ci, t, f, [0.55, 0, 0.25], { ...em(f, [[ls(27), "shock", 7], [ls(28), "blush", 14]]), look: -0.7, lean: kk(f, [[ls(28), 0], [ls(28) + 1.4, -16]]) });
    else me(out, ci, t, f, [0.18, 0.02, 0.12], { mode: "fall", tilt: 52, ...em(f, [[ls(28) + 1.6, "blush", 12], [ls(29), "content", 24]]), look: 0.2, still: true });
    if (t > ls(28) + 1.6) { steam(out, t, 0.05, 1.05, 0.35, 0.24); heart(out, 0.55, 1.35, 0.3, 0.17, t); }
  });
  add("field", 30, 35, "golden", [[1.1, 1.45, 2.9], [1.0, 1.42, 2.6], [-0.05, 0.8, -0.05], [-0.05, 0.8, -0.05]], (out, ci, t, f) => {
    const fart = ls(30) + (le(30) - ls(30)) * 0.55;
    crush(out, ci, t, f, [-0.42, 0.34, -0.05], { mode: "sit",
      ...em(f, [[ls(30), "content"], [fart + 0.25, "shock", 5], [fart + 1.1, "laugh_xd", 10], [ls(34), "smug", 16], [ls(35), "smile_closed", 18]]),
      look: 0.6, headTilt: 8, laugh: F(fart + 0.9), laughFor: 60,
      lean: kk(f, [[ls(32), 4], [ls(32) + 1.6, 15], [ls(33), 6]]) });
    if (t < ls(34)) me(out, ci, t, f, [0.18, 0.02, 0.12], { mode: "fall", tilt: 52,
      ...em(f, [[ls(30), "content"], [fart, "shock", 4], [fart + 0.8, "cringe", 10], [ls(33), "overwhelmed", 16]]), look: 0.1, still: true });
    else me(out, ci, t, f, [0.42, 0.34, 0.08], { mode: "sit",
      ...em(f, [[ls(34), "cringe"], [ls(35), "awkward", 18]]), look: -0.5, headTilt: 10 });
    if (t > ls(32) + 1.2 && t < ls(33) + 1) wisp(out, t, -0.12, 1.12, 0.3, 0.8);
  });
  // ---- BEAT 5 heavier ----
  add("street", 36, 39, "dawn", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(36), le(39) + 0.5, {
      meExpr: [[ls(36), "worried"], [ls(38), "sad", 24]], herExpr: [[ls(36), "sad"], [ls(38), "gloom", 26]],
      whisper: true, leanHer: 3, day: "DAY 9" });
  });
  add("street", 40, 42, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // head on shoulder, slower walk
    walkPair(out, ci, t, f, ls(40) - 1.5, le(42) + 0.6, {
      meExpr: [[ls(40), "blush"], [ls(41), "sad", 26], [ls(42), "worried", 22]],
      herExpr: [[ls(40), "sleepy"], [ls(42), "sad", 24]], leanHer: 14, day: "DAY 11" });
    heart(out, 0.15, 2.05, 1.9, 0.15, t, "#c86a8a");
  });
  add("bedroom", 43, 45, "night", [[1.15, 1.6, 2.9], [1.0, 1.56, 2.55], [-0.35, 1.05, -0.9], [-0.35, 1.05, -0.9]], (out, ci, t, f) => {
    me(out, ci, t, f, [-0.85, 0, -0.55], { ...em(f, [[ls(43), "sad"], [ls(45), "gloom", 20]]),
      look: 0.7, headTilt: 9, arm: "fold", armK: 0.7, armRaw: true });
    friend(out, ci, t, f, [0.35, 0, -0.75], { ...em(f, [[ls(43), "stern"], [ls(44), "worried", 18]]),
      look: -0.8, lean: 6, talk: talkAt(t, ls(43) + 2.2, le(44)) });
  });
  // ---- BEAT 6 plan + Monday ----
  add("street", 46, 48, "dawn", CAM_WALK, (out, ci, t, f) => {
    walkPair(out, ci, t, f, ls(46), le(48) + 0.5, {
      meExpr: [[ls(46), "determined"], [ls(47), "shock", 7], [ls(48), "awkward", 16]],
      herExpr: [[ls(46), "content"], [ls(47), "delighted", 10], [ls(48), "joy", 12]],
      whisper: true, day: "FRIDAY" });
  });
  add("field", 49, 50, "golden", CAM_CLOSE, (out, ci, t, f) => {
    // friend plays her part (rehearsal)
    friend(out, ci, t, f, [-0.55, 0, 0.6], { ...em(f, [[ls(49), "smug"], [ls(50), "slygrin", 12]]),
      look: 0.8, lean: 10, headTilt: -12, arm: "chest", armK: 0.85, armRaw: true, talk: talkAt(t, ls(49) + 1.6, le(50)) });
    meOff(out, ci, t, f, [0.4, 0, 0.8], { ...em(f, [[ls(49), "cringe"], [ls(50), "awkward", 14]]), look: -0.75, arm: "fold", armK: 0.8, armRaw: true });
  });
  add("street", 51, 57, "dawn", CAM_CLOSE, (out, ci, t, f) => {
    // Monday teas, chin wipe, burp
    const burp = ls(55) + (le(55) - ls(55)) * 0.52;
    crush(out, ci, t, f, [-0.55, 0, 1.5], { ...em(f, [[ls(51), "delighted"], [ls(54), "smile_closed", 16], [burp + 0.3, "shock", 5], [burp + 1, "laugh_xd", 10], [ls(57), "smile_closed", 18]]),
      look: 0.8, lean: kk(f, [[ls(51), 5], [ls(54) + 1.4, 13], [ls(55), 6]]), headTilt: -8,
      arm: "reach", armK: kk(f, [[ls(52), 0.4], [ls(53), 0.9], [ls(54) + 1.2, 0.95], [ls(55), 0.35]]), armRaw: true,
      laugh: F(burp + 0.8), laughFor: 50, talk: talkAt(t, ls(53), ls(54) + 0.8) });
    me(out, ci, t, f, [0.32, 0, 1.72], { ...em(f, [[ls(51), "nervous"], [ls(54), "blush", 14], [burp, "shock", 5], [burp + 0.8, "cringe", 10], [ls(56), "worried", 20]]),
      look: -0.65, still: t > ls(54) });
    teaCup(out, -0.08, 1.02, 1.85); teaCup(out, 0.52, 1.0, 1.95);
    if (t > ls(54) + 1) { steam(out, t, 0.32, 1.84, 1.95, 0.28); heart(out, 0.55, 2.0, 1.9, 0.16, t); }
    if (t > ls(51) && t < ls(53)) dayStamp(out, -2.5, 2.15, 0.4, 0.85, "MONDAY");
  });
  // ---- BEAT 7 answer ----
  add("street", 58, 64, "golden", [[0.75, 1.64, 3.7], [0.68, 1.6, 3.35], [-0.05, 1.08, 1.45], [-0.05, 1.08, 1.45]], (out, ci, t, f) => {
    crush(out, ci, t, f, [-0.55, 0, 1.5], { ...em(f, [[ls(58), "smile_closed"], [ls(59), "shock", 6], [ls(60), "awe", 16], [ls(62), "cry", 30], [ls(64), "relief", 20]]),
      look: 0.8, lean: 6, headTilt: -7 });
    if (t < ls(59)) me(out, ci, t, f, [0.32, 0, 1.72], { ...em(f, [[ls(58), "determined"]]), look: -0.7,
      arm: "up", armK: kk(f, [[ls(58), 0.1], [ls(58) + 0.9, 1]]), armRaw: true });
    else meOff(out, ci, t, f, [0.32, 0, 1.72], { ...em(f, [[ls(59), "nervous", 10], [ls(60), "smile_closed", 14], [ls(63), "sad", 20], [ls(64), "smile", 16]]),
      look: -0.75, arm: "chest", armK: kk(f, [[ls(60), 0.2], [ls(61), 0.9], [ls(64), 0.5]]), armRaw: true,
      talk: talkAt(t, ls(60), ls(60) + 1) + talkAt(t, ls(62), le(64)) });
    teaCup(out, 0.55, 0.98, 1.95);
    if (t > ls(60)) heart(out, -0.1, 2.1, 1.85, 0.2, t);
  }, 40);
  add("street", 65, 71, "golden", CAM_CLOSE, (out, ci, t, f) => {
    crush(out, ci, t, f, [-0.55, 0, 1.5], { ...em(f, [[ls(65), "awe"], [ls(66) + 1.8, "laugh_xd", 10], [ls(68), "cry", 18], [ls(69), "joy", 14]]),
      look: 0.8, lean: kk(f, [[ls(65), 3], [ls(68), 11]]), headTilt: -8,
      laugh: F(ls(66) + 1.8), laughFor: 55, arm: "reach", armK: kk(f, [[ls(68), 0.2], [ls(68) + 1, 0.9]]), armRaw: true,
      talk: talkAt(t, ls(67), ls(67) + 2.4) + talkAt(t, ls(68) + 1, le(68)) + talkAt(t, ls(70), le(70)) });
    meOff(out, ci, t, f, [0.32, 0, 1.72], { ...em(f, [[ls(65), "nervous"], [ls(66), "awkward", 14], [ls(67) + 2.6, "grin", 12], [ls(69), "smile_closed", 14]]),
      look: -0.75, talk: talkAt(t, ls(67) + 2.6, le(67)) + talkAt(t, ls(69), le(69)) + talkAt(t, ls(71), le(71)) });
    heart(out, -0.1, 2.12, 1.85, 0.22, t); heart(out, 0.28, 2.3, 1.8, 0.15, t + 1.3, "#e87a8a");
    steam(out, t, 0.32, 1.84, 1.95, 0.22);
  });
  add("street", 72, 72, "golden", CAM_WIDE, (out, ci, t, f) => {
    // she dances in morning light
    const u = seg(t, ls(72) + 0.6, le(72) + 0.8);
    const dx = lerp(-0.55, 0.75, u), dz = lerp(1.5, 2.35, u);
    crush(out, ci, t, f, [dx, Math.abs(Math.sin(t * 5.2)) * 0.09, dz], {
      ...em(f, [[ls(72), "joy"]]), look: 0.3, headTilt: 10 * Math.sin(t * 5.2),
      lean: 9 * Math.sin(t * 5.2 + 1), arm: "up", armK: 0.95, armRaw: true,
      sy: 1 + 0.03 * Math.abs(Math.sin(t * 5.2)) });
    meOff(out, ci, t, f, [-0.15, 0, 1.72], { ...em(f, [[ls(72), "delighted"]]), look: 0.65, arm: "chest", armK: 0.7, armRaw: true });
    teaCup(out, dx + 0.42, 1.55 + Math.abs(Math.sin(t * 5.2)) * 0.09, dz + 0.2);
    heart(out, dx + 0.1, 2.25, dz, 0.2, t);
  });
  // ---- BEAT 8 truck (implied only) ----
  add("street", 73, 75, "golden", CAM_WIDE, (out, ci, t, f) => {
    const horn = ls(73) + (le(73) - ls(73)) * 0.62;
    const u = seg(t, ls(73), horn);
    const dx = lerp(0.75, 1.35, u), dz = lerp(2.35, 2.9, u);
    if (t < horn + 0.55) crush(out, ci, t, f, [dx, Math.abs(Math.sin(t * 5.2)) * 0.08, dz], {
      ...em(f, [[ls(73), "joy"], [horn, "shock", 4]]), look: kk(f, [[ls(73), 0.2], [horn, 0.95]]),
      headTilt: kk(f, [[ls(73), 8], [horn, -6]]), arm: "up", armK: kk(f, [[ls(73), 0.95], [horn + 0.3, 0.3]]), armRaw: true });
    meOff(out, ci, t, f, [-0.15, 0, 1.72], {
      ...em(f, [[ls(73), "delighted"], [horn, "shock", 4], [ls(75), "terror", 10]]),
      look: 0.8, lean: kk(f, [[ls(73), 0], [horn + 0.4, 16]]),
      arm: "reach", armK: kk(f, [[ls(73), 0.2], [horn + 0.35, 1]]), armRaw: true,
      talk: talkAt(t, ls(75), le(75)) });
    if (t > horn - 0.5) headlights(out, 2.15, 0.9, 3.1, 3.4, seg(t, horn - 0.5, horn + 0.45));
  });
  add("street", 76, 78, "dawn", [[1.5, 1.35, 3.6], [1.35, 1.28, 3.25], [0.25, 0.72, 2.1], [0.25, 0.7, 2.1]], (out, ci, t, f) => {
    // silence: cracked headphones on road, people running, held back
    crackedPhones(out, 0.65, 0.38, 2.45, 0.95);
    meOff(out, ci, t, f, [-0.55, 0, 1.85], { ...em(f, [[ls(76), "terror"], [ls(77), "cry", 26], [ls(78), "gloom", 26]]),
      look: 0.8, lean: 12, arm: "reach", armK: 0.9, armRaw: true });
    friend(out, ci, t, f, [-1.05, 0, 1.7], { ...em(f, [[ls(76), "shock"], [ls(78), "sad", 24]]),
      look: 0.7, lean: -7, arm: "hug", armK: 0.9, armRaw: true });
    walk(out, ci, t, folk(51, "#7a5a8c", "#2a2018"), [3.2, 0, 1.4], [1.7, 0, 2.0], ls(76) + 0.4, ls(77) + 1.2, { scale: 0.9, expr: "alarmed" });
    walk(out, ci, t, folk(53, "#3a6e8c", "#4a3220"), [-3.4, 0, 1.2], [-1.9, 0, 1.9], ls(76) + 0.7, ls(77) + 1.6, { scale: 0.9, expr: "worried" });
  }, 40);
  // ---- BEAT 9 aftermath ----
  add("street", 79, 81, "dawn", CAM_WALK, (out, ci, t, f) => {
    // same route alone; her echo wisp with nobody there
    walk(out, ci, t, ME, [-1.35, 0, 1.75], [1.85, 0, 1.75], ls(79), le(81) + 0.6, {
      scale: 0.92, ...em(f, [[ls(79), "gloom"], [ls(81), "sad", 30]]), look: -0.35, headTilt: 8 });
    const u = seg(t, ls(79), le(81) + 0.6);
    if (t > ls(80)) wisp(out, t, lerp(-1.7, 1.5, u) + 0.02, 1.52, 1.95, 0.85);
  });
  add("street", 82, 84, "dawn", CAM_WALK, (out, ci, t, f) => {
    walk(out, ci, t, ME, [-1.35, 0, 1.75], [1.2, 0, 1.75], ls(82), le(84) + 0.6, {
      scale: 0.92, ...em(f, [[ls(82), "sad"], [ls(84), "gloom", 26]]), look: -0.3, headTilt: 7 });
    walk(out, ci, t, FRIEND, [-2.15, 0, 1.5], [0.4, 0, 1.5], ls(82), le(84) + 0.6, {
      scale: 0.94, ...em(f, [[ls(82), "sad"]]), look: 0.55, headTilt: 5 });
  });
  add("street", 85, 87, "dawn", [[0.85, 1.56, 2.7], [0.8, 1.52, 2.45], [0.12, 1.14, 1.6], [0.12, 1.12, 1.6]], (out, ci, t, f) => {
    me(out, ci, t, f, [0.18, 0, 1.72], {
      ...em(f, [[ls(85), "sad"], [ls(86), "gloom", 24], [ls(87), "cry", 26]]),
      look: 0.05, still: true, headTilt: kk(f, [[ls(85), 4], [ls(87), 11]]) });
    if (t > ls(85) && t < ls(87)) wisp(out, t, -0.28, 1.52, 1.95, 0.8);
    if (t > ls(87) + 0.8) heart(out, -0.35, 1.95, 1.85, 0.16, t, "#c86a8a");
  }, 38);
  return A;
}
