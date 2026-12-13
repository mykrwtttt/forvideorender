import React from "react";
import { Composition } from "remotion";
import { Fiction01, SAMPLE_FRAMES, FULL_FRAMES } from "./videos/fiction01/Fiction01";
import { FPS } from "./videos/fiction01/cast";

export const Root: React.FC = () => (
  <>
    <Composition id="CrushPhonesSample" component={Fiction01} durationInFrames={SAMPLE_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="CrushPhones" component={Fiction01} durationInFrames={FULL_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="CrushPhonesShort" component={Fiction01} durationInFrames={FULL_FRAMES} fps={FPS} width={1080} height={1920} />
  </>
);
