---
name: apollo-v29
description: Set pieces and lessons from the Apollo 12 lightning video (9:16 explainer): rocket, storm, Mission Control consoles, command-module cabin, SCE box takes
metadata:
  type: project
---
Reuse from videos/2026-11-30-apollo-12-lightning-sce-to-aux/project/custom/_kit.tsx: SaturnV (code toy rocket, roll pattern, flame),
RocketFlame, Plume (vertex-colour exhaust column), CloudBank/CloudPuff (lightning flicker()), Bolt, Rain, Steam, LaunchTower (swing arms),
RodOutline (amber outline traced up a tall thing), CrawlSparks, ToggleSwitch, Wisp, SMCut (service module cutaway + 3 tanks), PowerDial,
SceBox/SceScene/DotStream/ToyGlobe, Blender (see-through, pasta), ScreenPic/Console/MissionControl, Cabin (panel with warning lights,
SCE switch, triangle window) + AstroCouch (reclined astronaut), Person extras (tie via Apron, headset, glasses, neck ring, gloves,
gap tooth, puffed cheeks), SeatedPerson + seatOff + toLocal, FlashOverlay / FlashbackHaze (AbsoluteFill next to the Stage), takes
StormTake (S1_3->S1_4) and sceVals/sceCam (S2_1->S2_2) fed VIDEO time.

**Lessons:**
- A silver lever with metalness 0.35 rendered dark grey (no env map): keep metalness 0, light colour, low roughness.
- Wisp/trail rings tilted toward the camera (tiltX ~1.2) pass close to the lens and turn into huge blobs: keep the ring near the plate plane.
- Clouds need base emissive ~0.4 (#dfe6ee) or they render as dark grey lumps in a storm sky.
- A pencil in AtHand points along -y (past the fingers): rot [pi - 0.5, 0, 0]; +y points it back up the arm.
- A figure at the end of a pan must sit within ~0.2 x distance of the final look x, or he ends half out of frame (Griffin S2_2).
- Batch 3 (S3_2-S4_3): the kit's reach is ~0.52 m from the shoulder (h 1), and the cabin panel is ~1 m from a reclined couch, so a
  "reach the switch" shot needs the switch on a sub-panel in front of the chest (S4_0: ToggleSwitch rotX -1 on a strut, couchLocal() maps
  world -> couch Toy frame). Pose side R = Toy local +x (screen-right when facing camera). reachK is shared by both arms: for a second
  reached hand pass solveReach() angles as armL/armLSide/elbowL. All lines' speaker is "Narrator": quotes use talk("Narrator").
- Three people shrugging side by side touch hands: stagger them in depth (middle 0.8 m back) and keep armSide <= 0.45.
