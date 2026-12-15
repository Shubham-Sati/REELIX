---
name: first-flight-v33
description: v33 first-flight-shorter-than-a-747 (9:16 explainer, Wright Flyer, 747, Moon, Mars) batch 3 set pieces (wreck, tumble, wind swirl, balance + instanced heap, lander, Ingenuity, shed) and the framing fixes they needed
metadata:
  type: project
---
Reuse from videos/2026-12-07-first-flight-shorter-than-a-747/project/custom/: props wright-flyer (now noProp 1/2), jumbo-jet,
balance-scale (BALANCE, panTop), lunar-lander, ingenuity, wooden-crate; _take_crash.tsx (ClipSide, SandPuff, WindSwirl, Debris,
WreckFlyer, Scrap/Sliver glowing relics); _take_moon.tsx (MoonGround, ToyEarth, Gloves, MOON_SKY); S3_6 tumble() (cartwheel
wingtip over wingtip); S4_2 Heap (1,200 tiny Flyers as two InstancedMeshes, ~3 s per frame).

**Lessons (batch 3, 8 Dec 2026):**
- The engine crossfades shots: a still in the first ~0.15 s shows the previous shot blended in. Judge a shot from +0.2 s.
- Top-down from 600 m: strips at y 0.03 z-fight with the sand (patchy dashes). Lift them ~0.9 m as the camera rises.
- A close-up -> high top-down pull-out must swing back in front of the subject while rising (pos x - 45 sin(pi f^0.4)); the
  straight path flew right over the wing and filled the frame with white struts mid-shot.
- Broken heap for cheap: render the same prop twice inside ClipSide halves (world plane x = 0) and fold each half up at the seam.
- A rigid cartwheeling plane is 12 m tall on edge: the camera must follow its real centre (not the mean path) and sit ~36 m away.
- The kit Toy has skin hands: white spacesuit gloves = a white Ball over each palm via AtHand (Gloves).
- Hand to the back of the head with the camera-side hand lifts the arm straight up: use the FAR hand with reachL "head".
- A lunar-lander ascent stage (two slanted windows + dark hatch) reads as an angry robot face: small upright windows, grey hatch.
- Relics held up in a glove: place them in world space above handWorld(), not in AtHand (they hid behind the fist / over the face).
