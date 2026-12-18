---
name: woodpecker-v43
description: v43 woodpecker-no-headache (9:16 explainer, batch 1 = S1_0 - S2_4, batch 2 = S2_5 - S4_2, batch 3 = S4_3 - S6_0, batch 4 = S6_1 - S6_3, finished): clinging woodpecker, head cutaway, woodpecker helmet, trunk with holes and chips, pillow, sponge block, lab camera; video-time takes without the cross-fade dip, and what the next batches must carry over
metadata:
  type: project
---

Kit: videos/2026-12-17-woodpecker-no-headache/project/custom/ (_kit.tsx people + stage, _bird.tsx, _world.tsx, _prop_woodpecker-helmet / alarm-clock / high-speed-camera, _takes1.tsx 0 - 13.26, _takes2.tsx 13.26 - 24.97)

- `<Take start>` gives its children VIDEO seconds through useShotTime and sets the engine wrapper's opacity to 1 in a layout effect, so a take can run across an engine cut
  with NO dark dip (checked frame by frame). This solves the "not fixable in a shot file" cross-fade note in [[microwave-v42]]. **How to apply:** wrap every shot in it.
- Next batch: timeline.json starts shots ~1 s before their words. S2_5 (23.39) must render <Scene2 /> until 24.97 and only then cut to slow motion; check every later start against captions.json.
- S6_3 must end on hookMaya(0), hookBird(0), HOOK_CAM(0) with s={HOOK_S}, y = HOOK_Y. S6_0 reuses <Showroom spot rotY={SHOW_ROT}>; at S1_6's end the camera is H = 1.12.
- MStage k c: people and forest in metres, the world scaled k times about c, so shadows stay sharp at any zoom. dist(H) = camera distance for a frame H tall at fov 30.
- Bird: beak +x, bark plane x = 0, origin between the feet, head units (1 = head without beak). strike(t, hits) + hitsOf() drive pecks, spray() the chips, headAt(pose) the head point.
  To look at the viewer yaw about -0.5 (one eye shows); -1 turns the eye away. Roll must be negative or the neck cuts the eye.
- HeadCut: lid, glowBeak / glowBrain / glowSponge, brainX, brainHot, sponge=false, pad = slot for the pretend pillow; CUT has the beak tip, eye and brain points for the stop columns. Bust + CutStudio = its set.
- A helmet visor over the brows makes every face look angry: wear it as <Worn /> (tipped back). A pupil inside the eyeball is invisible at sheet size: zoom one face per character.
- A see-through light cone drawn in front bleaches a black prop: BackSide only. A fast pull-back: keep the look point on the subject while the camera moves, then pan, or it crosses an empty wall.
- A flat pillow seen level reads as lips: look down ~18 deg, thick edges (Cushion e 5).

Batch 2 (S2_5 - S4_2): _takes3.tsx (24.97 - 50.34), _force.tsx, _prop_claw-hammer.tsx (marsh / squash turn the steel head into a marshmallow)
- Next batch: S4_3 (starts 49.02) must render <Scene3 /> until 50.34 (dizzy Maya, "concussion") and only then cut to its own take. S6_1 reuses ClawHammer.
- _force.tsx: Swing (head hammering around its mount: the neck works like a hammer handle), StopColumns (blue brain / orange beak, level line), Arc (force wave), Burst, Jelly (vertex wobble on any children), Feathers, Glyph (3D 4, 0, x).
- A head that swings back needs about 0.35 units more room on the crest side: put the camera further left (and wider) while it is drawn back, then slide in on the hit. Still the drawn-back frame, not only the hit.
- Repeated strikes: keep the beak / hammer pressed for ~20% of the beat after each hit, or the burst shows with the head already away from the wood.
- A prop in a moving hand: follow handWorld() plus a small offset; lerping the prop on its own path leaves the hand. The kit Lathe is a spline, so straight cylinders bulge: use cylinderGeometry + a torus edge.
- sfx.json is fixed before the build and puts hits just AFTER the word: give the shot a hit at that time too (Thunk: hits at 29.40 on the word and 29.72 on the sound).

Batch 3 (S4_3 - S6_0): _takes4.tsx (50.34 - 75.8), _brainbus.tsx
- Next batch: S6_1 (starts 74.92) must render <Scene4 /> until 75.8 ("Copy") and only then cut. TakeItTake ends with Maya (feet 0.17 above the showroom floor, x 0.32, z -0.36) holding the helmet just above its stand; use <HumanBrain> for S6_2 or DizzyTake's SeeBrain.
- _brainbus.tsx: HumanBrain (1 unit long, front +x), Bus L={LB | SB} (side open, SB = LB / 7, ghost = see-through copy), Crowd (sq = squash against the front wall), Pair (shrug), Pax, Road / TwoRoads / RoadStage, HeadWindow (brain window on a head), Repaint (pale, or mono = blue computer model), Digit 7 0 x.
- A window on the side of a Toy head turned 0.45 rad to the camera slides off the back of the head: move it forward (+z 0.044 at x -0.176).
- Flattened models (scale z 0.1) z-fight in HeadCut's thin layers: use 0.35. The showroom light cone veils anyone behind the pedestal: lower spot (not below -0.33, opacity must stay >= 0) and add Fill.
- People behind a wall of a cut-open bus: lean + slide hides the front face; keep the sway under 0.2 rad. kfA from a small start value dips lower first: start at 0.9, not 0.6, for a swap.

Batch 4 (S6_1 - S6_3): _takes5.tsx (75.8 - 83.324)
- Loop ending: spread hookMaya(0).pose and add offsets that fade to 0, end the camera on HOOK_CAM(0), then compare the last frame with frame 0 (ffmpeg psnr, progress bar cropped off): they must be the same picture.
- A neck that sinks under a weight without changing Toy: <NeckSink d> in onHead moves its parent head group in a layout effect (pose must be still).
- The kit's sad mouth sinks into the jaw at exprK under ~0.6 (two red dots): draw a frown torus on the head at z 0.1315, y -0.079.
- A finger to the temple: reachR throws the elbow out sideways and the hand stops short. Use armR 1.83, armRSide -0.05 .. -0.11, elbowR 1.12 (forearm upright beside the head) + a finger Pill in AtHand.
- A prop worn on the head (hammer) reads as worn with the helmet's chin strap kept under it.
- Render the whole batch at --scale=0.25 and tile every 6th frame: it shows pops and empty beats that single stills miss. zsh does not split "S6_1 76.42": use a bash script.
