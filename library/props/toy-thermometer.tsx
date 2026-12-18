// prop category=science h=1.8
// Giant toy thermometer, 0.46 wide, 1.8 tall, 0.16 deep, front +z, stands on y = 0. level 0..1 = height of the glowing orange column. Plain ticks, no digits.
import React from "react";
import * as THREE from "three";
import { Box, ContactShadow, GlassMat, Halo, HeatMat, type P3 } from "./_kit";
import { softBox } from "./_prop_food-box";
const board = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g; g = softBox(0.46, 0.09, 1.8, 0.2, 0.025); g.rotateX(Math.PI / 2); g.translate(0, 0.9, -0.09); return g; }; })();
const Y0 = 0.3, Y1 = 1.6, R = 0.058;
const Thermometer: React.FC<{ p?: P3; rotY?: number; rotZ?: number; s?: number; sy?: number; level?: number; glow?: number }> = ({ p = [0, 0, 0], rotY = 0, rotZ = 0, s = 1, sy = 1, level = 0.3, glow = 0 }) => { const h = (Y1 - Y0) * Math.max(0.02, level);
  return <group position={p} rotation={[0, rotY, rotZ]} scale={[s / Math.sqrt(sy), s * sy, s]}><ContactShadow r={0.4} k={0.7} p={[0, 0.006, 0]} />
    <Box s={[0.5, 0.07, 0.34]} p={[0, 0.035, 0]} c="#f3e6cc" round={0.4} />
    <mesh geometry={board()} castShadow receiveShadow><meshStandardMaterial color="#fffaf0" roughness={0.55} /></mesh>
    {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0.142, 0.52 + i * 0.127, 0.008]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.0075, i % 2 ? 0.035 : 0.065, 8, 20]} /><meshStandardMaterial color="#9fb0ae" roughness={0.6} /></mesh>)}
    <mesh position={[0, 0.28, 0.06]} castShadow><sphereGeometry args={[0.128, 48, 32]} /><HeatMat /></mesh>
    <mesh position={[0, Y0 + h / 2, 0.06]}><capsuleGeometry args={[R * 0.8, h, 12, 40]} /><HeatMat /></mesh>
    <mesh position={[0, 0.28, 0.06]} renderOrder={5}><sphereGeometry args={[0.15, 48, 32]} /><GlassMat c="#e2f2fa" rim="#86b4cc" a={0.04} o={0.9} /></mesh>
    <mesh position={[0, (0.3 + 1.66) / 2, 0.06]} renderOrder={5}><capsuleGeometry args={[R * 1.12, 1.66 - 0.3, 16, 48]} /><GlassMat c="#e2f2fa" rim="#86b4cc" a={0.05} o={0.9} /></mesh>
    <Halo p={[0, Y0 + h, 0.2]} w={0.6} c="#ff9a3c" k={0.3 + 0.35 * glow} order={6} /><Halo p={[0, 0.28, 0.2]} w={0.75} c="#ff9a3c" k={0.35 + 0.2 * glow} order={6} />
  </group>; };
export default Thermometer;
