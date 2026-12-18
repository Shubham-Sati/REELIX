---
name: earth-core-v35
description: v35 earths-core-is-going-backwards (9:16 explainer, batch 1): Earth cutaway globe (notch), layer-cake surface diorama, gold core ball with turn stripe, quake waves, top-down rings, honey jar, and the fixes that made them read
metadata:
  type: project
---

Kit: videos/2026-12-10-earths-core-is-going-backwards/project/custom/_kit.tsx (+ _prop_speedometer.tsx from library/props)

- Pieces: EarthCutaway (front notch: wedge azimuth +-45 deg cut out only BELOW latitude latC, so the top of the globe stays whole and a
  pin/house/drill rig can stand right above the core; layers on two ShapeGeometry faces + a roof ring; surface turns by texture offset,
  so the notch always faces the camera), HalfGlobe (top-down rings, top half removed), LayerCake + CakeWaves/CakeCrack (surface column,
  front slice drops away), CoreBall (canvas texture with a pole-to-pole stripe; xray; over = drawn over see-through honey), Moon (canvas
  craters), ArcTube (curved arrow / lead arc), WaveLines (depthTest-off glowing rays), DotLine, DrillRig, TinyHouse, HoneyJar, Puff, Fill.
- A ball at the centre of a wedge cutaway shows only as a lens (the cut faces hide its sides): cut a hole in the faces of radius >= 1.6 x
  the ball radius and add a BackSide glowing sphere as the pocket. In a cake column, move the ball into the open slot (z >= r / sin(gap/2)).
- Small things on the globe (pin, rig) cast smudge shadows onto the cut faces: no castShadow on them and no receiveShadow on the faces.
- A whole 4 m globe in 9:16 at fov 40 needs the camera ~11 m back; a core that must fill 35% width ~4.3 m. A top-down pin reads only as
  a big white head ball (camera ~25 deg off vertical). Canvas textures (document.createElement) work in still/render and skip SOFT, so
  pick soft colours by hand. Ring arrows seen edge-on read as bars: tilt them ~0.45 rad toward the camera.

Batch 2 (S3_3-S5_1, 10 Dec 2026): kit adds SAtlanticMap (_mapdata.ts, Natural Earth clipped to a bbox) + QuakeDot, LabSet + Slab,
SeisStrip/wiggle(x, m) + Lightbox, FilmReel, SnowField + LiftFrame + Casing, Glasses; prop seismometer (drum trace = pen history).
- The kit reach cannot put a palm on the top or side of a tall toy's head (h 1.08): "head"/"ear"/custom points all gave a straight-up
  arm with the fist above the hair. Use "chin" (beard rub) for puzzled; "eyes" works for pushing glasses up.
- Clip map data to a bbox well beyond the view (straight cut edges of continents show otherwise). Words often fall in the shot before
  (S3_7 cue "Boom" was spoken in S3_6, "matched" in S4_1): put the event where the word is.
- 1.5 m lying strips fit 9:16 only rotated ~-0.68 rad at ~3.2 m; a side prop (film reel) goes BEHIND the strips (upper frame), not beside.

Batch 3 (S5_2-S6_4): shot times = pipeline buildTimeline (cue word - 0.1 s, then MIN_BUSY 3 s borrowing from neighbours), so a shot can
start well after its cue (S5_5 "marble" began 1.4 s late); recompute them instead of trusting the cue word.
- A full-body Toy at 45% frame height needs the camera ~3.8-4 m away (fov 40); 4.6-4.9 m gave ~30%. Kit WaveCrest on a globe reads as blue
  teardrops: wrap it in a group scaled [1.5, 0.55, 1.1]. Put a pin/stripe where it ends in view: offset spins by angle(duration).

## v2 (2026-12-10 earths-core-is-going-backwards)
- A lead/lag idea (core ahead of or behind the surface) needs two thick radial hands from the centre with the arc BETWEEN them; a tiny rim pin plus arrow is unreadable on a phone. Fill ~90% of the frame width.
- Map dives (S3_3): stop while a known landmark (S. America tip) is still in frame; end-of-dive plain sea reads as nothing.
- Storyboard numberCards describing an action (marble rolling, dots popping) must be built as custom scenes, not left as an engine kinetic card.
- Falling-object shots: keep the object visible until the flash (slow the lowering to land just before "Boom"); pull the camera back so rig legs stay in frame.
