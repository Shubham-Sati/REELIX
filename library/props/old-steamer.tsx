// prop category=boat h=4.2
// Small 1920s coastal steamer (about 7 m long): black hull with a red waterline band, cream deck house with round portholes,
// one buff funnel with a black top (optional smoke puffs), two thin masts, deck rail. Deck at y ~1.1. Faces +z (bow toward +z).
// smoke = shot time for drifting funnel puffs (omit for none). Starboard side (+x) has an open rail gap at z 0.4..1.0 for a gangplank.
import React from "react";
import { Box, Ball, Pill, Lathe } from "./_kit";
type P3 = [number, number, number];
const OldSteamer: React.FC<{ p?: P3; rotY?: number; s?: number; smoke?: number; roll?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, smoke, roll = 0 }) => {
  const hull = "#2b2a2c", band = "#b5432f", cream = "#f2e8d0", buff = "#d9a95a", deck = "#b08a5e";
  return <group position={p} rotation={[0, rotY, roll]} scale={s}>
    {/* hull: long rounded box with a pointed rounded bow and round stern */}
    <Box s={[1.8, 1.3, 5.2]} p={[0, 0.45, -0.3]} c={hull} round={0.3} />
    <mesh position={[0, 0.45, 2.25]} scale={[0.9, 0.65, 1.3]} castShadow><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color={hull} roughness={0.5} /></mesh>
    <Box s={[1.84, 0.14, 5.24]} p={[0, 0.05, -0.3]} c={band} round={0.3} />
    <Box s={[1.7, 0.06, 5.6]} p={[0, 1.1, 0.0]} c={deck} />
    {/* deck house with portholes */}
    <Box s={[1.25, 0.85, 2.0]} p={[0, 1.55, -0.6]} c={cream} />
    {[1, -1].map((sd) => [-1.3, -0.8, -0.3, 0.2].map((z) => <mesh key={sd + "p" + z} position={[sd * 0.63, 1.6, z - 0.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 0.02, 32]} /><meshStandardMaterial color="#5d7d93" roughness={0.3} /></mesh>))}
    <Box s={[1.4, 0.08, 2.2]} p={[0, 2.0, -0.6]} c="#8a6a48" />
    <Box s={[0.8, 0.45, 0.7]} p={[0, 2.25, 0.05]} c={cream} />
    {/* funnel */}
    <mesh position={[0, 2.75, -0.9]} castShadow><cylinderGeometry args={[0.26, 0.29, 1.3, 32]} /><meshStandardMaterial color={buff} roughness={0.5} /></mesh>
    <mesh position={[0, 3.32, -0.9]}><cylinderGeometry args={[0.265, 0.265, 0.22, 32]} /><meshStandardMaterial color="#1f1e1f" roughness={0.5} /></mesh>
    {/* masts */}
    <Pill r={0.035} len={2.6} p={[0, 2.4, 1.6]} c="#6e5236" />
    <Pill r={0.035} len={2.2} p={[0, 2.2, -2.4]} c="#6e5236" />
    {/* rails (gap on +x at z 0.4..1.0 for a gangplank) */}
    {[1, -1].map((sd) => <group key={"r" + sd}>
      {(sd === 1 ? [[-2.6, 0.4], [1.0, 2.4]] : [[-2.6, 2.4]]).map(([a, b], i) => <Pill key={i} r={0.018} len={b - a} p={[sd * 0.82, 1.42, (a + b) / 2]} rot={[Math.PI / 2, 0, 0]} c="#e8e0cc" />)}
      {[-2.4, -1.6, -0.8, 0, 1.4, 2.2].map((z) => <Pill key={z} r={0.015} len={0.3} p={[sd * 0.82, 1.27, z]} c="#e8e0cc" />)}
    </group>)}
    {smoke !== undefined ? Array.from({ length: 5 }, (_, i) => { const u = ((smoke * 0.5 + i / 5) % 1); return <Ball key={"s" + i} r={0.16 + u * 0.3} p={[0, 3.5 + u * 1.6, -0.9 - u * 1.4]} c="#e9e6e0" />; }) : null}
  </group>;
};
export default OldSteamer;
