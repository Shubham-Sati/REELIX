// Shot clock (#23, 8 Dec 2026, docs/experiments/2026-12-08-lego-speed): lets a code-drawn (Lego) shot play faster or slower, like the
// AI motion look's storyboard "speed". The engine (Main.tsx) gives each custom shot that has a speed plan a ShotClock; the Lego kit's
// useShotTime() reads it, so everything driven by shot time (cast, camera, breathing, props) plays at that speed. Story time =
// the integral of the speed over screen time, with the same smooth ramps as cli/pipeline.mjs speedSource and tools/speed_ramp.py.
// Shots without a plan get the default clock (story time = screen time), so older videos render exactly as before.
import React from "react";

export type Clock = { map: (screenSec: number) => number };
export const ShotClock = React.createContext<Clock>({ map: (s) => s });

/** Speed plan [[seconds into the shot, speed], ...] -> a clock; null when the plan is missing or all 1.0x. */
export function clockFor(keys: [number, number][] | undefined, seconds: number): Clock | null {
  if (!keys || !keys.length || keys.every((k) => k[1] === 1)) return null;
  const at = (t: number) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t0, v0] = keys[i - 1], [t1, v1] = keys[i];
      if (t <= t1) { let u = (t - t0) / Math.max(1e-6, t1 - t0); u = u * u * (3 - 2 * u); return v0 + (v1 - v0) * u; }
    }
    return keys[keys.length - 1][1];
  };
  const step = 1 / 240, table = [0];
  for (let i = 1; i * step <= seconds + 1; i++) table.push(table[i - 1] + at((i - 0.5) * step) * step);
  const map = (sec: number) => {
    const x = Math.max(0, sec) / step, i = Math.floor(x), a = table[Math.min(i, table.length - 1)], b = table[Math.min(i + 1, table.length - 1)];
    return a + (b - a) * (x - i);
  };
  return { map };
}
