---
name: gecko-v45
description: v45 gecko-walks-upside-down (9:16 explainer, all 3 batches S1_0 - S6_5; robot, gecko pad, magnifier, peel strips, loop ending): one-skin lizard with sprawled legs and curling toes, ceiling rooms lit from below, hair brush that splits, forest of hairs, bumpy ceiling; what the next batches must reuse
metadata:
  type: project
---

Kit: videos/2026-12-17-gecko-walks-upside-down/project/custom/ (_kit.tsx people + stage, _gecko.tsx, _hair.tsx, _world.tsx, _takes1.tsx 0 - 10.18, _takes2.tsx 10.18 - 30.78)

- Next batch: S3_1 can cut at 30.78 (its start), nothing is carried over. Takes run on VIDEO seconds inside <Take>, as in [[woodpecker-v43]]. Check words by loudness of voice.wav: whisper was 0.3-0.7 s off ("It's covered" 12.05, "secret" 22.4).
- S6_5 (loop) must end on <HookRoom V={0} /> (hookGecko(0), hookNia(0), HOOK_CAM(0), fov 36). S5_1 = stuckFeet + STEP_CAM(0). S1_3 / S5_2 = FootArm in CeilingClose: Foot takes curl (0 flat .. 1, rolls up from the tips) per toe, lift, glow.
- Gecko: nose +x, surface y = 0, back +y. Mounts OnCeiling, OnWall, BehindGlass; Dangle hangs by one foot. Under a ceiling the gecko's +z side (FL, BL) is the FAR side. gait(distance) keeps feet planted; head: pitch + = away from the surface, yaw - = toward the camera on the ceiling.
- HairBrush (open = three splits, pad, glow per tip, target = surface point each tip settles on), HairForest + RidgeGround, BumpyCeiling (flat = smooth one for S5_4 / S5_5), bumpY / bumpN, tipTarget. TipGlow = gold dots for many points. A HairForest is about 12,000 instances and still renders in 2-3 s.
- Student, Ant and Robot: colours are in CAST / ANT / ROBOT. Student is built (hair, harness), first used on the S3_6 swing. Robot is NOT built (Ant is, see batch 2).
- Rooms seen from below the ceiling: the Stage key shines down THROUGH the ceiling and blotches faces. Use <MStage keyShadow={false}> + <UpKey> (shadows thrown up onto the ceiling), emissive on the ceiling, Blob under body and feet.
- Gold on a blue-grey toe: emissive alone goes grey-tan; also cut the material colour's green and blue (toeMat).
- Kit Lathe needs its profile from the bottom up, or it is inside out (white bottle looked see-through): use Down in _world.tsx.
- Tube forks need a taper and a ball at each joint, or the open ends show as steps. Sad adult face: expr "angry" 0.7 (its brows read sad). Toy side 1 = armR = screen right when facing us.

Batch 2 (S3_1 - S4_5, video time 30.78 - 60.55): _takes3.tsx (Scene3), _takes4.tsx (Scene4, <Story/> = both), _ant.tsx, _micro.tsx, _prop_glass-battery.tsx
- S4_6 must open with `<Take start={start}><Story /></Take>` until V = 60.55 ("coating" ends 60.4, "gives" starts 60.64; nothing 61.9, pull on 62.3 - 62.9), then cut to <Molecules top="teflon" gap={0.62} thread shift /> framed like Gap at the end of S3_2 (camera z 44, fov 30). top="teflon" was never rendered: check it in a still.
- _ant: <Ant arm={[x,y,z]}> (front leg reaches a point in the ant's frame), <AntCrowd> = 600 instanced ants in 2 draw calls, about 2 s a frame. _micro: Molecules (balls + pull threads), EdgeBlur (CSS backdrop-filter blur = cheap depth of field, works in renders), EdgeHaze, HairRow + RowCeiling.
- _takes3: RoomH (living room with any ceiling height H). _takes4: KitchenWindow, HangingPan (gleam), Nightcap, WallLamp, Bed (dusk to morning = a multiply overlay div that fades out; no light changes).
- Gecko on a wall seen from the front: look[1] about 0.4 - 0.6 (eyes up = toward the camera) or the pupils are hidden. Foot over a raised rim: raise the body (lift 0.2) or the leg goes through it. Tail next to a rim: tailUp 0.6.
- Toy holding an overhead bar or swing rope: plain armR/L 2.55 - 2.95 with Side 0.2 - 0.24, elbow 0.12; reachR to a point beside the head folds the arm. Adults looking up: tilt no more than -0.22 for the Student, or his brows sit on his hair.
- Fast checking: `npx remotion bundle` once, then `npx remotion still <bundle dir>` per time (about 1.5 s each); a 0.4-scale render of 29 s takes 21 s. Do it before the official still.sh pass.

Batch 3 (S4_6 - S6_5, video time 60.55 - 96.45): _takes5.tsx (Story5 = every take from 30.78 to the end; shots S4_6 on use it), _takes6.tsx, _robot.tsx (Robot, RobotFoot, crawl gait, same surface frame as the gecko), GeckoPad (24 ridged tiles) in _takes6, rowBrush export added to _micro.
- Toy arms reach only ~2 cm above the head: a toy can never touch a ceiling it stands under without its hair touching. S5_0 shows the poke INSIDE the magnifying glass (a lens = cream disc + enlarged Foot + a fingertip capsule that starts at the rim) and keeps the real hands near the lens.
- Hands pressing hair flat: reachL/R "ear" works; a custom [+-0.2, headY, 0] target threw both arms straight up.
- Low-angle micro diagrams in 9:16 leave the lower half empty: put the hair's root skin (a pale round Box at the stalk root, turned with it) in frame. Overlays (wedge, marker line) on depthTest false, in the plane of the ceiling's cut face (z = zf) or they float above the ceiling line. A released brush must spring ~2 units away (and close), or its natural tips poke through the ceiling.
- Loop ending: render <HookRoom V={V - end}> for the last ~1 s and run gecko/Nia/camera on V' = V - end before it, so they walk straight into frame 0.
- Fast checks: /tmp-style script (bundle once, remotion still at --scale 0.4, ffmpeg xstack contact sheet of 8) took ~1.5 s a frame; zsh needs a bash wrapper for "time:name" lists.
