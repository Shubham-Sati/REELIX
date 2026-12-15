---
name: bombardier-beetle-v39
description: v39 bombardier-beetle-boiling-spray (9:16 explainer, batch 1): reusable insect bodies and legs, gland cutaway with valve, puffs and steam, toad, belly window, kettle, thermometer, plus fixes
metadata:
  type: project
---

Kit: videos/2026-12-15-bombardier-beetle-boiling-spray/project/custom/_kit.tsx (+ _prop_enamel-kettle.tsx, _take_bang.tsx)

- Pieces: Beetle (head to -x at rotY 0; walk = distance walked, feet stay planted; tip/hot/clear/inside), Ant, InsectLegs + gait (tripod),
  Gland (two rooms, valve, bulge, squeeze, hot/cold, gauge), fuel()/enzymes() ball lists, FuelDrop, Blobs + sprayItems/steamItems, Toad (faces +z),
  Thermometer, GlassTank, SoupBowl, Forest, KitchenTable, GlandSet, BellyWindow, Person. Toy opt-in added: tee (short sleeves).
- S3_1 cuts to <BangTake V> at 33.42 ("Bang!" measured in voice.wav); S3_2 must render the same take from its first frame. S6_3 must end on S1_0's HOOK pose.
- The engine crossfades shots (~0.25 s): a still right after a cut shows both shots; check the first frame a little later.
- Half shells: sphereGeometry phi 0..PI is the +z half; a cutaway's far wall needs phiStart PI. thetaLength must be PI - thetaStart or the bottom wraps into zigzags.
- Steam as a chain of overlapping balls reads as a worm: use separate 4-ball puffs with gaps. Spray needs about 7 puffs/s for visible gaps.
- Insect legs: run low out under the shell first, then up to the knee, or the thigh cuts through the wing covers.
- Balls inside a tinted liquid go grey: tint the back wall and keep the front liquid sheet at opacity ~0.13.

Batch 2 (S3_2 to S5_0):
- New pieces: Innards (gland inside the clear rear, glowing core coral to blue), Pond, pose.fine (smooth tip for close-ups), _prop_toy-frying-pan, _take_pulse.tsx (PulseTake V = bang, bulge, pinch, sink, drop; one state for S4_2 end, S4_3, S4_4), _take_japan.tsx + _japan.ts (Natural Earth outline).
- S5_0 cuts to <JapanTake V> at 65.58 ("Japanese" 65.98); S5_1 must carry on that take (pass toad tongue / beetle poses; beetle={null} once swallowed).
- A bulging wall drawn as an outline with a pale inside reads as a mug handle: fill it solid coral. A glow inside a frosted shell washes out: put an opaque coloured core in front of the halo.
- Fast rows of equal puffs strobe: launch a whole number of steps per frame (60/s at 30 fps), so the row looks still while its end grows.
- A see-through beam cone cuts ragged edges into a body it crosses: depthTest={false}. Kenney's frying pan is a faceted polygon: use the code pan.
- Motion check: npx remotion render --scale=0.25 --frames=a-b (about 20 s for 1,000 frames), then an ffmpeg fps=5 tile sheet.

Batch 3 (S5_1 to S6_3):
- New pieces: _take_face (toad close-up, steam + rattle), mouth cave in S5_4 (lips = two thick Sweeps, daylight plane behind), ten toads on steps (S5_5), _take_march (four beetles), _take_recap (pot vs puff row), _take_kettle-back (kettle spins into the beetle), _prop_enamel-pot, _prop_tiny-suitcase.
- Loop ending: run the last shot on T = t - duration so it lands on the hook's t = 0. Give the Toy |T| through <ShotClock.Provider>: on negative time its blink throws the eyes above the head.
- A pointLight close to a surface burns a white spot: keep it 2+ units away. Balls shrinking to nothing leave specks: filter out tiny radii.
- Kenney food-kit pot.glb is a faceted polygon: use the enamel-pot prop. A 2-3 s shot whose action ends early needs a second beat (lick, burp).
