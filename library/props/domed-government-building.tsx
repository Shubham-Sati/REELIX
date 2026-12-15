// prop category=building h=1.35
// Small domed government building (white sandstone): broad block on two steps, a row of columns under a flat cornice on the front,
// tall dark-glass windows, a drum and a white dome with a small finial on top. No letters. Faces +z. Width ~1.5 m.
import React from "react";
import { Box, Lathe, Ball } from "./_kit";
type P3 = [number, number, number];
const STONE = "#f1e8d6", TRIM = "#e2d4b8", GLASS = "#8fa3ad";
const DomedGovernmentBuilding: React.FC<{ p?: P3; rotY?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1 }) => <group position={p} rotation={[0, rotY, 0]} scale={s}>
  <Box s={[1.6, 0.06, 0.95]} p={[0, 0.03, 0]} c={TRIM} />
  <Box s={[1.5, 0.06, 0.88]} p={[0, 0.09, 0]} c={TRIM} />
  <Box s={[1.4, 0.5, 0.72]} p={[0, 0.37, -0.04]} c={STONE} />
  <Box s={[1.48, 0.06, 0.8]} p={[0, 0.65, -0.03]} c={TRIM} />
  {/* front columns */}
  {[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((x) => <mesh key={x} position={[x, 0.37, 0.36]} castShadow receiveShadow><cylinderGeometry args={[0.035, 0.04, 0.5, 32]} /><meshStandardMaterial color={"#f7f1e4"} roughness={0.6} /></mesh>)}
  {[-0.48, -0.24, 0, 0.24, 0.48].map((x) => <Box key={"w" + x} s={[0.1, 0.26, 0.02]} p={[x, 0.38, 0.33]} c={GLASS} round={0.2} />)}
  {/* drum + dome */}
  <mesh position={[0, 0.78, -0.04]} castShadow receiveShadow><cylinderGeometry args={[0.3, 0.32, 0.2, 48]} /><meshStandardMaterial color={STONE} roughness={0.6} /></mesh>
  <mesh position={[0, 0.885, -0.04]}><cylinderGeometry args={[0.335, 0.335, 0.03, 48]} /><meshStandardMaterial color={TRIM} roughness={0.6} /></mesh>
  <Lathe c={"#f6efe0"} p={[0, 0.9, -0.04]} pts={[[0.31, 0], [0.3, 0.1], [0.26, 0.22], [0.18, 0.32], [0.08, 0.37], [0.001, 0.38]]} />
  <mesh position={[0, 1.31, -0.04]}><cylinderGeometry args={[0.012, 0.03, 0.08, 32]} /><meshStandardMaterial color={"#d4a640"} roughness={0.4} /></mesh>
  <Ball r={0.03} p={[0, 1.37, -0.04]} c="#d4a640" />
  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i / 8 * Math.PI * 2; return <Box key={"d" + i} s={[0.05, 0.11, 0.02]} p={[Math.sin(a) * 0.31, 0.78, -0.04 + Math.cos(a) * 0.31]} r={[0, a, 0]} c={GLASS} round={0.2} />; })}
</group>;
export default DomedGovernmentBuilding;
