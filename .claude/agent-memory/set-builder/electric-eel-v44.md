---
name: electric-eel-v44
description: v44 fish-that-makes-electricity (9:16 explainer, all shots built): electric eel + cutaway, true eel, catfish, river fish from one body builder; sparks, shock rings, volt column, cells, phone, shallows tank; real word times and what the next batches must carry over
metadata:
  type: project
---

Kit: videos/2026-12-17-fish-that-makes-electricity/project/custom/ (_kit.tsx people + CAST, _fish.tsx, _world.tsx, _prop_wall-socket, _prop_white-plug, _takes1.tsx 0 - 14.86, _takes2.tsx - 25.64, _takes3.tsx - 30.0)

- Batch 2 (S3_2 - S4_6, 30.0 - 56.0): _takes3b.tsx, _takes4.tsx, _bits4.tsx (EelRow, Sodium, Gates, Nerve, FishNerves, StrawHat), props salt-shaker, tv-remote, giant-flashlight, fat-battery, beach-umbrella.
- Batch 3 (S5_0 - S6_2, 56.0 - 86.7): _takes5.tsx, _takes6.tsx, _bits5.tsx (Study room, Cloth that whips off, Tank, Lab, Meter, Scientist, PortraitWall = living portrait in a round hole, Arrow + ArrowBits, Dashes outline, Sleeve, EelCravat, Cable), props volta-pile, torpedo-ray; kit ToySpec gloves. Batch 4 = S6_3 (86.7 - 90.25) in _takes6b.tsx, prop shrimp: video done.
- Two hands on the neck cloth break the toy arms (no twist): use reach "chest" on both = proud lapel tug. A jump()'s crouch on a leaning toy dips the head into what is in front: scale crouch to 0.12 before take-off. A bowing toy behind a round hole must stand ~1.5 back or the coat cuts through the frame. White emissive shine turns copper pink: use the metal's own colour as emissive.
- Real words run 0.3 - 0.9 s BEFORE captions.json and the engine cuts in this video: measure every line (whisper-cli per voice/lineNN.wav, -dtw large.v3.turbo -nfa, times are word middles) before timing a take.
- Carry-overs: S6_3 ends on hookArjun(0), hookEel(0), hookHair(0), HOOK_VIEW(0). S6_0 starts on wonderEel(14.86), WONDER_VIEW(14.86), Bubble at BUB r 0.21. S3_6 reuses SocketStack, VoltColumn, TUBE_X, SOCK_X, COL_H, VOLT_VIEW. S6_2 reuses PHONE_VIEW(1), PHONE_S, PHONE_Y, PHONE_EEL with <Eel> (closed) and WhitePlug.
- _fish.tsx: body = Shape (profiles) + Lie (headYaw + = to the camera, headPitch + = up, curve(u) bends the line, anchor, neck). Heads point to -x; face right with r=[0, PI, 0]. EelCut: lidOff, gold, pulse, squeeze, block={false} + inside = empty rear for a row of cells (S3_4, S4_0). surf() / core() give points on the skin / in the body.
- _world.tsx: camera by frame WIDTH (View {w, look, az, el}, mixV); River, Studio cream|aqua, Inside, Shallows; Bolt, Crackle, ShockRings (z 0 = hoops round the body), Digits (lit per character), Cell / CellRow, Fibre, Gold material, Bubble, WireCoil. Volta (Person), RiverFish are built and seen only on a test sheet.
- Gold goes mustard under the canvas tone mapping: toneMapped={false}, #ffb70f, emissive under 0.45.
- Rows of touching round discs and blunt striped tubes look like grubs: leave gaps like coins, and make a muscle fibre a spindle with fine colour-only stripes.
- A bent-over toy's shirt hem tips back and the trousers read as a swimsuit: Person adds an upright hem while lean > 0.12.
- Eyes flat on a wide head slant into an angry look from the front: make them bulge out of the skin.
- Water surface seen from below is a grey slab: draw a front cut instead (air band + white wavy lip line).
- Fast checks: own script (bundle once, renderStill loop) from templates/remotion, 0.45 s a frame; start it from a bash file with arrays (zsh does not split $T).
- After an interrupted run, look for shot files with no logs/still-*.png: the code may be complete but never rendered. Render first, do not rewrite.
- Kenney shaker-salt.glb is a brown bottle that reads as medicine: use library/props salt-shaker. Closed doors in the cell's own pale colour read as empty rings (make them amber with a dark seam), and doors that swing outward read as spikes (swing them inward). Zigzag folds on a small brain read as teeth: use small curved arcs.
- The dark vignette in every still comes from the engine (Main.tsx), not from the sets.
- Loop ending: feed the hook's own functions d = V - END (negative time), so water, swim and pose land exactly on frame 0. A close-up in front of a standing toy cuts his head: start tight enough that he is fully out of frame (the near hand too), then pull back to reveal him.
- The Eel's mouth blob above 0.4 hangs under the lip like a purple lump: keep mouth at 0.36 when something is held in it.
