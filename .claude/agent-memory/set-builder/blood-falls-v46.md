---
name: blood-falls-v46
description: v46 blood-falls-antarctica (9:16 explainer, batches 2-3 S3_3 - S6_3): _world2/_world3.tsx pieces (studio tiers, jars, salt heaps, trays that freeze, thermometer, ice channel close-up, O2 molecule, iron specks, drip wall, blood cell, nano balls) and the fixes that made them read
metadata:
  type: project
---
Batch 1 made _world.tsx (GlacierSnout, Cutaway with CUT/pocketTop/rockY/surfY, Text3D, Ruler, TaylorValley, map). Batch 2 added _world2.tsx:
- Studio (backdrop + table + upper shelf at SHELF_Y 1.0) for top/bottom comparisons in 9:16; Jar (liquid + `to`/cloud colour change), SaltHeap (lathe cone + instanced grains, k = bouncy grow), Tray (kind water|brine, freeze shader from 3 seeds + pop-in crystals, slosh), Thermo (blue level, red zero mark, no numbers).
- ChannelSet (S3_7/S3_8; T, w0 width, heat, melt, salt, flow), O2 (red + white ball, use in S5_1 too), IronSpecks (instanced, lit near-to-far, fade), DripWall + wallZ, MicroField, BloodCell (biconcave lathe), NanoBalls/NANO (64 balls, red(i)/glow(i) per ball). CHAN_CAM lives in S3_7.tsx; CELL_P, CLUSTER_P, MICRO_BG in S4_4.tsx.
Lessons:
- A long wavy outline through THREE.ShapeGeometry came out with a diagonal cut; build such strips by hand (two rows of points + index). But check first that a backdrop with a sin() z-bump is not poking through a decal at z 0.003: that was the real cause here. Keep backdrops >= 0.03 behind decals.
- Camera at shelf height shows tray tops edge-on (the freeze was invisible): raise the camera ~1 m above the top tier and look down. A shelf Box casts a dark band on the backdrop: build it with RoundGeo and no castShadow, and push the backdrop back.
- Split top/bottom in ONE Stage: studio backdrop plane + table above a thin bar, the Cutaway in a group scaled non-uniformly [0.72, 0.5, 0.72] below (thinner ice fits the half; a 1 m sky strip between bar and ice for bouncing molecules).
- Drift terms like `+ 0.02 * t` on VIDEO time move things ~1 m by second 47 (specks floated into the ice): only bounded sin() drift.
- A drop that runs 2 m down a wall turns into a "pole" filling 9:16: keep the crack in frame, drop travel <= 1 m, trickle radius ~0.016-0.03.
- Microscope push into the lens: end low and in front, under the objective, looking at the drop (drop ~30% width), then a Halo whiteout for the cut to the microscope view. MStage k=5 keeps shadows crisp for a 0.4 m prop.
- Fast checks: /tmp node script (createRequire from templates/remotion/package.json, bundle once, renderStill loop) ~1.1 s a frame; contact sheets with ffmpeg xstack (no PIL here).
Batch 3 (S4_6 - S6_3) added _world3.tsx: Microbes (instanced capsules on the cutaway cut face, map() for a scaled cutaway), Rod (close-up wriggling bent capsule tube),
PocketInside (clear-pocket interior), SunRays (rays grow and stop at the ice + flash), Lunchbox (teal, clasps, snow cushion, frost), FlowTube/FlowMat (shader: clear -> orange -> rust along uv.x, front/discard).
- A split view with a full set below (GlacierSnout in a scaled group under a bar, bike above) works in ONE Stage as long as the camera looks level at the bar: the bottom set's ground ends at the horizon = the bar.
- Things ON a surface (snow on a lid) only show from a camera ABOVE that surface; first S5_4 pass looked up at the lid. A tall vertical story (sun -> ice -> pocket) pushes the subject into the caption band: squash the cutaway (SY 0.45) instead of pulling back.
- Loop ending: import the hook's camera function (HOOK_CAM) and drive the set clock so it equals the hook's at the last frame (flowT = 3 - (END - V) * speed); a moving surge must be a long flattened tube (scale z 0.3), a short tube segment reads as a red bean.
