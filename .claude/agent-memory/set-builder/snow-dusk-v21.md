---
name: snow-dusk-v21
description: Snowy blue-grey dusk sets, pier/gate/lamp set pieces and face/prop fixes from v21 the-girl-at-the-last-ferry (16:9 horror, Boy/Ray/Girl)
metadata:
  type: project
---
Reuse from videos/2026-11-22-the-girl-at-the-last-ferry/project/custom/_kit.tsx: DuskLight (NightLight with a LIGHT ground colour
grd #c9d0dc = snow bounce), Snowfall (instanced, deterministic), Person extras (scarf + scarfFly, beanie watch cap, bob + fringe,
messy/curly tufts, longcoat, big buttons, breath puffs, snow 0..1 as scattered flakes), Lantern, Flashlight + Beam (fading cone shader),
Pier/PierWorld (PIER constants), ChainGate (closed/hold/locked/sway), LampPost + flicker(), Water (ice), Shore, FarShore, SnowHouse,
Mailbox, Icicles, Thermometer (frost needles), DialsTake (three stopwatches fed VIDEO time T so S2_2-S2_4 continue one take),
prop small-ferry.

**Why / lessons:**
- Under NightLight the shaded jaw ball goes brown and reads as stubble on a clean-shaven boy: give face shots a low warm front fill
  (pointLight ~3, distance 3, decay 1.2, about 1.2 m in front of the face at chin height).
- A snow pad on a hatless child's head reads as a white beret; shoulder pads read as epaulettes. Use 5-9 tiny scattered flakes.
- An additive cone with flat opacity renders as a big pale wedge across the set; use a shader fading along the beam and at the edges.
- Kit Toy forehead "lines" right above the brows read as an angry frown; a cap cuff wider than the head reads as a bowler hat.
- Metalness on grey chain/lock with no env map renders black: keep metalness 0. Thin ice chips as kit Box render brown: plain meshes.
- Over-the-shoulder "focus pull" to a far figure: move the look point + narrow fov, but keep the camera x on the near figure's side so
  his shoulder stays in frame at the end.

- Batch 5 (S5_4-S5_10): FerryRoom is only 1.8 m deep behind z=0, so a reverse angle from the photo wall needs the figure at z ~0.3 and
  a front wall Slab added (a camera behind the back wall renders a blank frame). reachPose side 1 (right hand) of a Toy facing +z
  reaches toward WORLD +x (I guessed -x and the arms crossed). A red glow on white snow must use normal-blend discs (additive turns white).
  Time-lapse recipe (S5_7): day = cos cycle -> bg mixHex + DuskLight k + moving warm directional + lamp off by day; season = second
  slower cycle -> snow slab height, Snowfall t*5, ice on/off. Ghost boat out of mist: prop old-ferry + shot fog [MIST, 7->13, 24->32];
  tilted transparent "mist" discs read as hard grey ovals: drop them.

**How to apply:** any snow, night-dusk, pier or winter-town set; any shot with a beam of light or a figure in close-up under NightLight.
