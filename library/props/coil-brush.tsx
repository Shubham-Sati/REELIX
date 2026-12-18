// prop category=tool h=1.3
// Long soft cleaning brush: the wide brush head sits at `head` with its bristles toward -z (turn = extra yaw), the thin handle runs from it to `grip` and a little beyond.
import React from "react";
import * as THREE from "three";
import { Ball, Box, type P3 } from "./_kit";
const V = (p: P3) => new THREE.Vector3(...p), CAP = new THREE.CapsuleGeometry(1, 2, 6, 12);
const CoilBrush: React.FC<{ head: P3; grip: P3; w?: number; extra?: number; bend?: number }> = ({ head, grip, w = 0.4, extra = 0.3, bend = 0 }) => { const a = V(head), d = V(grip).sub(a), L = d.length() + extra, n = d.normalize(), m = a.clone().addScaledVector(n, L / 2), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), e = a.clone().addScaledVector(n, L);
  const cols = 22, rows = 4, T = React.useMemo(() => { const im = new THREE.InstancedMesh(CAP, new THREE.MeshStandardMaterial({ color: "#fff7e6", roughness: 0.8 }), cols * rows); im.castShadow = true; im.frustumCulled = false; return im; }, []);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = ((i + 0.5) / cols - 0.5) * (w - 0.03), y = (j / (rows - 1) - 0.5) * 0.05; Q.setFromEuler(new THREE.Euler(Math.PI / 2 - bend, 0, 0.12 * Math.sin(i * 7 + j * 3))); M.compose(new THREE.Vector3(x, y + 0.035 * bend, -0.055), Q, new THREE.Vector3(0.0065, 0.028, 0.0065)); T.setMatrixAt(i * rows + j, M); } T.instanceMatrix.needsUpdate = true;
  return <group><group position={head}><Box s={[w, 0.075, 0.045]} c="#6fb6dd" round={0.4} /><primitive object={T} /><Ball r={0.032} p={[0, 0, 0.02]} c="#5ba6d6" /></group>
    <mesh position={m} quaternion={q} castShadow><capsuleGeometry args={[0.0165, L, 8, 24]} /><meshStandardMaterial color="#e2b57c" roughness={0.5} /></mesh><mesh position={e} castShadow><sphereGeometry args={[0.026, 32, 24]} /><meshStandardMaterial color="#5ba6d6" roughness={0.5} /></mesh></group>; };
export default CoilBrush;
