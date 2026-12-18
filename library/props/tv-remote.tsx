// prop category=home h=4.2
// Toy TV remote with a face, light grey, front +z, standing on its short edge. laugh 0..1 = closed smiling eyes and a wide open mouth, lid 0..1 = the battery door on its front swings open, jig = shake of the two fat batteries, look = pupils. Needs prop fat-battery. Origin = middle of the bottom edge.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Ball, rbox, type P3 } from "./_kit";
import FatBattery from "./_prop_fat-battery";
const PI = Math.PI, GREY = "#cdd4da", DK = "#2a2420";
const Disc: React.FC<{ p: P3; r: number; c: string }> = ({ p, r, c }) => <mesh position={p} rotation={[PI / 2, 0, 0]} castShadow><cylinderGeometry args={[r, r * 1.08, 0.12, 40]} /><meshStandardMaterial color={c} roughness={0.45} /></mesh>;
const TvRemote: React.FC<{ p?: P3; r?: P3; s?: number; laugh?: number; mouth?: number; lid?: number; jig?: number; look?: [number, number] }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, laugh = 0, mouth = laugh, lid = 0, jig = 0, look = [0, 0] }) => {
  const q = useMemo(() => { const m = new THREE.Shape(); m.absarc(0, 0, 0.42, PI, 0, false); m.quadraticCurveTo(0.42, 0.07, 0.36, 0.07); m.lineTo(-0.36, 0.07); m.quadraticCurveTo(-0.42, 0.07, -0.42, 0); const t = new THREE.Shape(); t.absellipse(0, -0.3, 0.22, 0.13, 0, PI * 2, false, 0); return { body: rbox(1.5, 4.2, 0.5, 10, 0.2), bay: rbox(1.14, 1.08, 0.1, 6, 0.05), door: rbox(1.16, 1.1, 0.09, 6, 0.04), mouth: new THREE.ShapeGeometry(m, 40), tongue: new THREE.ShapeGeometry(t, 32), arc: new THREE.TorusGeometry(0.17, 0.042, 14, 40, PI), smile: new THREE.TorusGeometry(0.34, 0.04, 14, 48, PI * 0.8) }; }, []);
  const F = 0.25, shut = laugh > 0.5;
  return <group position={p} rotation={r} scale={s}>
    <mesh geometry={q.body} position={[0, 2.1, 0]} castShadow receiveShadow><meshStandardMaterial color={GREY} roughness={0.42} /></mesh>
    {[-0.32, 0.32].map((x) => <group key={x} position={[x, 3.5, F]}>{shut ? <mesh geometry={q.arc} position={[0, -0.06, 0.04]}><meshStandardMaterial color={DK} roughness={0.4} /></mesh> : <><mesh scale={[1, 1, 0.45]}><sphereGeometry args={[0.21, 40, 28]} /><meshStandardMaterial color="#ffffff" roughness={0.3} /></mesh><mesh position={[look[0] * 0.085, look[1] * 0.085, 0.075]} scale={[1, 1, 0.4]}><sphereGeometry args={[0.115, 32, 24]} /><meshStandardMaterial color={DK} roughness={0.15} /></mesh><mesh position={[look[0] * 0.085 - 0.04, look[1] * 0.085 + 0.045, 0.122]}><sphereGeometry args={[0.024, 32, 24]} /><meshBasicMaterial color="#ffffff" /></mesh></>}</group>)}
    {mouth > 0.06 ? <group position={[0, 3.08, F + 0.012]} scale={[0.8 + 0.2 * mouth, 0.25 + 0.95 * mouth, 1]}><mesh geometry={q.mouth}><meshStandardMaterial color="#6b2430" roughness={0.7} /></mesh><mesh geometry={q.tongue} position={[0, 0, 0.006]}><meshStandardMaterial color="#f09aa2" roughness={0.6} /></mesh></group>
      : <mesh geometry={q.smile} position={[0, 3.2, F + 0.01]} rotation={[0, 0, PI * 1.1]}><meshStandardMaterial color={DK} /></mesh>}
    {[0, 1, 2, 3, 4, 5].map((i) => <Disc key={i} p={[(i % 3 - 1) * 0.42, 2.24 - Math.floor(i / 3) * 0.4, F + 0.03]} r={0.145} c={i === 2 ? "#e8685a" : "#8f9aa4"} />)}
    <mesh geometry={q.bay} position={[0, 0.82, F - 0.02]} receiveShadow><meshStandardMaterial color="#59636c" roughness={0.8} /></mesh>
    {lid > 0.02 ? [0.27, -0.27].map((y, i) => <FatBattery key={y} len={0.98} rad={0.235} p={[0.035 * Math.sin(jig * 1.3 + i * 2), 0.82 + y + 0.03 * Math.abs(Math.sin(jig + i)), F + 0.14 + 0.05 * Math.abs(Math.sin(jig * 1.1 + i * 2))]} r={[0, i ? PI : 0, 0.07 * Math.sin(jig + i * 2)]} />) : null}
    <group position={[0.58, 0.82, F + 0.045]} rotation={[0, 2.25 * lid, 0]}><mesh geometry={q.door} position={[-0.58, 0, 0]} castShadow receiveShadow><meshStandardMaterial color="#b9c2ca" roughness={0.45} /></mesh></group>
    <Ball r={0.001} c={GREY} /></group>; };
export default TvRemote;
