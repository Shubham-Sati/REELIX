// prop category=tool h=1.9
// Giant flat cream bathroom-style weighing scale: a low rounded platform on a base (sinks by `sink` m when loaded) and a big round
// dial standing at its front edge, tilted back a little: cream face, plain tick marks round a 270-degree arc (no numbers), a soft red
// end zone, dark needle. v = needle position 0..1 (1 = end stop; up to 1.05 for a quiver past it). Platform top at y 0.42 - sink
// (platform 4.6 x 4.6 m at s = 1). Dial centre at (0, 1.05, 2.75). Faces +z.
import React from "react";
import * as THREE from "three";
import { Box, Ball, P3 } from "./_kit";

const ZERO = (225 * Math.PI) / 180, SWEEP = (270 * Math.PI) / 180, CREAM = "#efe5cf", CASE = "#e3d6ba";
const WeighingScale: React.FC<{ p?: P3; rotY?: number; s?: number; v?: number; sink?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, v = 0, sink = 0 }) => {
  const vv = Math.max(0, Math.min(1.06, v)), na = ZERO - vv * SWEEP;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Box s={[4.4, 0.16, 4.4]} p={[0, 0.08, 0]} c={CASE} round={0.3} />
    <Box s={[4.7, 0.26, 4.7]} p={[0, 0.29 - sink, 0]} c={CREAM} round={0.35} />
    {/* soft grip mat on top */}
    <mesh position={[0, 0.425 - sink, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[4.1, 4.1]} /><meshStandardMaterial color="#e9dcc2" roughness={0.9} /></mesh>
    {/* dial on a short neck at the front edge */}
    <Box s={[0.7, 0.6, 0.5]} p={[0, 0.3, 2.55]} c={CASE} round={0.3} />
    <group position={[0, 1.05, 2.75]} rotation={[-0.18, 0, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[0.95, 0.95, 0.32, 64]} /><meshStandardMaterial color={CREAM} roughness={0.4} /></mesh>
      <mesh position={[0, 0, 0.16]}><torusGeometry args={[0.9, 0.06, 16, 64]} /><meshStandardMaterial color="#d9c9a6" roughness={0.35} /></mesh>
      <mesh position={[0, 0, 0.165]}><circleGeometry args={[0.86, 64]} /><meshStandardMaterial color="#fbf8f0" emissive="#fbf8f0" emissiveIntensity={0.25} /></mesh>
      <mesh position={[0, 0, 0.168]}><ringGeometry args={[0.62, 0.74, 64, 1, ZERO - SWEEP, SWEEP * 0.82]} /><meshStandardMaterial color="#cfdbe6" side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0, 0.169]}><ringGeometry args={[0.6, 0.76, 48, 1, ZERO - SWEEP, SWEEP * 0.18]} /><meshStandardMaterial color="#e0705a" emissive="#e0705a" emissiveIntensity={0.25} side={THREE.DoubleSide} /></mesh>
      {Array.from({ length: 19 }, (_, i) => { const a = ZERO - (i / 18) * SWEEP, big = i % 3 === 0; return <Box key={i} s={[big ? 0.17 : 0.09, big ? 0.04 : 0.025, 0.02]} p={[Math.cos(a) * (big ? 0.765 : 0.79), Math.sin(a) * (big ? 0.765 : 0.79), 0.18]} r={[0, 0, a]} c="#3a3530" />; })}
      <group rotation={[0, 0, na]} position={[0, 0, 0.21]}><Box s={[0.8, 0.07, 0.03]} p={[0.3, 0, 0]} c="#33302c" round={0.4} /></group>
      <Ball r={0.09} p={[0, 0, 0.23]} c="#33302c" />
    </group>
  </group>;
};
export default WeighingScale;
