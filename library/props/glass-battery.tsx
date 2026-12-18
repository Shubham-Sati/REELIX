// prop category=tool h=1
// Standing see-through battery full of soft light. Origin = middle of its underside, 1 unit tall with the metal tip, radius 0.31, four bars of light. level 0..1, glow 0..1.
import React from "react";
import * as THREE from "three";
import type { P3 } from "./_kit";
const Cyl: React.FC<{ y0: number; y1: number; r: number; c: string; rough?: number }> = ({ y0, y1, r, c, rough = 0.35 }) => <mesh position={[0, (y0 + y1) / 2, 0]} castShadow receiveShadow><cylinderGeometry args={[r, r, y1 - y0, 56]} /><meshStandardMaterial color={c} roughness={rough} /></mesh>;
const GlassBattery: React.FC<{ p?: P3; rotY?: number; s?: number; level?: number; glow?: number; c?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, level = 1, glow = 0.4, c = "#9fcf8a" }) => { const y0 = 0.1, y1 = 0.84, h = (y1 - y0) / 4; return <group position={p} rotation={[0, rotY, 0]} scale={s}>
  <Cyl y0={0} y1={y0} r={0.31} c="#d5dadd" /><Cyl y0={y1} y1={0.91} r={0.31} c="#d5dadd" /><Cyl y0={0.9} y1={1} r={0.13} c="#c3cad0" />
  {[0, 1, 2, 3].map((i) => { const k = Math.max(0, Math.min(1, level * 4 - i)); return k < 0.02 ? null : <mesh key={i} position={[0, y0 + h * i + 0.014 + ((h - 0.028) * k) / 2, 0]}><cylinderGeometry args={[0.262, 0.262, (h - 0.028) * k, 56]} /><meshStandardMaterial color={c} roughness={0.5} emissive={c} emissiveIntensity={0.18 + 0.5 * glow} /></mesh>; })}
  <mesh position={[0, (y0 + y1) / 2, 0]} renderOrder={4}><cylinderGeometry args={[0.302, 0.302, y1 - y0, 56, 1, true]} /><meshStandardMaterial color="#dff1f7" roughness={0.1} transparent opacity={0.26} depthWrite={false} side={THREE.DoubleSide} /></mesh>
  <mesh position={[0, (y0 + y1) / 2, 0]} rotation={[0, -0.55, 0]} renderOrder={5}><cylinderGeometry args={[0.305, 0.305, (y1 - y0) * 0.86, 32, 1, true, 0, 0.22]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} side={THREE.DoubleSide} /></mesh></group>; };
export default GlassBattery;
