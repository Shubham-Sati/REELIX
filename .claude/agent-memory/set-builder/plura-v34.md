---
name: plura-v34
description: Plura cave divers (16:9, batch 2) — narrow underwater slot set, prone-swimmer frame helpers, gauge, blankets, gully, cutaway blockage; lessons for cave/underwater shots
metadata:
  type: project
---
v34 plura-cave-divers-went-back, batch 2 (S2_1-S3_1), 8 Dec 2026. Kit pieces added to that video's _kit.tsx: SlotSet/SLOT (two soft
ellipsoid limestone slabs = a low slot along z, +x side open as a cutaway), Cord + knobWrap (snagged line), SpareReg, CO2Gauge (green/red
dial, no text), SilverBlanket (Lathe over back/sides only, open front so shoulder panels show), GullySet/gullyY (stepped dry gully + pool),
swimWorld/swimToy/scooterToy (map a prone Swimmer's toy-frame points to world and back, for reachPose on swimmers). Prop: rescue-helicopter.

Lessons:
- A cave tube (CaveTunnel, BackSide) around a set clips anything near its wall: figures/gauges at the open side vanished behind the wall
  until the tube centre moved +x and R grew to ~3.9. Check the wall when a camera or figure sits off-centre.
- Ellipsoid slabs: keep their x-extent short (~2.15) or a standing figure beside the slot ends up with his head inside the ceiling slab.
- A shared take across shots works by exporting a scene component + pose function from the first shot file (S2_3 PairScene/handover,
  S2_5 PullScene/pullPose) and importing it in the next with T = t + offset.
- Tipping an upright Person into a prone glide: nest group(rotY) > group(rotX = tip*pi/2) > group(y = -legH) around the Person and blend
  arms to swim arms; reads better than swapping to a Swimmer mid-shot.
- Cords that start below a slab's top surface disappear: keep every cord point at least floor+0.04.
- Two resting headlamps drawn as lens pairs read as eyes peering: use one lens per lamp for a "lost diver" glow.
- A third walker hidden behind the nearest one from a high rear camera: put figures on opposite sides of the line of sight.

Batch 3 (S3_2-S4_6) added to _kit.tsx: NoEntrySign, GearSledge, BeamScale/SEESAW/seesawPoint (seesaw: children in plank frame),
CabinRoom/CABIN/SketchLines (night cabin, curtains, headlight sweep), PoliceStation, ShelterDome (clear air-pocket dome).
- A big RoundGeo/Box table top or door turns dark/brown-gradient: use a thin box + a flat plane on top (cabin table, station door).
- Hood + a mask pushed up onto the forehead reads as a cop's cap or a fez: in an air pocket take hood and mask off and show the hair.
- Two prone swimmers arriving side by side: put the camera INSIDE the slot gap looking out (x 1.6, y 0.05, z 0.3), so the rock lips
  frame top/bottom and the x spacing is screen-horizontal; a camera off to the side stacks their long bodies on top of each other.
- Shifting PondSet sideways also shifts its valley HILLS over the set (a snow hill swallowed the seesaw): move the props, not the set.
- A light patch sliding over a wall behind heads looks like a halo: keep it above head height; soften it with 6 rings at opacity ~0.05.

Batch 4 (S4_7-S5_7) added: CoveredShape (respectful wrapped body), UprightFins, ClockIcon, StrokeText digits 4-9, Folder (hinge on far
edge), RoseMedal, PoliceOffice/OfficeOutside (window hole, season 0 snow/1 summer/2 autumn), SummerPondSet, FireStation, PoliceStation
doorOpen, DiverC; S5_1 exports OfficeScene/officerArms/kneeHands for S5_3.
- "Far glow ahead" in a side view: a straight tunnel puts it off-frame; bend the tube away from the camera, glow at the bend end, fov 46.
- Five divers in a ring from above: leave a gap in the ring on the camera side, camera ~4.5 m out at y 3.4 (outside the BackSide tube);
  closer cameras gave legs and helmet tops only.
- reachPose: for a toy at rotY ~+1.1 the camera-side hand is side -1 (side 1 crossed the body into a stump); targets at hip level for a
  seated toy made both arms vanish behind it: use explicit arm angles there.
- A medal on a turned toy: camera-side chest (local -x for rotY > 0), z = depth*sqrt(chest^2-x^2)+0.04, scale ~2.2, else it is edge-on.
- A payoff two-shot with a standing visitor: put the doorway in a side wall near the camera, not the back wall, or the seated person
  turns her face away to look at him.
