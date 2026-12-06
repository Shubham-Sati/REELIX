---
name: transformers-v22
description: v22 transformers explainer (9:16): reusable tank/coil/oil pieces, re-run and contact-sheet tips, dusk set fixes (moved from MEMORY.md)
metadata:
  type: project
---

- v22 transformers (9:16 explainer, batch 1): reuse Transformer/TF (glass-front street tank, fins, bushings+wires, drum, breather BeadJar), CutTank (studio cutaway, liquid level, fins, see-through drum via clipBelow + <Clipping/>), Coils (glow/burnt), Spark, Puff, Shimmer, Flakes, OilLoop, LavaLamp, Beaker, Bucket, Carton, StreetCorner, Lineman Person (hard hat/vest/moustache/gloves), takes AirTake/ThreeTanks fed video time T, prop open-bonnet-car from videos/2026-11-23-why-transformers-are-full-of-oil-not-water/project/custom/. A 1.4 m tank needs the camera >= 4.5 m back at fov 40 in 9:16; big tank walls/lids/pedestals must be Slab (rounded Box turned them brown); wire Rods need shadow={false} or they streak the wall like cracks.
- Re-runs after a usage limit (v22 batch 2): the shots may already exist, so re-render stills and fix only what fails. Contact sheets: python3 has no PIL, so use ffmpeg `[0]scale=360:640[a];...hstack=N`. A tilt/pan to a side part (relay chamber) must reach it before its word, with the part inside +-0.19 x distance.
- v22 transformer-oil: "dusk" set as daytime beige in the first build. For night/dusk beats set ambient/sky low and add lamp point light, emissive windows and a light pool at build time. Bubbles/mist as tiny grey discs read as glitches: build them large, soft, pale or metallic. Keep a product tank colour different from the answer liquid (ThreeTanks).
