// Render one chunk: node render-chunk.mjs <chunkIndex> <chunkCount>
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
const TOTAL = 12355, FPS = 24, OVERLAP = 24;
const idx = Number(process.argv[2]), count = Number(process.argv[3] ?? 27);
const per = Math.ceil(TOTAL / count);
const startF = idx * per, endF = Math.min(TOTAL - 1, startF + per - 1);
const renderStart = Math.max(0, startF - OVERLAP);
fs.mkdirSync("out", { recursive: true });
const serveUrl = await bundle({ entryPoint: "src/index.ts" });
const composition = await selectComposition({ serveUrl, id: "CrushPhones", inputProps: {} });
console.log(`chunk ${idx}/${count}: frames ${renderStart}-${endF}`);
const t0 = Date.now();
await renderMedia({
  composition, serveUrl, codec: "h264",
  outputLocation: `out/chunk-${String(idx).padStart(2, "0")}.mp4`,
  frameRange: [renderStart, endF], scale: 0.75, concurrency: 3,
  imageFormat: "jpeg", jpegQuality: 92, crf: 15,
  chromiumOptions: { enableMultiProcessOnLinux: true }, timeoutInMilliseconds: 900000,
  onProgress: ({ progress }) => { const p = Math.round(progress * 100); if (p % 20 === 0) console.log(`${p}% ${((Date.now()-t0)/60000).toFixed(1)}min`); },
});
console.log(`done in ${((Date.now()-t0)/60000).toFixed(1)}min`);
