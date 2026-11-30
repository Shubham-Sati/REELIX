// prop category=boat h=3.4
// Small white passenger ferry (about 7 m long): soft white hull with a blue-grey band, cream cabin with a row of warm lit
// windows on both sides and the front, a wheelhouse on top, a short funnel and a mast light. lit 0..1 = window glow. Faces +z.
import React from "react";
import * as THREE from "three";
import { Box, Ball, Glow, P3 } from "./_kit";

const SmallFerry: React.FC<{ p?: P3; rotY?: number; s?: number; lit?: number; roll?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, lit = 1, roll = 0 }) => {
  const win = <meshStandardMaterial color="#ffd38a" emissive="#ffb35a" emissiveIntensity={0.15 + 0.5 * lit} roughness={0.4} />;
  return <group position={p} rotation={[0, rotY, roll]} scale={s}>
    {/* hull: rounded body + rounded bow */}
    <Box s={[2.3, 1.0, 5.4]} p={[0, 0.2, -0.3]} c="#f4f2ec" round={0.35} />
    <mesh position={[0, 0.2, 2.35]} scale={[1.15, 0.5, 1.6]} castShadow><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#f4f2ec" roughness={0.55} /></mesh>
    <Box s={[2.34, 0.22, 5.42]} p={[0, -0.12, -0.3]} c="#6c8299" round={0.4} />
    <mesh position={[0, -0.12, 2.35]} scale={[1.17, 0.12, 1.62]}><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color="#6c8299" roughness={0.55} /></mesh>
    {/* deck */}
    <Box s={[2.1, 0.06, 6.2]} p={[0, 0.72, 0]} c="#b89a78" />
    {/* cabin with windows */}
    <Box s={[1.8, 1.0, 3.4]} p={[0, 1.25, -0.6]} c="#efe8da" />
    {[1, -1].map((sd) => Array.from({ length: 6 }, (_, i) => <mesh key={sd + "w" + i} position={[sd * 0.905, 1.35, -2.0 + i * 0.56]} rotation={[0, sd * Math.PI / 2, 0]}>
      <planeGeometry args={[0.38, 0.42]} />{win}</mesh>))}
    {[-0.5, 0, 0.5].map((x) => <mesh key={"f" + x} position={[x, 1.35, 1.105]}><planeGeometry args={[0.36, 0.42]} />{win}</mesh>)}
    <Box s={[1.9, 0.1, 3.5]} p={[0, 1.8, -0.6]} c="#d8d2c4" />
    {/* wheelhouse + funnel + mast */}
    <Box s={[1.1, 0.6, 1.0]} p={[0, 2.15, 0.2]} c="#efe8da" />
    <mesh position={[0, 2.2, 0.705]}><planeGeometry args={[0.85, 0.3]} />{win}</mesh>
    <mesh position={[0, 2.35, -1.3]} castShadow><cylinderGeometry args={[0.2, 0.24, 0.9, 32]} /><meshStandardMaterial color="#5d6670" roughness={0.5} /></mesh>
    <mesh position={[0, 2.82, -1.3]}><cylinderGeometry args={[0.22, 0.22, 0.08, 32]} /><meshStandardMaterial color="#3e454d" roughness={0.5} /></mesh>
    <mesh position={[0, 2.9, 0.2]}><cylinderGeometry args={[0.025, 0.03, 1.0, 32]} /><meshStandardMaterial color="#4a4f56" /></mesh>
    <Ball r={0.07} p={[0, 3.42, 0.2]} c="#fff2c8" />
    <Glow p={[0, 3.42, 0.2]} r={0.35} c="#ffd28a" k={0.5 * lit} />
    {/* railings on the deck */}
    {[1, -1].map((sd) => <mesh key={"r" + sd} position={[sd * 1.02, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.02, 0.02, 6.0, 32]} /><meshStandardMaterial color="#e8e8e6" /></mesh>)}
    <pointLight position={[0, 1.4, 0]} intensity={2.2 * lit} distance={7} color="#ffc27a" />
    <mesh position={[0, -0.25, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.1, 1.0, 32]} /><meshBasicMaterial color="#ffffff" transparent opacity={0} side={THREE.DoubleSide} /></mesh>
  </group>;
};
export default SmallFerry;
