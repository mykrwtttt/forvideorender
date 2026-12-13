// Cast identity fiction-04 (headphone story). Narrator signature: big headphones (hat "phones").
// Variants: ME (phones on), ME_OFF (headphones off/around neck era), ME_BARE (park, before phones).
import type { Who } from "./cast";

export const ME: Who = { i: 3, okey: "me-phones", o: { jacket: "#f3ead8", pants: "#4a4a58", boots: "#2a2018", scarf: "#c0392b", hat: "phones", cap: "#2e3440", hair: "#241a12" } };
export const ME_OFF: Who = { i: 3, okey: "me-off", o: { jacket: "#f3ead8", pants: "#4a4a58", boots: "#2a2018", scarf: "#c0392b", hat: "hair", hair: "#241a12" } };
export const CRUSH: Who = { i: 13, okey: "crush4-pretty2", o: { jacket: "#f6c3d0", pants: "#7a5a7e", boots: "#5a3a3a", hat: "hair", hair: "#2b170e", hairdo: "long", dress: "#f2a8bc", pretty: true, skin: "#ffe9dc" } };
export const FRIEND: Who = { i: 11, okey: "friend4", o: { jacket: "#4a7a3a", pants: "#3b3f52", boots: "#2a2018", hat: "hair", hair: "#241a12" } };
export const TEACHER: Who = { i: 17, okey: "teacher", o: { jacket: "#5a4a6e", pants: "#3a3a44", boots: "#2a2018", hat: "hair", hair: "#6a6a72", glasses: true } };
export const folk = (i: number, jacket: string, hair?: string): Who => ({
  i, okey: `folk${i}`, o: { jacket, pants: "#4a4a58", boots: "#2a2018", ...(hair ? { hat: "hair", hair } : {}) },
});
export type Mood = "dawn" | "day" | "golden" | "night" | "warm";
