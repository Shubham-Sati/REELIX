---
name: pen-cap-v36
description: v36 pen-cap-hole-saves-lives (9:16 explainer, batches 1-3; batch 2 adds conveyor, world globe, lab test rig, number blocks, pedestal caps; batch 3 standing pen cutaway, putty seal, ink lines, Sam holding the pen, loop ending): pen cap / pen / windpipe+lungs / bottle+cork+straw / air-dot flow and pile helpers / Britain map / chair row + tear-off calendar, and the fixes they needed
metadata:
  type: project
---

Kit: videos/2026-12-10-pen-cap-hole-saves-lives/project/custom/_kit.tsx (+ _mapdata.ts GB+Ireland, _take_pair.tsx PairTake fed V for S2_4-S2_7; S1_1 exports capFlow/CAP_S)

- Pieces: PenCap (lathe with a real open tip hole + dark floor, clip, ring+Glow blink, solid grey variant), Pen (6-sided clear barrel made with
  new THREE.CylinderGeometry so smooth3d does not round it, ink tube, side hole + amber ring), Windpipe/WP (see-through ribbed tube, lathe lungs),
  Bottle/BOT (glass lathe, cork, striped straw), AirDots + flowDots (looping along a path) + pileDots (rain, bounce, heap on a plug),
  BritainMap/mapXZ/NINE, Candle, TearCalendar (canvas year texture, flipping page), DeskSet(chairZ), Freckles (in S2_0).
- Two round pink lungs under a tube read rude: use tall lathe lungs (round base, apex beside the windpipe) like a lung diagram.
- A cap's inner barrel poked through the tapered cap: keep the barrel shorter than where the cap narrows below the barrel radius.
- Close-up on a lying pen at 1.6 m was abstract stripes; 2.4-3.4 m shows cap, barrel and hole. Clear plastic on a cream floor vanishes: tint
  the barrel (#c4e2f3, opacity 0.42) plus thin edge lines. Glass bottle still reads milky at opacity 0.16; keep it low and the straw coloured.
- KayKit chair_A_wood faces +z. Chairs in a row seen from the front hide each other's seats (candles vanish): turn them sideways (rotY ~1.15)
  and run the row away from a high camera (y ~3.7) so 9 chairs spread up the tall frame.
- Child at a desk: solveReach onto a paper point needs the chair close (hip z -0.38 vs desk back edge -0.31); lerp two solveReach results
  (write -> "head") for a scratch instead of switching reach targets. A desk modesty panel cuts through seated thighs: leave it out.

Batch 2 (S3_0-S4_3, 14 Dec 2026): kit adds Conveyor + MachineArch (pin press), WorldGlobe/globePt/faceLon (_worlddata.ts: NE 110m
rounded to 0.1 deg, painted on a canvas texture: real coastlines with no tessellation), LabBench, TestTube, ClampStand, Hose, Pump,
AirDial, PartsTube, Coin, KidHand, Digit8/LetterL (extruded rings/shape), Balloon2, ClockFace, Pedestal, HoleyCap+holeSpray, FatCap/Doorknob.
Takes: S3_0 Factory (belt space, beltW), S3_3 TestRig, _take_three.tsx ThreeTake (S4_0-S4_2).
- Shot starts here trail their cue words by up to ~1 s (S4_0 "Pen" 50.1 but shot 51.05): read captions.json for the words inside each
  shot window and land actions there (S4_1 pans on to the fat cap for "fat"; the one/many streams moved into S4_0).
- A belt seen square-on shows 3 caps; put the camera off the out end (side vector ~(0.62, 0, 0.78) in belt space) so the row recedes.
  To show a hole in a cap tip, the camera must look down ~25 deg (y = look + 0.42 d); level views hide it.
- A light beam cylinder longer than the space under an arch pokes out on top as a ghost shape: keep it under the press head.
- A floating pen at 3 m is abstract stripes; yaw it ~0.4 and pull back to ~4.9 m. Three objects side by side need ~1 m between
  their edges (fat cap / tube / doorknob overlapped at 0.5 m); put the tube behind and the pair in front.

Batch 3 (S5_1-S6_3, 14 Dec 2026): _take_upright.tsx (standing cutaway, airIn/bumpDots), _take_desk6.tsx (DeskSam, penPoint, headPoint),
S6_0 exports Veil (soft haze card that dims a prop) + breathDots. S6_3 cuts to a take that ends on the hook's exact first frame (T = t - duration).
- Dots that move along the camera's line of sight stack into one blob: turn the hole sideways (pen yaw ~0.85) so in/out breathing reads.
- An ink line on paper vanishes from a paper-level camera; look down ~20 deg (camera y 0.95, look y 0.3, 2 m away).
- A prop held up beside the face: use the hand AWAY from the camera and turn the head toward it (3/4 face); the near hand puts it over the face.
- Kid toy brows read cross when the head looks down or turns away: use "surprised" 0.3 + look up for curiosity, joy only for the grin.
- Review fixes: a light-grey solid plug and clear glass vanish on a white set (use dark slate + back light, teal glass with dark rim); phone-size arrows were ~25 px (double them) and a hole must be >= ~10% of frame width; arches over a belt must stand behind it or caps clip through.
