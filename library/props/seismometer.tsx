// prop category=science h=0.62
// Toy drum seismometer: a white paper drum turning on a grey base, a thin black pen arm whose tip draws the trace on the paper.
// turn = drum angle (rad, grows with time); wig(tau) = pen offset along the drum axis (m, about +-0.22) when the drum was at angle tau.
// The drawn line is the pen's history wrapped on the paper, so it scrolls away from the pen as the drum turns. Faces +z.
import React from "react";
import * as THREE from "three";
import { Box, Pill } from "./_kit";

const R = 0.17, L = 0.62, AX = 0.4, PEN = 0.75;   // drum radius, length, axle height; pen contact angle (from +y toward +z)
export default function Seismometer({ p = [0, 0, 0], rotY = 0, s = 1, turn = 0, wig = () => 0 }: { p?: [number, number, number]; rotY?: number; s?: number; turn?: number; wig?: (tau: number) => number }) {
  const n = 220, span = Math.min(turn, Math.PI * 2 - 0.35);
  const pts = Array.from({ length: n }, (_, i) => { const tau = turn - span * (1 - i / (n - 1)), a = PEN - tau;
    return new THREE.Vector3(wig(tau), (R + 0.004) * Math.cos(a), (R + 0.004) * Math.sin(a)); });
  const geo = span > 0.02 ? new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.0045, 6, false) : null;
  const tip = new THREE.Vector3(wig(turn), (R + 0.006) * Math.cos(PEN), (R + 0.006) * Math.sin(PEN)).add(new THREE.Vector3(0, AX, 0));
  const piv = new THREE.Vector3(0, AX + 0.28, -0.3), d = tip.clone().sub(piv), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Box s={[0.9, 0.06, 0.62]} p={[0, 0.03, 0]} c="#8a96a4" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.061, 0]} receiveShadow><planeGeometry args={[0.86, 0.58]} /><meshStandardMaterial color="#a7b2be" roughness={0.6} /></mesh>
    {[-1, 1].map((sx) => <Box key={sx} s={[0.05, AX + 0.03, 0.1]} p={[sx * (L / 2 + 0.06), (AX + 0.03) / 2 + 0.05, 0]} c="#8b96a3" />)}
    <mesh position={[0, AX, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.02, 0.02, L + 0.16, 32]} /><meshStandardMaterial color="#5b6168" metalness={0.3} roughness={0.4} /></mesh>
    <group position={[0, AX, 0]} rotation={[turn, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[R, R, L, 64]} /><meshStandardMaterial color="#fbfaf5" roughness={0.75} /></mesh>
      {[-1, 1].map((sx) => <mesh key={sx} position={[sx * (L / 2 + 0.005), 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R + 0.012, R + 0.012, 0.016, 64]} /><meshStandardMaterial color="#c9a24a" roughness={0.4} metalness={0.2} /></mesh>)}
      {/* a mark on the rim so the turning reads */}
      <mesh position={[L / 2 + 0.014, R * 0.7, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.015, 0.015, 0.006, 32]} /><meshStandardMaterial color="#6b7684" /></mesh>
      {geo ? <mesh geometry={geo}><meshStandardMaterial color="#26282c" roughness={0.5} /></mesh> : null}
    </group>
    {/* pen arm: post at the back, arm to the paper */}
    <Box s={[0.06, AX + 0.3, 0.06]} p={[0, (AX + 0.3) / 2 + 0.05, -0.3]} c="#8b96a3" />
    <mesh position={piv.clone().add(tip).multiplyScalar(0.5)} quaternion={q} castShadow><cylinderGeometry args={[0.008, 0.008, len, 32]} /><meshStandardMaterial color="#26282c" roughness={0.45} /></mesh>
    <mesh position={tip}><sphereGeometry args={[0.014, 32, 24]} /><meshStandardMaterial color="#c0452f" roughness={0.45} /></mesh>
    <Pill r={0.022} len={0.03} p={[piv.x, piv.y, piv.z]} rot={[0, 0, Math.PI / 2]} c="#e0a33a" />
  </group>;
}
