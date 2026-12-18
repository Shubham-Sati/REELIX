---
name: library-models
description: faults and fixes with library models: paths, facing, bones, colours, cyclists, cars
metadata:
  type: project
---

# set-builder: library models

- v16 farm-to-plate: still.sh/render.sh copy only model paths written as PLAIN strings; a template path (`models/.../${f}.glb`) is never copied and the model silently vanishes (S2_3 skyline).
- v15 one-bus-40-cars (9:16, model library): cyclists were Mini seated (torso only) on the library Bicycle, which also faces -z, so riders floated legless on backwards bikes. Use <Cyclist> (full rider with pedals, rides toward +z; rotY = travel direction, t = shot time, steer while turning) and pass flip for catalog lines marked flip.
- v17 lost-puppy: Quaternius animal Head bone: x = look up, z = turn toward +x, y = roll.
- Library fixes (v18): quaternius Bus.obj is long along x, so catalog `flip` is wrong: use rotY = travel - pi/2. Kenney nature-kit trees look faceted beside smooth toys; use a ball-cluster tree. Cow/Bull bones: -x on Neck2/Neck1/Head lowers the head (eating from a child's hand: -0.3/-0.15/-0.3), +x raises it.
- v18 cars: Kenney car-kit models are ONE texture atlas, so body= paints the whole car (windows too) one colour: a hero car in a set colour must be code (prop family-car).
- Kenney broccoli.glb is a teal polygon blob: build it in code. Ring props (JungleFloor trunks/leaves) must skip items between the camera and the subject, or a trunk fills the frame.
