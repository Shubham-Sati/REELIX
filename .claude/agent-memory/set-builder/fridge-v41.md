---
name: fridge-v41
description: v41 fridge-hot-behind (9:16 explainer, all 3 batches): mint fridge (front, back, club), side cutaway, mini fridges, heat steps + piston, milk, noodle bowl, fuzzy food box, heat balls, see-through pipes, cast Maya/Gus, dust fluff, plug, brush, thermometer, loop ending, take files and carry-over
metadata:
  type: project
---

Kit: videos/2026-12-16-fridge-hot-behind/project/custom/_kit.tsx (1 unit = 1 m; orange = heat only, blue = cold only)

- Props: _prop_mint-fridge.tsx (open, heat = coils lit bottom to top, glow, club + exit, doorO = see-through door for S6_5, squash = compressor), _prop_fridge-cut.tsx (COLD / HOT curves, hot=[from,to], cold, CUT = food places).
- Kit: Milk (warm, cool, drops), HeatBall, HeatWaves, Snowflake, PopFX, ColdMist, Pipe + PipeGleam, GlassBowl (level, swirl, frost), Bubble (top = drawn over opaque liquid), CoveredBowl, Person who="Maya|Gus"; _guest.tsx = heat guest + suitcase.
- Takes are fed V = video seconds and picked by V: _takes1.tsx Scene1 (coolPose, CoolTake = the S5_0/S5_1 pose and framing; HOOK_CAM0 = first frame for the loop; ClubSet, gusPose; ShelfSet for S2_6/S2_7), _takes2.tsx Scene2a (BigPipe, PipeBubbles, Plinth).
- S2_5 must start on <BloopTake V> until about 30.0 ("It boils inside those pipes" is still spoken there), then cut to its soaking take.
- A dark domed can with a ridge and a side pipe reads as a saucepan, a ball on feet as a barbecue: compressor = straight-sided can with domed ends, seam at mid-height.
- A giant pipe filling the frame reads as flat water bands: turn the camera ~13 deg, look slightly down, add white collar rings every 1.6 m.
- Serpentine pipes: count the runs so the last one ends on the side the pipe leaves from, or the join makes a sharp spike.
- Maya's tired face: expr "angry" 0.6 (its brows read worried); "sad" looks cross. Bare arms need the forearm tapered to the wrist (kit opt-in tee does it).
- Fast checks: one bundle + renderStill in a loop is ~0.45 s per frame. Run helper scripts with bash, not zsh (word splitting, "$k:v").

Batch 2 (S2_5 - S5_0): every shot file calls <Batch2 V> (_takes4.tsx), which runs _takes3.tsx (30.2 - 43.95) and _takes4.tsx (43.95 - 56.1).
- Next batch: S5_1 can start right on its own take at 56.04 (Maya = coolPose(16), fridge = OPEN_FRIDGE, OpenTake's end camera is CoolTake's end moved in 0.3 m).
- New pieces: _prop_noodle-bowl, _prop_food-box (softBox = big soft corners, RoundGeo stops at 2 cm), _prop_mini-fridge (coil under / in the side wall), heat steps (Steps, ballAt: height = temperature), MilkyGuest, toToy(pose, world point) for reach targets.
- Balls inside a see-through gas pipe: draw the gas tube BackSide with depthWrite off, or the gas bleaches the balls.
- Green fuzz from under a lid: 500+ very thin short hairs in one InstancedMesh; fewer fat ones look like a succulent plant. A PopFX ring bigger than its object hides it.
- A see-through wall panel must be smaller than the wall so a mint rim stays, and not cream on a cream backdrop.

Batch 3 (S5_1 - S6_5): Batch3 in _takes6.tsx picks _takes5.tsx (56.04 - 68.5) and _takes6.tsx (68.5 - 81.53). Video complete.
- New props: _prop_toy-thermometer (level 0..1), _prop_wall-plug (Socket, plug, plugTail + Cable), _prop_dust-fluff (lumps moved per frame), _prop_coil-brush (head + grip points).
- Dust: lumpy opaque balls look like stones. Cotton look = smooth core + soft see-through noise shell (1.5x the core) + 60 thin curled fibres per lump, all instanced.
- Mirror a fridge with a group scale [-1, 1, 1] to move its door hinge to the far side, so the open side faces the camera.
- Long tool in two hands: fix the hand points near the waist and aim the handle from the tool head to them; a handle of fixed slope leaves the hands in the air at one end of the stroke. No lean or crouch with toToy targets (it ignores both).
- Glowing wall: a flat rounded panel of even orange plus a halo; a halo alone gives a thin stripe.
- Loop ending: run the hook's own formulas at v = V - END (negative time), grow the flakes only once the door is ajar; compare the last frame with frame 0 side by side.
- Review P1s: the open-fridge answer played on StudioCream (heat seemed to leave; use the kitchen and arc the balls back to the door), and balls queueing into the compressor read as a blocked pump (show "won't flow" against the warm side, on the heat steps).
