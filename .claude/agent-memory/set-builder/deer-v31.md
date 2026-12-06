---
name: deer-v31
description: v31 cute-deer Andaman explainer (9:16, chital cast, batches 1-2): Chital repaint of the library Deer, Natural Earth map in a .ts helper, forest/plots/beach/harbour/lush-forest/sea sets, swimming deer, herd, predator poofs and the fixes they needed
metadata:
  type: project
---

Kit: videos/2026-12-06-how-cute-deer-are-killing-india-s-island-forests/project/custom/_kit.tsx (+ _mapdata.ts, _prop_old-steamer.tsx)

- Chital = library Deer.gltf repainted (not a Quad): vertex-colour coat + spine stripe, Main_Dark muzzle painted coat with only the nose tip black
  (painting it black gave a bandit mask), white spot discs placed on flank vertices via SkinnedMesh.applyBoneTransform and bone.attach()
  to the vertex's heaviest bone (they move with Walk), big glossy eye + glint + lashes glued to the Head bone. Stag.gltf has unnamed
  materials: its antlers are the primitive wider than 2 units (spec.wide colour).
- Anything glued to a bone with attach() has its local axes rotated: animate a child of a model-frame holder Group, never scale.set() on
  the attached mesh itself (an eyelid scaled in bone axes became a big orange ball). Lids close top-down: scale.y = blink, y offset R(1-b).
- Quaternius deer is ~760 verts: mergeVertices only smooths after deleting uv/color too; close-ups still look faceted, keep the camera
  >= 1.3 m from the head. Head/Neck bones: z turns the head toward model +x, y rolls it (puzzled tilt).
- Map: tools/still.sh and render.sh copy plain custom/*.ts files, so big Natural Earth data lives in _mapdata.ts (DP-simplified, ~2000
  pts, drop huge countries like China instead of clamping). MAP_S 0.55 m/deg; a zoom from Port Blair (H 1.5) to the Bay (H 14.5) must
  move the look point by f^2 of the height fraction or the islands slide off frame mid-zoom. Map dots sized r = 0.01 x camera height.
- Framing in 9:16 (fov 40, width ~0.41 x distance): two 1.3 m soil plots side by side need the camera ~9 m back; a side-on deer on a
  beach ~4.4 m; officer + deer on a jetty ~7.5 m. First passes were always too close (plots cut at both edges).
- Takes shared across cuts (MapZoomTake, EcologistTake, PlotsTake, BeachTake fed V) live in the kit; shots just pick by V.

Batch 2 (S3_3-S5_4, 6 Dec 2026): kit adds LushForest (n/w/x0 density, clear=[x,z,r] clearings), Fern, Bush, TIGER/Tiger (lion plan, no
mane, torus stripe bands), LEOPARD, Poof (mist puff k 0..1), popK (pop in/out scale), Splash, Wake, SwimChital, WaterBlock (see-through
sea cutaway), SeaIsland, IslandTint (per-island map colours via landGeo) + ISLETS, PawIcon/CrossX, herdSpots(zs); props hunting-rifle, straw-broom.
- Swimming deer = Gallop slowed (speed 0.55), model sunk 0.6 x h, bones Neck1 +0.25, Neck2 +0.15, Head -0.5. In Gallop +x on the neck
  RAISES it and Head +x tips the nose to the sky (three tries to find it): render one test still before trusting a bone sign.
- A shared take that needs a prop can't live in _kit.tsx (prop imports kit = circular): put it in _take_<name>.tsx (S4_1/S4_2 predators).
- Herd of 30 library chitals (each its own skeleton clone + spots) renders fine; pop them in waves with a group scale, never by changing h
  (h rebuilds the rig every frame). Camera x offset from the look x slides near subjects sideways in 9:16 (boat ecologist cut): keep pos x = look x.
- Splash droplets near a waterline camera read as eggs above r ~0.04; a white translucent foam dome turned grey: droplets + rings only.
