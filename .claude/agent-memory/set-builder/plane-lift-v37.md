---
name: plane-lift-v37
description: v37 how-400-ton-plane-flies (9:16 explainer, 747, wing slice, air dots) batch 1 set pieces and framing numbers
metadata:
  type: project
---
Kit: videos/2026-12-14-how-400-ton-plane-flies/project/custom/_kit.tsx adds RunwaySet, StudioSet, SkyFields (instanced patchwork),
Grass (one bendable InstancedMesh), Dots/flowDots (air dots as ONE InstancedMesh), Num3D (helvetiker_bold TextGeometry digits via
`import HELV_BOLD from "three/examples/fonts/helvetiker_bold.typeface.json"` - works in Remotion), JetWing, FOIL/WingSlice/foilPt
(NACA-style section, LE at -x), Arrow3D, Pancake. Props: weighing-scale, takeaway-cup, kitchen-spatula; jumbo-jet copy has gear={false}.
Takes: _take_airrun / cabin / dots (DotsTake, CupTake) / cushion / wing / downwash, cut inside shots because the even 1.5 s shot split
put every scene-1 key word one shot late.

- 9:16 at fov 40 shows only 0.41 x distance in width: a 2.7 m slice needs ~9-10 m; the real-size 747 needs 130-190 m (three-quarter)
  or ~190 m straight down for a 59 m wingspan; a side-on plane + downwash curtain needs ~265 m with the look point ~9 m behind the jet.
- Top-down from 150-200 m: runway plane at y 0.02 z-fought with the grass (green bars); lift it to 0.25 and the lines to 0.4.
  Flat props scaled x60 (spatula) made of rounded Box shade near-black: use thin ExtrudeGeometry shapes instead.
- Window views: aim the outside object along the camera->window ray (put the wing ~16 m out along it, 1 m below); guessed offsets
  showed only sky or a giant engine. A seated toy looking at a side window shows its face only if the window is ahead of her (z +0.9)
  and the camera is front-aisle side (fov 46). Studio: white dots vanish on a pale backdrop; use a blue-grey bg (#c4d1de) and
  bluish pancake rims.

Batch 2 (S2_5-S4_5, 14 Dec 2026): _take_foil.tsx (streamLine(h) airflow round the slice in SLICE-LOCAL units + SliceGroup, FlowLine tube
grown with drawRange, lineDots/Streaks = dots or streaks along lines in ONE InstancedMesh, PressureDial no numbers, Puff racer with eyes,
StartLight, FlowBack bluer backdrop), _take_newton (S2_5/6 equal arrows), _take_pressure (S4_1-S4_3, one T across three shots),
S3_3 Pedestal quiz pair, S4_4 Britain map (copied _mapdata.ts), S4_5 wind tunnel + FilmCam (two reels on top, side-on).
- Streamlines built piecewise (approach / surface + gap / downwash) kink at the round nose and the TE: smooth the y values
  (3 passes of a 5-sample average) and then clamp them off the surface; use sin^2 for the gap so the slope is 0 at both ends.
- flowDots-style dots with the same i/n phase on every line march in vertical columns: offset each line's phase by its seed.
- Streaks oriented by atan2 in the xy-plane are wrong for lines along z (jet wing): build those lines as [-z, y, x] in a group
  turned +90 deg about y. SkyFields seen from 650+ m z-fights with its base plane: wrap it in a group with scale y 60.
- Toy film camera from behind = a rifle scope: show it side-on (lens across the frame) with two reels on top. Tunnel/bench
  shots need ~7 m camera distance in 9:16; 4-5 m showed only glass rails.

Batch 3 (S4_6-S6_3): takes _take_race (tunnel set copied from S4_5 + racing Puffs, raceCam47), _take_dial (speedometer + "290"),
_take_tworun (two stacked diorama runway slabs: plain planes, camera +x ~260 m, level with the top slab), _take_liftoff (LiftArrowsTake,
WheelsTake), _take_climb (wash dots shed at the TE). From S5_5 on every key word fell ~1 shot late: cut inside each shot (CUT 0.8-1.4 s).
- Wheels lifting "with sky under them": the camera must stay BELOW the wheel bottom (y 0.9 + rise*0.22), or the gap shows grass; a low
  belly view is dark brown until an extra hemisphereLight (white/near-white, 0.9) is added.
- Arrow touching a slice: put it at the slice's mid-depth (z 0) and sink the tip ~0.14 m in; at the front face it floats or overlaps.
  Downwash dots at ~130 m: r 0.3 + age*0.22, stretch 3+, o 0.85 (r 0.7 read as falling eggs). 3/4 jet at 9:16 needs ~190 m.
