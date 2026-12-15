---
name: essex-v32
description: v32 whale-that-sank-the-essex (9:16 explainer, sperm whale + whaleship + whaleboats): set pieces in its kit/_take_sea and the framing fixes batch 2 needed
metadata:
  type: project
---

Kit: videos/2026-12-07-the-whale-that-sank-the-essex/project/custom/ (_kit.tsx Whale/Sea/Studio/MeasureRope/BrassLine/PacificMap;
_take_sea.tsx Clouds, PalmIsland, CrewBoat, DeckSet, Wreck (heeled half-sunk Essex, side=-1 tips masts toward the camera), BowStand;
props whaleship, whaleboat, palm-tree). S4_3 has a hull cutaway with planks that snap inward + Gush (TubeGeometry water, setDrawRange grow);
S5_3 has a code Cask (library food-kit barrel is faceted and red) and a Biscuits heap (shared disc geometry).

- Ghost / "the guess" outline: kit Whale ghost + rim (fresnel via onBeforeCompile, strength read from the opacity uniform) + ghostC.
  A plain pale ghost vanished on the cream studio floor; the amber rim made it read. Reusable for any "imagined vs real" comparison.
- Rearing animal posed from its waterline: origin = base - (0.5*len - exposed)*forward. I first used the exposed length itself and the
  whale stayed under water. A rearing sperm whale must face across the frame (yaw ~pi/2-0.3); facing the camera showed only the jaw.
- 9:16 comparisons of two pairs (whale+ship vs twin cars): side by side at x +-1.75 cut both; a diagonal (back-left / front-right) at
  x +-1.15 with a raised camera (y 6, d 14) fit. Rolling casks along x seen square-on read as discs: put the camera 3/4 (x +2.6).
- Open boats from above or a raised camera show the sea plane inside the hull: lower the Sea group 0.2-0.3 m in that shot.

Batch 3 (S5_4-S7_3; this run resumed after a usage-limit stop: S5_4/S5_5/S6_0/S6_2/S7_0/S7_3 were drafts, compare file times with
logs/8b-build3d.log and repair them, the rest were missing). _take_boat.tsx: Tortoise, Biscuits(n,s), Cask(open), Sack/FlatSack/Crumb,
SmokeColumn, HendersonIsland(beachOnly) + beachY.
- Supplies in a boat from a high 3/4 camera: the biscuit heap in front hid the tortoises; put the subject in the gap NEAREST the camera
  and the heap behind it. A round full sack read as an egg: drop it.
- Faces + a far object they fear (S6_1): seat both facing the camera with the island in the gap between their heads; heads turned back
  over the shoulder (head +-1.0), then snap round on the word. Kit sad/neutral brows on adult sailors read stern in profile.
- Camera up a beach behind people with cliffs behind it: draw only the beach (beachOnly) + a sand Flat under the camera; a camera inside
  the island body showed the scrub top as a dark band across the frame.

Batch 4 (S7_4-S9_2): _take_late.tsx has AcushnetDeck (grey-black DeckSet), Book (open/turn/pop-up children, pageEdge), Barrel (upright
Cask), Fade (see-through ghost wrapper), ghostSpec, Study (desk by a window), PageStack, Quill, Rope (TubeGeometry), MELVILLE_OLD,
WHITE_WHALE. The whaleship prop takes hullC/stripeC/capC/deckC (Acushnet = grey-black hull, stripe same colour).
- Thin wide boxes (book pages, covers, binding boards) made with RoundedBoxGeometry render DARK on top even at 20 cm: add a flat plane
  on the top face. Small things like a book also vanish into the soft-shadow blur: give them no cast/receive shadow.
- Fade by traversing materials works (kit materials are per mesh) but store each material's own opacity/transparent first, or the
  ContactShadow planes turn into black squares.
- Person + far subject in 9:16 (Melville + rising flukes): stack them vertically (camera above his head, person low in frame, subject
  near the horizon) with the subject only ~9 deg to the side; keep head turn <= 0.45 or the face turns away. A figure on the main top
  hides behind the topsail: put a lookout at the masthead (0.93 x mast height) above all sails.

Batch 5 (S9_3 ending): a continuation shot starts on the previous shot's ship spot/yaw and END camera, then pulls out. Diving flukes
seen from the stern side: whale rotY ~pi-0.35 (head away), tail point = F, pitch 0.45 -> 1.1 rising, +0.35 while F drops (x^2 ease).
Sinking whaleship: sink 1 -> 4.4 m leaves only the masts, ~8.6 m hides them. On a wide sea pull-out tilt the look point down to ~y -0.5,
or the top half of the 9:16 frame is empty sky.
