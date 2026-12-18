// prop category=food h=1.3
// Classic glass salt shaker: see-through body filled with white salt, silver dome cap with dark holes. Origin = middle of the bottom.
import React from "react";
import * as THREE from "three";
import { Lathe, type P3 } from "./_kit";
const HOLES: [number, number][] = [[0, 0], ...Array.from({ length: 6 }, (_, i) => [0.17, i * Math.PI / 3] as [number, number])];
const SaltShaker: React.FC<{ p?: P3; rotY?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1 }) => <group position={p} rotation={[0, rotY, 0]} scale={s}>
  <Lathe c="#ffffff" seg={64} pts={[[0.001, 0.07], [0.3, 0.07], [0.33, 0.1], [0.27, 0.62], [0.2, 0.66], [0.001, 0.68]]} />
  <mesh renderOrder={5}><latheGeometry args={[[[0.001, 0], [0.36, 0], [0.4, 0.04], [0.395, 0.12], [0.31, 0.78], [0.29, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 64]} /><meshStandardMaterial color="#bfe4f0" roughness={0.1} transparent opacity={0.28} depthWrite={false} /></mesh>
  <Lathe c="#b4bcc4" seg={64} pts={[[0.31, 0.8], [0.345, 0.82], [0.345, 0.98], [0.325, 1.0], [0.31, 1.1], [0.25, 1.2], [0.14, 1.265], [0.001, 1.29]]} side={THREE.DoubleSide} />
  {HOLES.map(([r, a], i) => <mesh key={i} position={[Math.cos(a) * r, r ? 1.245 : 1.285, Math.sin(a) * r]} scale={[0.034, 0.016, 0.034]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#3e444b" roughness={0.8} /></mesh>)}</group>;
export default SaltShaker;
