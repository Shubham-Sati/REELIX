// prop category=vehicle h=0.49
// NASA's Ingenuity Mars helicopter at real size (metres): a small grey cube body (tissue-box size) on four thin springy legs with little
// feet, a thin mast with two stacked long thin two-blade rotors (1.2 m across) and a flat dark solar panel on top. Plain, no writing.
// ra / rb = angles of the lower / upper rotor (they turn opposite ways); blur 0..1 fades the blades into soft discs when spinning fast.
// scrap: true puts a tiny glowing cream muslin square wrapped round the cable under the solar panel (the Wright Flyer scrap).
// Origin = the ground under the body; front = +z.
import React from "react";
import * as THREE from "three";
import { Box, Ball, Rod, Glow, P3, RoundGeo } from "./_kit";

export const ING = { bodyY: 0.2, body: 0.15, rotorLow: 0.4, rotorHigh: 0.5, panelY: 0.6, R: 0.6 };
const Rotor: React.FC<{ y: number; a: number; blur: number; c: string }> = ({ y, a, blur, c }) => <group position={[0, y, 0]}>
  <group rotation={[0, a, 0]}>
    {[1, -1].map((s) => <mesh key={s} position={[s * ING.R * 0.5, 0, 0]} rotation={[s * 0.12, 0, 0]} castShadow>
      <RoundGeo args={[ING.R * 0.98, 0.008, 0.07]} /><meshStandardMaterial color={c} roughness={0.5} transparent={blur > 0.02} opacity={1 - 0.7 * blur} /></mesh>)}
    <Ball r={0.03} c="#8f949b" />
  </group>
  {blur > 0.02 ? <mesh rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[ING.R, 48]} /><meshBasicMaterial color="#e8e2d8" transparent opacity={0.28 * blur} depthWrite={false} side={THREE.DoubleSide} /></mesh> : null}
</group>;
const Ingenuity: React.FC<{ p?: P3; rotY?: number; s?: number; ra?: number; rb?: number; blur?: number; scrap?: boolean; glow?: number; tilt?: number }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, ra = 0, rb = 0, blur = 0, scrap = true, glow = 1, tilt = 0 }) => {
  const { bodyY, body } = ING;
  return <group position={p} rotation={[tilt, rotY, 0]} scale={s}>
    {/* legs: from under the body out and down to small round feet */}
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b], i) => <group key={i}>
      <Rod a={[a * 0.05, bodyY - 0.04, b * 0.05]} b={[a * 0.27, 0.02, b * 0.27]} r={0.007} c="#c9ccd1" />
      <Ball r={0.02} p={[a * 0.27, 0.015, b * 0.27]} s={[1, 0.5, 1]} c="#b0b4ba" />
    </group>)}
    <Box s={[body, body * 0.85, body * 1.1]} p={[0, bodyY + body * 0.42, 0]} c="#b9bcc2" />
    <Box s={[body * 0.7, 0.012, body * 0.9]} p={[0, bodyY + body * 0.86, 0]} c="#d9a441" />
    {/* mast, rotors, solar panel */}
    <Rod a={[0, bodyY + body * 0.85, 0]} b={[0, ING.panelY, 0]} r={0.012} c="#d4d6da" />
    <Rotor y={ING.rotorLow} a={ra} blur={blur} c="#e9e9e6" />
    <Rotor y={ING.rotorHigh} a={rb} blur={blur} c="#e9e9e6" />
    <Box s={[0.42, 0.012, 0.17]} p={[0, ING.panelY + 0.01, 0]} c="#2f3a4c" />
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-0.17 + i * 0.085, ING.panelY + 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.004, 0.15]} /><meshBasicMaterial color="#5d6b80" /></mesh>)}
    {/* the Flyer scrap round the cable just under the panel */}
    {scrap ? <group position={[0, ING.panelY - 0.035, 0.013]}>
      <mesh><cylinderGeometry args={[0.016, 0.016, 0.028, 32]} /><meshStandardMaterial color="#f6edd6" emissive="#ffe7b0" emissiveIntensity={0.3 + 0.4 * glow} roughness={0.8} /></mesh>
      <Glow r={0.045} c="#ffd98a" k={0.55 * glow} />
    </group> : null}
  </group>;
};
export default Ingenuity;
