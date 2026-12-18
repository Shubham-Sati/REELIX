---
name: microwave-v42
description: v42 microwave-heats-food-not-plate (9:16 explainer, batches 1-4 = all shots): microwave, party hall, pizza, plate, water molecules, lavender waves, Plate and Leo, honeycomb ice, frozen lasagne, penguin; take cuts and lessons for the next batches
metadata:
  type: project
---

Kit: videos/2026-12-16-microwave-heats-food-not-plate/project/custom/_kit.tsx (food units, 1 = 1 dm; scale 0.105 in the kitchen). Orange = heat only, lavender = waves only.

- Pieces: Microwave (open, lamp, lav, door/roof off, hollow), Cavity, Turntable, Pizza/PizzaSlice (bubble, burn, glow per slice), RealPlate, RimArc, Wave (amp(x) = hot spots), Water (plus, minus, hot, signRot),
  Magnifier + MoleculePack, Party + partyWaves, PlateGuy, Leo, SmokePuff, Steam, toToy(pose, point, spec) which also undoes lean.
- Takes run on V = VIDEO seconds: Scene1 (_takes1.tsx, 0 - 16.42), Scene2 (_takes2.tsx, 16.42 - 28.2). S2_5 starts at 27.44 but "who bump theirs" is still spoken: start it on <Scene2 V>, cut to the hot slice at 28.2.
  S2_5 reuses SliceRing (hot, glow, bubble); S6_2 and S6_3 reuse PLATE_CAM, PLATE_SPOT and sideDancers.
- VideoTime wrapper: a take that runs across an engine cut must also feed VIDEO time to useShotTime, or a Toy's sway jumps and the 0.15 s cross-fade shows a ghost.
- Two pluses above a minus read as a frowning face: tip the molecule and keep the signs level (signRot).
- A person reaching into an oven on a counter shows his back. End the counter, stand him past its end, turn the oven ~40 deg to him; the target must lie on the reaching arm's side or the arm goes through the chest.
- Blue mixed straight to orange goes pink: mix through cream (toHot). Two floors at the same height flicker as stair steps.
- Word times: check the loudness of voice.wav; whisper was 0.3-0.5 s off on "plus" and "why".

Batch 2 (S2_5 - S4_5), takes in _takes3.tsx (28.2 - 40.8) and _takes4.tsx (40.8 - 53.5):
- S5_0 starts at 52.947 but "hot spots" is spoken until 53.3: start it on <Scene4 V>, cut at 53.5.
- Pieces: SPOTS (the four hot spots, cavity frame), FloorGlow, TopOven (roof/front off, seen from above), OvenSet (counter in food units, so a close oven keeps sharp shadows), Dish (marshmallows, melt per item), CutTake (thick sliced pizza + plate, heat field as vertex colours on a gridGeo), SolidGrid (dry solid in the magnifier), Beam (sunbeam with vertex alpha).
- Standing wave (hot spots): keep Wave's phase fixed and swing A with cos(t); travelling wave: move the phase.
- A spotLight above ~10 on a pale set bleaches the hero: show the spot with a bright floor disc, a faint cone (opacity 0.14) and a slightly darker backdrop.
- Coplanar cavity floor and cabinet flickered in blocks: polygonOffset on the cabinet material.
- Partly melted items read as a mistake: make melt all or nothing per marshmallow. SmokePuff balls on a plate look like popcorn: use Puff for steam.
- Engine: the 0.15 s cross-fade (Main.tsx SceneView) fades BOTH layers, so the frame dims ~30% at every cut, also in the middle of a take that runs across it (measured at 27.5 s). Not fixable in a shot file.

Batch 3 (S5_0 - S6_1), takes in _takes5.tsx (53.5 - 73.58) and _takes6.tsx (73.58 - 78.08):
- S6_2 starts at 77.338 but "the heat" is spoken until 77.97: start it on <Scene6 V>, cut at 78.08 (molecules are orange from 77.24, the pizza from 77.64).
- Pieces: lattice + IceRod + IceBlock (honeycomb ice), prop lasagne-dish (frost / heat fields over the top, change `k` when a field changes), prop penguin-deckchair (sip, lift), Mitt, Fountain (Lathe jet + drops), Snow.
- A Toy seen from behind in profile shows its brow and eye floating off the head. Oven scene: start half turned to us, lean in for under 0.4 s, draw the dish out along the oven's axis, then turn to the camera head first (DingTake).
- toHot's cream middle looks like bare skin if it lasts: blue to orange in 0.4-0.6 s.
- Snow or drops between camera and subject become big white balls: keep them 3 m or more from the lens. A jet made of stacked balls reads as a blob: use one Lathe and fast, spread-out drops.
- A hand or flipper that "lifts" a thing must reach it first (0 - 0.5), then move with it (0.5 - 1); aim it at the thing's rim, never by fixed angles.
- If shot files already exist with no stills, an earlier run was cut off: check and fix them, do not start over.

Batch 4 (S6_2, S6_3), takes in _takes7.tsx (78.08 - 82.54):
- Loop ending on frame 0: put the hero object of the last shot in the SAME local frame as its twin in the opening shot, map the opening camera through that matrix (toStack(hotCam)), dive until the object fills the frame, swap scenes there, ease out to the opening camera, and run the opening scene's clock as V - END so bubbles and turntable match frame 0 (checked by SSIM against frame 0).
- A dissolve between two Stages: put the second in an AbsoluteFill with opacity on top of the opaque first one (no dimming). With a face in the frame it ghosts, so swap only when the frame is filled by the matched object.
- A planned sfx is fixed in timeline.json at the caption time, which can be 0.3 s before the real word: land the object on the SOUND and let its wobble run through the word.
- A stack held in front of a face: raise the camera (y 2.75) so the stack drops below the mouth and its top shows.
