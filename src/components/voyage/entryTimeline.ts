/** Shared cinema clock, independent of frame rate. */
export const ENTRY_SECONDS = 12;
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export function entryEnvelope(progress: number) {
  const p = clamp01(progress);
  const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
  return {
    warp: smooth((p - 0.12) / 0.24) * (1 - smooth((p - 0.65) / 0.28)),
    reveal: smooth(p / 0.14),
    settle: smooth((p - 0.8) / 0.2),
  };
}
