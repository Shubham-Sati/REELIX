// prop category=travel h=0.55
// Small soft-coral toy suitcase with cream straps and a handle. Stands on the ground, front faces +z.
import React from "react";
import * as THREE from "three";
import { Ball, Box, Sweep, COL, ContactShadow, type P3 } from "./_kit";
const Suitcase: React.FC<{ p?: P3; rotY?: number; s?: number; c?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, c = COL.coral }) => <group position={p} rotation={[0, rotY, 0]} scale={s}>
  <ContactShadow r={0.42} k={0.8} p={[0, 0.004, 0]} />
  <Box s={[0.66, 0.44, 0.22]} p={[0, 0.24, 0]} c={c} round={0.3} />
  <Box s={[0.665, 0.018, 0.225]} p={[0, 0.3, 0]} c="#c9503d" round={0.3} />
  {[-0.19, 0.19].map((x) => <React.Fragment key={x}><Box s={[0.055, 0.452, 0.232]} p={[x, 0.24, 0]} c="#fbf1dc" round={0.2} /><Box s={[0.075, 0.06, 0.03]} p={[x, 0.3, 0.116]} c="#e0b65a" round={0.3} /></React.Fragment>)}
  <Sweep pts={[[-0.1, 0.45], [-0.095, 0.53], [0, 0.56], [0.095, 0.53], [0.1, 0.45]].map(([x, y]) => new THREE.Vector3(x, y, 0))} r={() => 0.022} c="#fbf1dc" seg={24} />
  {[-0.25, 0.25].map((x) => <Ball key={x} r={0.025} p={[x, 0.02, 0]} c="#6b4a3c" />)}
</group>;
export default Suitcase;
