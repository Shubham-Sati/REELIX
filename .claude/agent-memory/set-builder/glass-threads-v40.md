---
name: glass-threads-v40
description: v40 internet-through-glass-threads (9:16 explainer, batch 1): clear glass tube, light flash/beam, number tiles, phone with a 3D room, sitting cat, laser, flashlight, Atlantic map, see-through cable, cast Zoe/Colladon/Kao; plus timing carry-overs for batch 2
metadata:
  type: project
---

Kit: videos/2026-12-15-internet-through-glass-threads/project/custom/_kit.tsx (+ _mapdata.ts North Atlantic, _prop_stopwatch.tsx with rim colour)

- Pieces: GlassThread (any curve, u0..u1), Flash (u = head 0..1, k bright, o ghost), Beam, Burst, Halo (camera-facing sprite), Dots (unlit sparks), Tile/BITS, Digits3D,
  Phone + PhoneCat (a real room behind the frame: keep the camera within ~20 deg of the front), Biscuit (sitting cat, paw + pawK reach), PaperCup, Laser (beam +x, noFoot),
  Flashlight, AtlanticMap/mapPt, Rock, Seabed, Cable (black 1 -> 0 leaves the thread), Person who="Zoe|Colladon|Kao" (Zoe outfit "swim").
- Takes are fed V = video seconds. S4_0 must begin with <BendTake V> until 27.36 ("out of the side" is spoken there). S9_0 reuses BEND, BEND_CAM, EXIT, GHOST; S9_3/S9_4 reuse
  PHONE_THREAD (_take_phone); S8_6 reuses HOOK_CURVE, US, UK, MAP_YAW (S1_0).
- Whisper word times were up to 0.2 s off; a 50 ms loudness list of voice.wav gave the true starts. Cuts that missed their cue word are made inside the shot.
- Glass shader: with side BackSide, gl_FrontFacing is already flipped; flip the normal by the sign of dot(n, v) or the glass turns solid teal. Draw the flash after the glass or it goes cream.
- A coral ring on the tip of a light capsule looks rude: show the ring only after the flash has passed.
- Checking many frames: one bundle + renderStill in a loop (Remotion node API) takes ~0.5 s per frame, far quicker than still.sh per frame.

Batch 2 (S4_0 to S6_3), in the same project/custom folder:
- _set_pool.tsx: tiled PoolShell, Water (cut front), Under (surface from below: sky window, or wiped away to a mirror), Zoe with goggles + puffed cheeks. A true mirror = the same set drawn again with scale y -1 above the surface; reads at once.
- _set_geneva.tsx: GenevaRoom, Bench, Tank + cork, Lamp, Bucket, Splash, WaterRope (rippling jet), JET curve. _set_fibre.tsx: FibreCut (sliced fibre, core radius RC), SilverEdge (mirror line, flex = trampoline), bouncePath, FibreLog (core slides out).
- S6_4 must open on <BoingTake V> (_take_edge.tsx; "Boing" is spoken at 52.6, inside S6_3) until about 53.7, then its "skims" replay. S9_1/S9_2 reuse FibreCut + SilverEdge.
- A pale amber core hides the flash: keep the core glass dark honey (#b98d57, almost no emissive). With a trail Beam, pass the Flash tail={0} or the tail shows inside the capsule.
- A bare-armed toy (swimsuit) shows gaps at the wrists: a skin Ball at AtHand closes them. Tint underwater colour on the tiles, not on the front water plane, or faces go grey.
- A face tilted down looks sleepy or stern at any expr; for wonder use surprised 0.6 with tilt about -0.05 and look 0.35.
- Own Remotion scripts: run from templates/remotion, else it downloads Chrome again into a .remotion folder in the current folder.

Batch 3 (S6_4 to S8_2), same folder:
- _take_bounce.tsx (Comet = soft fading trail; use it with Flash tail={0}: a thin Beam behind a capsule looks like a microphone), _take_sign.tsx (inside the core: silver tunnel, spinning signpost), _set_lab.tsx (Lab, Instrument, OLD = cloudy green glass props, BT bench height),
  _take_buses.tsx, _take_specks.tsx (grain() = jagged mineral grain), _take_furnace.tsx (rod, ring, winding drum), _take_fifty.tsx (Times = 3D multiply sign, the font has none), _take_floor.tsx (seaY, LONG cable, InnerGlow, CutCable), _take_garden.tsx (Pipe, CableEnd, instanced Grass), _prop_watering-can.tsx.
- S8_3 starts after "so every" (79.4 is still in S8_2): its dim flash must travel LEFT TO RIGHT like TiredTake, and match it (r 0.067, k 0.38, hugging the bottom). S8_3 can reuse CutCable + Cable r 0.66 at y 1.0.
- Brown lumps made of merged balls look like droppings: cut grains with random planes instead. A Halo near the floor under a high camera is sliced by the floor: move it ~0.9 toward the camera.
- A coral ring or stub at floor level is half hidden: raise the object on a plinth (0.42) and put the ring in front of it.
- Word starts: whisper-cli -dtw large.v3.turbo -nfa on a 16 kHz cut gives word middles/ends; check the starts on a 30 ms loudness strip. Own still scripts change folder: pass ABSOLUTE output paths.

Batch 4 (S8_3 to S9_4), same folder:
- _take_booster.tsx (Booster = coral housing cut open, coil inside), _take_ninetynine.tsx (Cubelets = instanced toy cubes, glow), _take_ocean.tsx (side cut of the sea, cubes in the cable, satellite), _take_mapflash.tsx (ROUTE = New Jersey to Cornwall on the sea, CableMap),
  _take_blink.tsx (Lids = real eyelids that roll down, for a timed blink with pose.still; depth scale 0.86 or the eye highlight pokes through), _take_stay.tsx (core inside the bend, skips along its outer edge), _take_coreedge.tsx (mirror image), _take_across.tsx, _take_sensor.tsx, _take_payoff.tsx (cup falls, lift into dusk = loop).
- A camera that follows a moving flash 1:1 over a plain background looks frozen: follow only about 0.66 of its travel.
- A capsule bent along a sharp zigzag turns into a bean: give short hops a sine path. Zoe's "surprised" at exprK below about 0.5 has no visible mouth and looks grumpy.
- Posts with a coloured ball on top (lighthouse try) look odd: use small houses with lit windows for a far coast.
- Amber cubes behind glass wash out to yellow: deeper colour (#ff7d08), glow 0.3, halo under 0.2.
