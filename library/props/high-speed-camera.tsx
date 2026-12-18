// prop category=lab h=1.35
// Chunky grey high-speed film camera on a tripod, lens toward +z, lens axis at height h (default 1.2 m). rec 0..1 = red recording light.
import React from "react";
import * as THREE from "three";
import { Ball, Box, Halo, Pill, Sweep, mat, type P3 } from "./_kit";
const PI = Math.PI, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const HighSpeedCamera: React.FC<{ p?: P3; rotY?: number; h?: number; rec?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, h = 1.2, rec = 1, s = 1 }) => <group position={p} rotation={[0, rotY, 0]} scale={s}>
  <group position={[0, h, 0]}><Box s={[0.2, 0.21, 0.3]} p={[0, 0, -0.06]} c="#8d939c" round={0.2} /><Box s={[0.215, 0.07, 0.2]} p={[0, -0.01, -0.06]} c="#6d737d" round={0.2} />
    <Sweep pts={[V(0, 0.1, 0.05), V(0, 0.16, 0.03), V(0, 0.165, -0.1), V(0, 0.1, -0.14)]} r={() => 0.014} c="#4d525b" />
    <mesh position={[0, 0, 0.15]} rotation={[PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[0.088, 0.08, 0.14, 64]} />{mat("#4d525b", { roughness: 0.4 })}</mesh><mesh position={[0, 0, 0.19]} rotation={[PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.092, 0.092, 0.03, 64]} />{mat("#c9cdd3", { roughness: 0.35 })}</mesh>
    <mesh position={[0, 0, 0.222]} castShadow><torusGeometry args={[0.079, 0.011, 16, 64]} />{mat("#33373e", { roughness: 0.35 })}</mesh>
    <mesh position={[0, 0, 0.198]} scale={[1, 1, 0.32]}><sphereGeometry args={[0.073, 48, 32]} /><meshStandardMaterial color="#2d5f8c" roughness={0.08} emissive="#2f6ea3" emissiveIntensity={0.25} /></mesh>
    <mesh position={[0, 0, 0.212]} scale={[1, 1, 0.3]}><sphereGeometry args={[0.042, 40, 28]} /><meshStandardMaterial color="#16314d" roughness={0.1} /></mesh><mesh position={[-0.024, 0.03, 0.223]} rotation={[0, 0, 0.7]} scale={[1.6, 1, 0.3]}><sphereGeometry args={[0.011, 32, 24]} /><meshBasicMaterial color="#ffffff" /></mesh>
    <Ball r={0.016} p={[0.072, 0.08, 0.093]} c={rec > 0.5 ? "#ff3b30" : "#7a2a26"} />{rec > 0.02 ? <Halo p={[0.072, 0.08, 0.115]} w={0.085} c="#ff5a4d" k={0.6 * rec} /> : null}
    <Box s={[0.14, 0.04, 0.16]} p={[0, -0.13, -0.05]} c="#4d525b" round={0.3} /></group>
  <Pill r={0.028} len={h * 0.3} p={[0, h * 0.8, -0.05]} c="#6d737d" />
  {[0, 1, 2].map((i) => { const a = i * PI * 2 / 3 + 0.5; return <Sweep key={i} pts={[V(0, h * 0.82, -0.05), V(Math.sin(a) * 0.16, h * 0.42, -0.05 + Math.cos(a) * 0.16), V(Math.sin(a) * 0.32, 0.015, -0.05 + Math.cos(a) * 0.32)]} r={(u) => 0.02 - u * 0.006} c="#7c828c" />; })}
</group>;
export default HighSpeedCamera;
