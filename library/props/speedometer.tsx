// prop category=tool h=2.5
// Big toy speedometer on a post: round brass case, cream face with plain tick marks round a 270-degree arc (no numbers), an amber
// needle and a soft amber fill showing how far round the needle has gone. v = needle position 0..1 of the full scale. Faces +z.
import React from "react";
import * as THREE from "three";
import { Box, Ball, P3 } from "./_kit";

const ZERO = (225 * Math.PI) / 180, SWEEP = (270 * Math.PI) / 180;
const Speedometer: React.FC<{ p?: P3; rotY?: number; s?: number; v?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, v = 0 }) => {
  const vv = Math.max(0, Math.min(1.05, v)), na = ZERO - vv * SWEEP;            // needle angle from +x, counter-clockwise
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <group position={[0, 1.65, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[0.95, 0.95, 0.3, 64]} /><meshStandardMaterial color="#c9a24a" roughness={0.35} metalness={0.2} /></mesh>
      <mesh position={[0, 0, 0.15]}><torusGeometry args={[0.9, 0.06, 16, 64]} /><meshStandardMaterial color="#dcb85e" roughness={0.3} metalness={0.2} /></mesh>
      <mesh position={[0, 0, 0.155]}><circleGeometry args={[0.86, 64]} /><meshStandardMaterial color="#fbf6ea" emissive="#fbf6ea" emissiveIntensity={0.3} /></mesh>
      {/* coloured band round the scale: soft blue, the swept part amber */}
      <mesh position={[0, 0, 0.158]}><ringGeometry args={[0.6, 0.7, 64, 1, ZERO - SWEEP, SWEEP]} /><meshStandardMaterial color="#cfdbe6" side={THREE.DoubleSide} /></mesh>
      {vv > 0.002 ? <mesh position={[0, 0, 0.16]}><ringGeometry args={[0.58, 0.72, 48, 1, na, vv * SWEEP]} /><meshStandardMaterial color="#f2b544" emissive="#f2b544" emissiveIntensity={0.35} side={THREE.DoubleSide} /></mesh> : null}
      {Array.from({ length: 13 }, (_, i) => { const a = ZERO - (i / 12) * SWEEP, big = i % 3 === 0; return <Box key={i} s={[big ? 0.17 : 0.1, 0.035, 0.02]} p={[Math.cos(a) * (big ? 0.765 : 0.79), Math.sin(a) * (big ? 0.765 : 0.79), 0.17]} r={[0, 0, a]} c="#2a2420" />; })}
      {/* needle */}
      <group rotation={[0, 0, na]} position={[0, 0, 0.2]}><Box s={[0.74, 0.055, 0.03]} p={[0.3, 0, 0]} c="#e0902a" round={0.4} /></group>
      <Ball r={0.08} p={[0, 0, 0.22]} c="#2a2420" />
    </group>
    <mesh position={[0, 0.4, -0.05]} castShadow><cylinderGeometry args={[0.07, 0.09, 0.8, 32]} /><meshStandardMaterial color="#8a6a3c" roughness={0.5} /></mesh>
    <Box s={[0.9, 0.16, 0.6]} p={[0, 0.08, -0.05]} c="#8a6a3c" round={0.35} />
  </group>;
};
export default Speedometer;
