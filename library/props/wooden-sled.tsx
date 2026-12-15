// prop category=toy h=0.3
// Small wooden child's sled: honey wooden slats on two short posts each side, two red metal runners curling up at the front. Length 1.1 m
// along z, front = +z. The top of the slats is at y 0.2 (s = 1).
import React from "react";
import { Box, Tube, P3 } from "./_kit";

const WoodenSled: React.FC<{ p?: P3; rotY?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1 }) => <group position={p} rotation={[0, rotY, 0]} scale={s}>
  {[-0.2, 0.2].map((x) => <group key={x}>
    <Tube pts={[[x, 0.03, -0.55], [x, 0.02, 0.2], [x, 0.04, 0.48], [x, 0.14, 0.6], [x, 0.21, 0.52]]} r={0.018} c="#c8473a" seg={24} />
    {[-0.35, 0.0, 0.32].map((z) => <Box key={z} s={[0.035, 0.15, 0.04]} p={[x, 0.1, z]} c="#b98a52" />)}
  </group>)}
  {[-0.42, -0.26, -0.1, 0.06, 0.22, 0.38].map((z) => <Box key={z} s={[0.5, 0.025, 0.12]} p={[0, 0.19, z]} c="#d4a35c" round={0.3} />)}
  <Box s={[0.52, 0.03, 0.05]} p={[0, 0.215, 0.46]} c="#b98a52" round={0.3} />
</group>;
export default WoodenSled;
