// prop category=home h=0.3
// Big white wall socket (Socket, on a wall facing +z) and a chunky cream plug (default): body 0.2 wide, two metal pins toward -z, origin = middle of the body.
// The cable leaves at the bottom: draw it with <Cable pts> from plugTail(p, r). In the socket the plug's origin sits PLUG_IN in front of the wall.
import React from "react";
import * as THREE from "three";
import { Box, Pill, curveOf, tubeGeo, useGeo, type P3 } from "./_kit";
import { softBox } from "./_prop_food-box";
export const PLUG_IN = 0.095;
const G = (() => { let q: any = null; return () => { if (q) return q; const up = (g: THREE.BufferGeometry, z: number) => { g.rotateX(Math.PI / 2); g.translate(0, 0, z); return g; }; return (q = { plate: up(softBox(0.34, 0.035, 0.34, 0.07, 0.012), 0), inner: up(softBox(0.25, 0.02, 0.25, 0.05, 0.008), 0.028), body: up(softBox(0.19, 0.11, 0.2, 0.055, 0.025), -0.05), face: up(softBox(0.12, 0.02, 0.12, 0.035, 0.008), 0.052) }); }; })();
export const Socket: React.FC<{ p: P3; s?: number }> = ({ p, s = 1 }) => { const g = G(); return <group position={p} scale={s}>
  <mesh geometry={g.plate} castShadow receiveShadow><meshStandardMaterial color="#ffffff" roughness={0.4} /></mesh><mesh geometry={g.inner} receiveShadow><meshStandardMaterial color="#eef2f0" roughness={0.45} /></mesh>
  {[-1, 1].map((k) => <mesh key={k} position={[k * 0.045, 0, 0.0492]}><circleGeometry args={[0.016, 48]} /><meshStandardMaterial color="#4a5056" roughness={0.9} /></mesh>)}</group>; };
export const plugTail = (p: P3, r: P3 = [0, 0, 0], s = 1): P3[] => [-0.06, -0.15, -0.24].map((y) => { const v = new THREE.Vector3(0, y * s, 0.0).applyEuler(new THREE.Euler(...r)); return [p[0] + v.x, p[1] + v.y, p[2] + v.z] as P3; });
export const Cable: React.FC<{ pts: P3[]; r?: number; c?: string }> = ({ pts, r = 0.02, c = "#fff6e2" }) => { const g = useGeo(() => tubeGeo(curveOf(pts), 0, 1, () => r, 140, 18), [JSON.stringify(pts), r]); return <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color={c} roughness={0.55} /></mesh>; };
const WallPlug: React.FC<{ p?: P3; r?: P3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => { const g = G(); return <group position={p} rotation={r} scale={s}>
  <mesh geometry={g.body} castShadow receiveShadow><meshStandardMaterial color="#f6dfb4" roughness={0.5} /></mesh><mesh geometry={g.face}><meshStandardMaterial color="#fbeccb" roughness={0.5} /></mesh>
  <Pill r={0.03} len={0.05} p={[0, -0.115, 0]} c="#ecd09c" />
  {[-1, 1].map((k) => <mesh key={k} position={[k * 0.045, 0, -0.085]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.0135, 0.07, 8, 20]} /><meshStandardMaterial color="#b9c0c2" roughness={0.3} /></mesh>)}</group>; };
export default WallPlug;
