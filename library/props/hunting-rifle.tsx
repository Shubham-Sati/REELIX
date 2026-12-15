// prop category=tool h=1.1
// Old 1920s hunting rifle (about 1.1 m): walnut stock with a rounded butt, dark steel barrel and bolt, brass-free. Lies along +z
// (muzzle toward +z, butt at -z), grip at the origin so it can sit in a palm (AtHand). Never aimed in shots: hold it pointed down.
import React from "react";
import { Box, Pill } from "./_kit";
type P3 = [number, number, number];
const HuntingRifle: React.FC<{ p?: P3; rotY?: number; s?: number; rot?: P3 }> = ({ p = [0, 0, 0], rotY = 0, s = 1, rot }) => {
  const wood = "#7a4a2a", steel = "#3a3b3f";
  return <group position={p} rotation={rot || [0, rotY, 0]} scale={s}>
    <Box s={[0.05, 0.11, 0.34]} p={[0, -0.03, -0.24]} r={[0.12, 0, 0]} c={wood} round={0.35} />
    <Box s={[0.045, 0.06, 0.42]} p={[0, 0.0, 0.14]} c={wood} round={0.35} />
    <Pill r={0.013} len={0.62} p={[0, 0.035, 0.42]} rot={[Math.PI / 2, 0, 0]} c={steel} />
    <Box s={[0.035, 0.04, 0.12]} p={[0, 0.04, 0.0]} c={steel} round={0.3} />
    <Pill r={0.008} len={0.04} p={[0.03, 0.05, -0.02]} rot={[0, 0, Math.PI / 2]} c={steel} />
  </group>;
};
export default HuntingRifle;
