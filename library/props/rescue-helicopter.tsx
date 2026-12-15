// prop category=vehicle h=3.4
// Plain red rescue helicopter standing on its skids (no lettering): rounded red cabin with dark tinted windows, tapered tail boom,
// tail fin with a small tail rotor, four-blade main rotor on a mast, grey skids. Faces +z (nose). Origin = ground under the cabin.
// rotor: blade angle in radians (spin it with t for a running helicopter).
import React from "react";
import { Box, Ball, Pill, P3 } from "./_kit";

const RED = "#d23a30", DARK = "#2c3640", GREY = "#8f969c";
const RescueHelicopter: React.FC<{ p?: P3; rotY?: number; s?: number; rotor?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, rotor = 0.4 }) =>
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {/* skids */}
    {[1, -1].map((side) => <group key={side}>
      <Pill r={0.06} len={3.2} p={[side * 0.95, 0.07, 0.2]} rot={[Math.PI / 2, 0, 0]} c={GREY} />
      {[-0.6, 0.9].map((z) => <Pill key={z} r={0.045} len={0.62} p={[side * 0.82, 0.36, z]} rot={[0, 0, side * 0.45]} c={GREY} />)}
    </group>)}
    {/* cabin */}
    <Ball r={1} p={[0, 1.35, 0.35]} s={[1.05, 0.95, 1.85]} c={RED} />
    <Box s={[1.9, 0.7, 2.2]} p={[0, 1.0, 0.1]} c={RED} round={0.45} />
    {/* windows: big nose glass + side windows */}
    <Ball r={1} p={[0, 1.55, 1.25]} s={[0.86, 0.62, 0.95]} c={DARK} />
    {[1, -1].map((side) => <Box key={side} s={[0.04, 0.5, 0.9]} p={[side * 1.0, 1.55, 0.05]} c={DARK} round={0.4} />)}
    {/* white stripe along the side */}
    {[1, -1].map((side) => <Box key={"w" + side} s={[0.03, 0.1, 2.0]} p={[side * 1.02, 1.05, 0.2]} c="#f2f2ee" round={0.4} />)}
    {/* tail boom + fin + tail rotor */}
    <Pill r={0.2} len={3.0} p={[0, 1.6, -2.3]} rot={[Math.PI / 2 + 0.08, 0, 0]} s={[1, 1, 1]} c={RED} />
    <Box s={[0.1, 0.95, 0.6]} p={[0, 2.05, -3.75]} r={[-0.35, 0, 0]} c={RED} round={0.4} />
    <Box s={[0.9, 0.06, 0.3]} p={[0, 1.65, -3.55]} c={RED} round={0.4} />
    <group position={[0.12, 2.15, -3.75]} rotation={[rotor * 3, 0, 0]}>
      <Box s={[0.03, 0.95, 0.09]} c={DARK} round={0.4} />
    </group>
    {/* engine housing, mast, main rotor */}
    <Box s={[0.9, 0.35, 1.3]} p={[0, 2.25, -0.2]} c={RED} round={0.45} />
    <mesh position={[0, 2.55, -0.1]}><cylinderGeometry args={[0.07, 0.09, 0.35, 32]} /><meshStandardMaterial color={DARK} /></mesh>
    <group position={[0, 2.75, -0.1]} rotation={[0, rotor, 0]}>
      <Ball r={0.14} c={DARK} />
      {[0, 1, 2, 3].map((i) => <group key={i} rotation={[0, (i * Math.PI) / 2, 0]}><Box s={[0.22, 0.04, 3.9]} p={[0, 0, 2.0]} r={[0, 0, 0.04]} c="#3a434c" round={0.4} /></group>)}
    </group>
  </group>;
export default RescueHelicopter;
