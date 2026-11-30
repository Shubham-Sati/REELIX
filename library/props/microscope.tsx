// prop category=lab h=0.42
// Toy lab microscope: white rounded base and arm with mint accents, dark stage plate, angled eyepiece tube, objective turret and
// two focus knobs. Faces +z (the stage and the eyepiece lean toward the viewer). Origin = centre of the base, on the table.
import React from "react";
import { Box, Ball, Pill, P3 } from "./_kit";

const Microscope: React.FC<{ p?: P3; rotY?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1 }) => (
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Box s={[0.2, 0.045, 0.26]} p={[0, 0.0225, 0.01]} c="#f4f4f1" round={0.3} />
    <Box s={[0.16, 0.012, 0.2]} p={[0, 0.05, 0.01]} c="#7fd6ae" round={0.3} />
    {/* arm: a bent pillar at the back */}
    <Pill r={0.032} len={0.16} p={[0, 0.15, -0.085]} rot={[0.12, 0, 0]} c="#f4f4f1" />
    <Pill r={0.03} len={0.12} p={[0, 0.28, -0.06]} rot={[-0.55, 0, 0]} c="#f4f4f1" />
    {/* stage plate with two clips */}
    <Box s={[0.15, 0.014, 0.13]} p={[0, 0.16, 0.03]} c="#3b4148" round={0.3} />
    <Box s={[0.012, 0.006, 0.05]} p={[-0.04, 0.17, 0.05]} c="#c9ced3" round={0.3} />
    <Box s={[0.012, 0.006, 0.05]} p={[0.04, 0.17, 0.05]} c="#c9ced3" round={0.3} />
    {/* head + eyepiece tube leaning toward the viewer */}
    <Ball r={0.045} p={[0, 0.3, 0.0]} s={[1, 0.85, 1.2]} c="#f4f4f1" />
    <mesh position={[0, 0.37, 0.035]} rotation={[0.55, 0, 0]} castShadow><cylinderGeometry args={[0.022, 0.026, 0.13, 32]} /><meshStandardMaterial color="#e9ecef" roughness={0.4} /></mesh>
    <mesh position={[0, 0.43, 0.07]} rotation={[0.55, 0, 0]} castShadow><cylinderGeometry args={[0.026, 0.024, 0.035, 32]} /><meshStandardMaterial color="#3b4148" roughness={0.5} /></mesh>
    {/* objective turret + lenses pointing at the stage */}
    <Ball r={0.034} p={[0, 0.255, 0.03]} s={[1, 0.6, 1]} c="#c9ced3" />
    {[-0.022, 0.022].map((x, i) => <mesh key={i} position={[x, 0.215, 0.035]} castShadow><cylinderGeometry args={[0.011, 0.009, 0.05, 32]} /><meshStandardMaterial color={i ? "#7fd6ae" : "#d9dde2"} roughness={0.4} /></mesh>)}
    {/* focus knobs */}
    {[1, -1].map((sx) => <mesh key={sx} position={[sx * 0.045, 0.13, -0.085]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.026, 0.026, 0.02, 32]} /><meshStandardMaterial color="#7fd6ae" roughness={0.45} /></mesh>)}
  </group>
);
export default Microscope;
