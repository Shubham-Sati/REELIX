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

Batch 3 (S5_5-S7_1, 6 Dec 2026): kit adds IslandOutline, Stick, Stump, TwoLeaf (bite 0..1), BrowseShrub (line = eaten below) + HeightPole +
BrowseLine, DashRect, ForestBlock/FOREST_BLOCK (cutaway, fall/sink/wob per tree), TEACHERS + SchoolDesk + Classroom + SchoolTake (V-fed),
MapGlobe/globeP (LAND bent onto a sphere), SatTile (island panel, brown blobs behind a scan line); prop toy-satellite copied.
- Deer bones in Idle: +x on Neck1/Neck2/Head RAISES the head (nose to the sky), -x lowers it. Eating clip (h 1.3): the nose hangs ~0.72 m
  ahead at ~0.35 m high for clip time 0.5-2.2 s, touches the ground ~2.9 s: put the bitten seedling there and drive t2 to stay in that window.
- Neck stretched straight up puts the mouth above the chest, not ahead: a browsed shrub must stand ~0.35 m in front of the deer origin.
- MapGlobe: big Natural Earth polygons sink into the sphere unless tessellated (TessellateModifier edge 0.25) before bending. Look NORTH
  from orbit (missing China hides past the limb in fog); a southward view shows the missing Sumatra/Malaysia.
- 9:16 side-by-side comparison (two 2.1 m plots): camera ~12 m; scale the classroom 0.7 so teachers read; trees that fall sideways leave
  the frame, so topple them toward the camera (rotation x) or back-right in a cutaway.

Batch 4 (S7_2-S9_1, 6 Dec 2026): shots use the kit's batch-4 pieces (satTileIsland, Elephant/ELEPHANT, FernFloor, BigFern eaten[], BroadLeaf,
Hoofprint); S7_5 has trunkTip() (world tip of the Elephant trunk, so a branch/twig follows it), S9_1 an open law book + golden dome.
- A skink seen head-on is a dot: turn it ~0.7 rad side-on to the camera and use len 0.18 at ~0.7 m. A log along z seen from +z is a potato:
  run it along x. Two flat tiles/islands/plots side by side in 9:16 always come out cut first: span <= 0.4 x camera distance.
- A stripped bush at the deer's mouth hides her face: keep it short (H ~0.8, leaves above the line only up to ~0.15 m above the nose).
- still.sh "Timeout rendering the component initially" with FernFloor n 110 + Chital: drop n to 70 (it rendered then).

Batch 5 (S9_2-S10_4, 6 Dec 2026): kit adds LawBook (flip = leaves turning right->front->left, bookPage(u,v) point on the right page),
TinyHerd (instanced deer: 430 render in seconds) + ovalSpots + RossIsle (aerial), FodderPile, Stubble, GrassField (instanced blades),
SalTree, SunFlecks, MainlandGlade, SplitPlots(warm, cool); _take_law.tsx GovTake (S9_2 tail -> S9_3); props push-lawnmower, rubber-stamp,
domed-government-building, wicker-basket.
- Big flat faces on the kit Box (book pages) shade brown at the bottom: lay a planeGeometry over the face.
- Tiger pose.s scales the Quad but not its stripe rings (they float above): scale a wrapping group instead.
- A shrug with a basket in one hand turns the basket sideways with the forearm: put the prop down first and shrug with both arms.
- Turning only the neck bones toward the camera barely shows on a side-on deer: also turn the body rotY ~0.45.
