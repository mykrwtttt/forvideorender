// Fiction #1 composition: 1920x1080 landscape (local amendment), painted ink post chain from rail
// template (ink -> lens -> bloom -> NEUTRAL tonemap -> grade), burned-in word-highlight captions.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, getInputProps } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { FPS } from "./cast";
import CAPTIONS from "./captions.json";

export const SAMPLE_FRAMES = 10 * FPS;
export const FULL_FRAMES = Math.ceil(514.787 * FPS);

type Cue = { s: number; e: number; parts: [string, boolean][] };
const cues = CAPTIONS as Cue[];
const Captions: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  const cue = cues.find((c) => t >= c.s && t < c.e);
  if (!cue) return null;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 64, pointerEvents: "none" }}>
      <div style={{
        fontFamily: "'DejaVu Sans', Arial, sans-serif", fontWeight: 800, fontSize: 54, lineHeight: 1.18,
        color: "#ffffff", textAlign: "center", maxWidth: 1560,
        textShadow: "0 3px 0 rgba(0,0,0,0.9), 3px 0 0 rgba(0,0,0,0.9), -3px 0 0 rgba(0,0,0,0.9), 0 -3px 0 rgba(0,0,0,0.9), 0 6px 18px rgba(0,0,0,0.65)",
      }}>
        {cue.parts.map(([text, hi], i) => (
          <span key={i} style={hi ? { color: "#ffd21f" } : undefined}>{text}</span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const fxSeen = new Set<string>();
const fxLog = <T extends object>(name: string, o: T): T => {
  const x = o as unknown as Record<string, unknown>;
  const key = typeof x.render === "function" ? "render" : "update";
  const orig = x[key] as ((...a: unknown[]) => unknown) | undefined;
  x[key] = function (this: unknown, ...a: unknown[]) {
    if (!fxSeen.has(name)) { fxSeen.add(name); console.log(`[FX] ${name} active`); }
    return orig ? orig.apply(this, a) : undefined;
  };
  return o;
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene, gl } = useThree();
  const world = useMemo(() => new World(), []);
  // LOCAL (no-GPU VM): set is static, characters are billboards with contact blobs —
  // render the shadow map once per tab instead of every frame.
  useMemo(() => { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; }, [gl]);
  const fx = useMemo(() => {
    const lens = new LensBlur({ maxCoC: 8, nearScale: 1.2 });
    fxLog("lens", lens.main);
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 4, radius: 0.6 });
    return {
      ink: fxLog("ink", new InkPass(scene, camera as THREE.PerspectiveCamera)),
      lens,
      bloom: fxLog("bloom", bloom),
      tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
      grade: fxLog("grade", new GradeEffect(GRADES.day, GRADE_STRENGTH.day)),
    };
  }, [camera, scene]);
  const cam = camera as THREE.PerspectiveCamera;
  const { focus, grade } = world.update(f, cam, scene);
  noInkFallback(world.root);
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, focus.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = 5;
  gradeFor(fx.grade, grade);
  const post = (getInputProps() as { post?: { ink?: boolean; bloom?: boolean; grade?: boolean } }).post ?? {};
  const passes = [...(post.ink === false ? [] : [fx.ink]), ...(post.bloom === false ? [] : [fx.bloom]), fx.tone, ...(post.grade === false ? [] : [fx.grade])];
  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={0}>
        {passes.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      </EffectComposer>
    </>
  );
};

export const Fiction01: React.FC = () => {
  const f = useCurrentFrame();
  // LOCAL: captions burned from ASS after upscale for the full render; in-composition
  // captions only when explicitly requested via input props (sample/QA).
  const showCaps = (getInputProps() as { captions?: boolean }).captions === true;
  return (
    <AbsoluteFill style={{ background: "#2c3644" }}>
      <ThreeCanvas width={1920} height={1080} shadows="soft"
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.12 }}
        camera={{ fov: 42, near: 0.15, far: 80 }}>
        <Inner />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 78% 66% at 50% 46%, rgba(0,0,0,0) 58%, rgba(16,10,26,0.30) 100%)", pointerEvents: "none" }} />
      {showCaps ? <Captions f={f} /> : null}
    </AbsoluteFill>
  );
};
