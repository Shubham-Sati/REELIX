// The contract between the pipeline and the renderer: videos/<slug>/project/timeline.json
export type Motion = "zoom-in" | "zoom-out" | "pan-left" | "pan-right" | "pan-up" | "pan-down";
/** engine: image = picture + camera move; parallax = cut-out subject over its background (2.5D);
 *  kinetic = GSAP animated big text over a dimmed picture; custom = a per-video React/Three.js/GSAP component;
 *  clip = an AI-animated video clip (Wan image-to-video), already graded and timed to the shot. */
export type Engine = "image" | "parallax" | "kinetic" | "custom" | "clip";
export type Scene = {
  image: string; start: number; duration: number; motion: Motion; label?: string;
  note?: string;               // the shot's own label (storyboard shot "label"), drawn in the top band under the scene label
  engine?: Engine;
  fg?: string;                 // parallax: cut-out subject PNG (transparent)
  text?: string; sub?: string; // kinetic: headline + small line
  component?: string;          // custom: file name in project/custom without .tsx
  clip?: string;               // clip: video file in assets (e.g. clips/s1_0.mp4)
  props?: Record<string, unknown>;
  speed?: [number, number][];  // custom (Lego): speed plan [[seconds into the shot, speed], ...] from the storyboard (#23); absent = 1.0x
};
export type Word = { text: string; start: number; end: number };
export type Sfx = { file: string; start: number; volume?: number };
export type FontName = "Montserrat" | "Anton" | "BebasNeue" | "Fraunces" | "Caveat" | "BricolageGrotesque";
export type Timeline = {
  width: number; height: number; fps: number; title: string; accent: string; font?: FontName;
  scenes: Scene[]; voice: string; music: string | null; musicVolume?: number; captions: Word[]; durationSec: number;
  musicDuck?: boolean;      // music dips under the voice, up in real pauses (new videos from 8 Dec 2026; older timelines: flat level as before)
  showCaptions?: boolean;   // draw the word captions on the video (brief.json captions; off unless asked for)
  sfx?: Sfx[];
  lines?: { speaker: string; start: number; end: number; text?: string }[];   // spoken lines (3D figures move their mouths on their own lines)
};
