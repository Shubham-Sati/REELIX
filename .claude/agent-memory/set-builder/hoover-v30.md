---
name: hoover-v30
description: v30 hoover-dam-concrete-cooling (9:16 explainer, batch 3): reusable pipe-flow/grout, ice plant, ice pile, mist, boot and fridge pieces plus the fixes that made them read
metadata:
  type: project
---

Kit: videos/2026-12-04-hoover-dam-concrete-cooling/project/custom/_kit.tsx (+ props vintage-truck, retro-fridge).
- Reuse: serpPath (one pipe chained through every layer of a block), PipeRun (see-through pipe, water fill + flowing beads, grout front chasing it), ColdMist (soft fresnel puffs), Reel, Cofferdam, IcePlant (chute + sliding ice), IcePile (instanced cone, k fill), LemonadeGlass, IcedBoot, DamJoints (joint lines that fade per column), DamPipeLines (glowing pipe arcs + frost bands), CofferSet (canyon x3 with COFFER_Z = 45).
- Mist/steam as plain transparent spheres reads as bubbles or grey balls; a fresnel shader puff (alpha = dot(N,V)^1.6, slight blue tint) reads as soft mist.
- A heap filled bottom-up layer by layer stays flat for most of the shot; sort cells by y/H + r/R so it grows as a self-similar cone (height shows early).
- A boot shaft made of a capsule with a domed top reads rude; use an open-topped cylinder with a dark opening and a rolled collar, seen ~side-on.
- A background object 20 m away at scale 3 (canyon dam) swamped the ice plant; push the new set ~40 m downstream so the far object fades in the haze.
- Flow along a pipe: beads every ~0.27 m (0.16 m turned the blue pipe white). Fridge interiors need white lining planes on every inner face with emissive ~0.45 or the cavity reads dark grey.
- Narrow walls/joints (S4_2): a straight-on close-up of two slabs reads as a flat wall; a 3/4 view from ~6 m showing tops and sides reads as two columns.
- Batch 4 (S4_5/S4_6): kit Puff at a prop's base reads as a lumpy blob; leave it out. A seated Person on a custom chair: seat 0.34 high, Person group at y = seat + 0.09 - toyBody(spec).legH (a 0.46 seat left the feet hanging in the air).
