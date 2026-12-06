---
name: mantis-v23
description: v23 mantis-shrimp explainer (9:16, crustacean cast): reusable kit pieces, shared takes across shot cuts, and framing fixes for small animals, scales, maps and light beams
metadata:
  type: project
---

Kit: videos/2026-11-29-your-eyes-can-t-see-this-punch-lego/project/custom/_kit.tsx

- Batch 1 pieces: Shrimp (body plan: segments, stalked banded eyes, folding clubs clubR/L, xray + striped muscle, shimmer, shrimpClubTip/shrimpEyes), Crab (crack + crackW, dizzy), ReefSet, AquaStudio, Clinic + FishBowl, Lids (slow blink), Person (bun/glasses/scrubs V), Gauge, ToyHammer, SnailShell (split), Saddle/Chip, Latch, ArmModel + armPoint, Streaks/WaterRing/Flash/Bubbles/SandPuff.
- Batch 2 pieces: BalanceScale (tilt, left/right/leftBelow slots), BigBubble (silver soap bubble, squash to pop), BubbleCloud (silver bubbles blooming from a point), SunBall + FlashStar (same yellow glow for a comparison), GlassCrack (star crack on a pane), Aquarium + LivingRoom (STAND_Y), IndiaMap (Natural Earth outline of south India + Sri Lanka extruded over a sea tray, mapXZ, PLACES), MapPin, Peg (rising colour peg, PEG16 rainbow), LightBeam (uv rod / polar parallel bars / spin helix).
- Shared takes fed VIDEO time V (FlashSunTake, CrabHitTake, PegsTake, BeamsTake): when the narration's word for a beat falls in the next shot, the shot cuts into the take at a CUT time and the next shot keeps rendering the same take with V = start + t. The engine passes `start` to every custom shot.
- Rude-shape check: a translucent upright capsule with a ball tip next to a pink pill (see-through arm + muscle) reads phallic. Fold such parts diagonally, flatten the knob, stripe the muscle.
- Framing (9:16, fov 40, visible half-width ~0.2 x distance): a 0.9 m animal side-on needs ~3.5 m; Mantis (s 0.6) + Crab side by side ~3.5 m; a balance scale with pans at +-0.62 ~4.7 m; two glowing balls 0.75 apart ~3.9 m. First passes were always too close.
- A crab hit on the shell: face the crab toward the camera (rotY ~0.25) so its flank faces the striker; marks on the shell go on the ellipsoid surface (centre + n * radii) or they hide inside it. Crab crack lines at default width are invisible beyond 2 m: crackW 2.6.
- Light beams into an eye: start the close-up ~1.25 m out (0.85 m made the UV rod fill the frame) and pull back only to ~3.7 m, keeping the look point near the eye so the animal stays in frame.
- Batch 3 pieces: Globe (flat land discs on the surface, never full balls: they bulge out), Fan (scan triangle), Plinth, ColourStrip, Lab (island counter LAB_Y, people behind it at z -0.6 facing camera), Dish + BarFlow (polarised bars), EyeModel/CubeCam/ChipStack (BAND6 stripes shared), Scope (tube), MOUSE (Quad spec), Monitor + TissueScreen, DishesTake; props microscope, toy-satellite.
- RoundedBox with round*size near half the box edge renders crumpled/lumpy (satellite body): keep round <= 0.15 on small boxes or use a cylinder. Reflected-light comparisons: give each dish its own V (in from its outer side, out to the inner side) or the beams of neighbours cross into one tangle.

- (moved from MEMORY.md) v28 your-eyes-can-t-see-this-punch: a payoff prop (tank with the shrimp) must be built big from the start: scale >= 0.4 of the frame, chest height, camera ~1.7 m so it fills ~50% width at its word. Impact rings and glow marks need to be large and bright for phone size; see-through arm on a pole reads abstract: add a shoulder/body.
