// prop category=food h=0.5
// Open cream bowl of leftover noodles with half an egg and green onion. 1 unit wide (scale with s), stands on y = 0. warm 0..1 = full of heat (orange tint).
import React from "react";
import * as THREE from "three";
import { Ball, ContactShadow, Lathe, curveOf, mixC, rng, tubeGeo, type P3 } from "./_kit";
const NOOD = (() => { let g: THREE.BufferGeometry[] | null = null; return () => { if (g) return g; const q = rng(17); g = Array.from({ length: 26 }, (_, i) => { const a0 = q() * 6.283, cx = (q() - 0.5) * 0.34, cz = (q() - 0.5) * 0.34, R = 0.1 + 0.13 * q(), span = 2.6 + 2.6 * q(), tw = (q() - 0.5) * 0.12;
  const pts: P3[] = Array.from({ length: 9 }, (_, j) => { const u = j / 8, a = a0 + span * u, x = cx + Math.cos(a) * R * (1 + tw * j * 0.3), z = cz + Math.sin(a) * R, d = Math.min(1, Math.hypot(x, z) / 0.42), k = d > 0.96 ? 0.96 / d : 1; return [x * k, 0.415 + 0.1 * (1 - d * d) + 0.018 * Math.sin(u * 9 + i) + (i / 26) * 0.03 - (u < 0.06 || u > 0.94 ? 0.05 : 0), z * k]; });
  return tubeGeo(curveOf(pts), 0, 1, () => 0.021, 60, 14); }); return g; }; })();
const NoodleBowl: React.FC<{ p?: P3; rotY?: number; s?: number; warm?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, warm = 0 }) => { const n = [mixC("#f6d98e", "#ff9a44", warm * 0.8), mixC("#edc873", "#ff8f38", warm * 0.8)];
  return <group position={p} rotation={[0, rotY, 0]} scale={s}><ContactShadow r={0.6} k={0.6} p={[0, 0.006, 0]} />
    <Lathe c={mixC("#fbf1dc", "#ffbe85", warm * 0.6)} seg={64} pts={[[0.01, 0.0], [0.25, 0.0], [0.27, 0.035], [0.4, 0.14], [0.475, 0.32], [0.5, 0.46], [0.49, 0.475], [0.472, 0.46], [0.45, 0.36], [0.3, 0.3], [0.01, 0.3]]} />
    <mesh position={[0, 0.4, 0]} scale={[1, 0.3, 1]}><sphereGeometry args={[0.43, 48, 24]} /><meshStandardMaterial color={n[1]} roughness={0.6} /></mesh>
    {NOOD().map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow><meshStandardMaterial color={n[i % 2]} roughness={0.45} emissive="#ff8a2b" emissiveIntensity={0.25 * warm} /></mesh>)}
    <group position={[0.17, 0.53, 0.2]} rotation={[0.75, 0, -0.25]}><Ball r={0.115} s={[0.85, 0.42, 1]} c="#fffdf6" /><Ball r={0.058} p={[0, 0.033, 0.01]} s={[1, 0.5, 1]} c="#f6b73c" /></group>
    {([[-0.2, 0.54, 0.2, 0.5], [-0.08, 0.565, 0.1, 0.2], [-0.28, 0.5, 0.06, 0.1], [0.02, 0.52, 0.31, 0.8], [0.12, 0.57, -0.05, 0.1]] as number[][]).map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} rotation={[Math.PI / 2 + r * 0.7, r, 0]} castShadow><torusGeometry args={[0.028, 0.012, 16, 48]} /><meshStandardMaterial color="#8cc070" roughness={0.5} /></mesh>)}
  </group>; };
export default NoodleBowl;
