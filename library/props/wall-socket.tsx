// prop category=home h=1.3
// White wall socket on its own box, front toward +z, 1.3 wide x 1.3 tall (a stack steps by SOCKET_H). kind "IN" = Indian three round pins, "UK" = British three rectangular pins. Origin = centre of the bottom edge.
import React, { useMemo } from "react";
import * as THREE from "three";
import { rbox } from "./_kit";
export const SOCKET_H = 1.3;
const rr = (w: number, h: number, r: number) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
const face = (holes: THREE.Path[]) => { const s = rr(1.02, 1.02, 0.14); s.holes.push(...holes); const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 40 }); return g; };
const circ = (x: number, y: number, r: number) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
const rect = (x: number, y: number, w: number, h: number) => { const p = new THREE.Path(); p.moveTo(x - w / 2, y - h / 2); p.lineTo(x - w / 2, y + h / 2); p.lineTo(x + w / 2, y + h / 2); p.lineTo(x + w / 2, y - h / 2); p.closePath(); return p; };
const WallSocket: React.FC<{ kind?: "IN" | "UK"; p?: [number, number, number]; rotY?: number; s?: number | [number, number, number]; lit?: number }> = ({ kind = "IN", p = [0, 0, 0], rotY = 0, s = 1, lit = 0 }) => {
  const q = useMemo(() => ({ box: rbox(1.3, 1.28, 0.42, 5, 0.1), face: face(kind === "IN" ? [circ(0, 0.22, 0.125), circ(-0.2, -0.15, 0.092), circ(0.2, -0.15, 0.092)] : [rect(0, 0.2, 0.13, 0.28), rect(-0.21, -0.17, 0.25, 0.12), rect(0.21, -0.17, 0.25, 0.12)]) }), [kind]);
  return <group position={p} rotation={[0, rotY, 0]} scale={s as any}><group position={[0, 0.65, 0]}>
    <mesh geometry={q.box} castShadow receiveShadow><meshStandardMaterial color="#ffffff" roughness={0.45} /></mesh>
    <mesh position={[0, 0, 0.214]}><planeGeometry args={[0.94, 0.94]} /><meshBasicMaterial color={lit > 0.5 ? "#ffcf4a" : "#4a5157"} /></mesh>
    <mesh geometry={q.face} position={[0, 0, 0.21]} receiveShadow castShadow><meshStandardMaterial color="#f4f3ee" roughness={0.4} /></mesh></group></group>; };
export default WallSocket;
