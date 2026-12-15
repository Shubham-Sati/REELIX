---
name: plug-pins-v38
description: v38 plug-pins-different-sizes (9:16 explainer, batch 1): reusable Indian/US plug props, sliced socket, cutaway toaster, India map, 3D digits, metal look, and the thin-box geometry bug
metadata:
  type: project
---

Kit: videos/2026-12-15-plug-pins-different-sizes/project/custom/_kit.tsx (+ _mapdata.ts INDIA, _prop_metal-toaster.tsx, _take_guard.tsx, _take_cut.tsx)

- BOX BUG: three's RoundedBoxGeometry (kit Box and RoundGeo) turns inside out when any side is under ~0.14 units (missing front faces, star-shaped
  knobs, blotchy thin tiles) and streaks big faces. This kit copy has `rbox` (normals from a unit cube) inside Box/RoundGeo; the shared template
  does not. **How to apply:** copy rbox into a new video's _kit.tsx, or keep every Box side above 0.15.
- Pieces: PlugIN/PlugUS (1 unit = 20 mm), Standing (pins up), EarthPin/ShortPin, Bodyguard (sunglasses + earpiece), SocketCut + PlugSide(d),
  IndiaMap, Digits3D (helvetiker TextGeometry), WireDots, Halo (normal blending; kit Glow is additive and invisible on pale sets), Metal (painted
  studio env map: brass and steel look like metal), Person (Toy + LOOKS hair). Toy opt-ins added: plain, shortHem, hairline, onHead, onBody.
- Black hair hides black brows, so adults look cross: hairline 0.27, and "surprised" at exprK 0.25 instead of neutral opens the eyes.
- A hand reaching for a prop in front of the person hides behind it: aim the palm ~0.1 above the prop's top edge.
- Cream props on a cream floor go grey: Fill ambient 0.6 warm + light 0.75. A spotlight needs a darker floor (#bfc9cf, less fill) to show.
- Cue words fell in the neighbour shot (S1_3 "bodyguard", S2_1 "So it connects first"): cut inside the shot, shared take fed absolute time.

Batch 2 (S3_0-S5_2):
- New pieces in project/custom: _socket.tsx (SocketIN front view: frosted face, amber shutters, coloured hole rings; SocketUS; Wall; WRONG pose = plug upside
  down on a small hole), _take_click.tsx (earth pin pushes a wedge slider that carries the shutter down), _take_club.tsx (hairpin and paper clip as
  bendable TubeGeometry), _take_usmap.tsx + _mapdata_us.ts (contiguous USA), _take_sumo.tsx (two matching halves stacked).
- A slider that drops past a channel must not end up covering it: short stem, and the link to the shutter runs behind the pin.
- Kit faces: "sad" tilts the brows the angry way and a child's frown sinks into the cheeks. Use expr "angry" at ~0.7 (its brows read sad) plus a small
  torus mouth in AtHead at z 0.133 with still: true.
- turn() also returns rotY, so spreading it into a pose turns the body: damp it when the hands hold a prop.
- Whisper word times can be 0.6 s late ("Click!" 36.5, really 35.85): check the loudness of voice.wav before syncing a hit, and match the sfx start in timeline.json.
- "Wide blade does not fit" reads only from a nearly frontal camera with a see-through plug; from the side the blade hides the slot.

Batch 3 (S5_3-S6_3):
- New pieces: _prop_table-lamp.tsx (shade lifts, bulb unscrews from a real helical-thread shell, cut = sliced with blue wire to shell and coral centre contact),
  _take_circuit.tsx (lamp circuit: dots queue at an open switch), _take_home, _take_shell, _take_podium, _take_doors (arched doorways).
- "Too fat" reads only when the doorway is taller than the pin, so width is the only thing in the way; after the bump slide the pin aside, or it hides the door.
- Doorways that reach the floor must be notches in the wall outline: a THREE.Shape hole touching the edge silently fills in.
- Wall behind hanging props: no receiveShadow, or wires, plug and lamp throw a big messy shadow map on it.
- One continuous take over several shots (camera keys in video time) avoids resets; end a loop shot on t = duration - 1/30 at the hook's first pose and turning speed.
- India map: take the outline from library/maps/ne_10m_admin_0_countries_ind.geojson (India's official view), never ne_50m_admin_0_countries (line of control). The file is not fetched by tools/asset_library.py; if it is missing, say so.
