// prop category=tool h=0.62
// Big office rubber stamp: varnished wooden base block, red rubber pad underneath (no letters), metal collar, turned wooden neck
// and a round knob handle. Origin = centre of the pad's face (bottom); handle up +y.
import React from "react";
import { Box, Lathe, Ball } from "./_kit";
type P3 = [number, number, number];
const RubberStamp: React.FC<{ p?: P3; rotY?: number; s?: number; rot?: P3 }> = ({ p = [0, 0, 0], rotY = 0, s = 1, rot }) => <group position={p} rotation={rot || [0, rotY, 0]} scale={s}>
  <Box s={[0.44, 0.035, 0.3]} p={[0, 0.0175, 0]} c="#c8423a" round={0.25} />
  <Box s={[0.46, 0.09, 0.32]} p={[0, 0.08, 0]} c="#a8703f" />
  <Box s={[0.4, 0.03, 0.26]} p={[0, 0.14, 0]} c="#bfc3c6" />
  <Lathe c="#b77c46" pts={[[0.07, 0.15], [0.05, 0.2], [0.042, 0.3], [0.05, 0.38], [0.11, 0.46], [0.12, 0.52], [0.09, 0.59], [0.001, 0.62]]} />
  <Ball r={0.02} p={[0, 0.62, 0]} c="#9c6436" />
</group>;
export default RubberStamp;
