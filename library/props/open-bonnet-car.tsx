// prop category=car h=1.15
// A small rounded toy car (faces +z) with its bonnet propped open: engine block, front radiator and two see-through hoses with
// coolant beads flowing radiator -> engine -> radiator. t = shot time, flow 0..1 shows the water, heat 0..1 = warm orange engine glow.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Ball, Glow, mat, mixHex } from "./_kit";

type P3 = [number, number, number];
const Hose: React.FC<{ pts: P3[]; t: number; flow: number; c: string; seed: number }> = ({ pts, t, flow, c, seed }) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), [JSON.stringify(pts)]);
  const geo = useMemo(() => new THREE.TubeGeometry(curve, 48, 0.045, 16, false), [curve]);
  const n = 9;
  return <group>
    <mesh geometry={geo} renderOrder={4}><meshStandardMaterial color="#e8f4fa" transparent opacity={0.3} roughness={0.1} depthWrite={false} /></mesh>
    {flow > 0.02 ? Array.from({ length: n }, (_, i) => { const u = ((t * 0.55 + i / n + seed * 0.05) % 1), v = curve.getPointAt(u);
      return <mesh key={i} position={v.toArray() as P3} scale={0.03 * flow} renderOrder={5}><sphereGeometry args={[1, 32, 24]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} roughness={0.2} /></mesh>; }) : null}
  </group>;
};
const OpenBonnetCar: React.FC<{ p?: P3; rotY?: number; s?: number; t?: number; flow?: number; heat?: number; body?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, t = 0, flow = 1, heat = 0, body = "#9bbf98" }) => {
  const eng = mixHex("#8a9097", "#f08a3a", heat);
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {/* wheels */}
    {[[-0.66, 0.85], [0.66, 0.85], [-0.66, -0.85], [0.66, -0.85]].map(([x, z], i) => <group key={i} position={[x, 0.27, z]} rotation={[0, 0, Math.PI / 2]}>
      <mesh castShadow><cylinderGeometry args={[0.27, 0.27, 0.2, 40]} />{mat("#3d4146")}</mesh>
      <mesh position={[0, Math.sign(x) * 0.105, 0]}><cylinderGeometry args={[0.13, 0.13, 0.02, 32]} />{mat("#d9dde0")}</mesh></group>)}
    {/* body */}
    <Box s={[1.36, 0.42, 2.7]} p={[0, 0.5, 0]} c={body} round={0.35} />
    <Box s={[1.2, 0.46, 1.25]} p={[0, 0.9, -0.45]} c={body} round={0.4} />
    {[1, -1].map((sd) => <mesh key={sd} position={[sd * 0.605, 0.93, -0.45]} rotation={[0, sd * Math.PI / 2, 0]}><planeGeometry args={[1.0, 0.3]} /><meshStandardMaterial color="#cfe4f0" roughness={0.2} /></mesh>)}
    <mesh position={[0, 0.94, 0.18]} rotation={[-0.25, 0, 0]}><planeGeometry args={[1.02, 0.32]} /><meshStandardMaterial color="#cfe4f0" roughness={0.2} /></mesh>
    {/* engine bay floor (dark) */}
    <mesh position={[0, 0.715, 0.75]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.12, 1.0]} />{mat("#5b6168")}</mesh>
    {/* engine block */}
    <group position={[0, 0.72, 0.62]}>
      <Box s={[0.62, 0.3, 0.46]} p={[0, 0.15, 0]} c={eng} />
      <Box s={[0.52, 0.08, 0.36]} p={[0, 0.34, 0]} c={mixHex("#6f767e", "#f0a050", heat * 0.8)} />
      {[-0.18, 0, 0.18].map((x) => <Ball key={x} r={0.035} p={[x, 0.4, 0]} c="#3d4146" />)}
      {heat > 0.05 ? <Glow p={[0, 0.2, 0]} r={0.55} c="#ff8a3a" k={0.4 * heat} /> : null}
    </group>
    {/* radiator at the front */}
    <group position={[0, 0.8, 1.22]}>
      <Box s={[0.95, 0.36, 0.1]} c="#7d868e" />
      {Array.from({ length: 9 }, (_, i) => <Box key={i} s={[0.02, 0.3, 0.12]} p={[-0.4 + i * 0.1, 0, 0.01]} c="#a9b2b9" />)}
      <mesh position={[0, 0, 0.066]}><planeGeometry args={[0.85, 0.28]} /><meshStandardMaterial color={mixHex("#a8cfe8", "#5aa9e6", flow)} transparent opacity={0.55} /></mesh>
    </group>
    <Hose pts={[[-0.36, 0.95, 1.2], [-0.36, 1.08, 1.0], [-0.22, 1.08, 0.85], [-0.12, 1.0, 0.75]]} t={t} flow={flow} c="#5aa9e6" seed={1} />
    <Hose pts={[[0.2, 0.86, 0.62], [0.42, 0.86, 0.75], [0.42, 0.8, 1.0], [0.36, 0.72, 1.18]]} t={t} flow={flow} c="#7cc0ee" seed={2} />
    {/* headlights + grille trim */}
    {[1, -1].map((sd) => <Ball key={"h" + sd} r={0.09} p={[sd * 0.5, 0.58, 1.33]} s={[1, 1, 0.5]} c="#fff6dc" />)}
    {/* bonnet: hinged at the windscreen, propped open */}
    <group position={[0, 0.72, 0.2]} rotation={[-1.15, 0, 0]}>
      <Box s={[1.3, 0.05, 1.08]} p={[0, 0, 0.55]} c={body} round={0.3} />
    </group>
    <mesh position={[0.5, 1.05, 0.62]} rotation={[0.55, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.7, 32]} />{mat("#5b6168")}</mesh>
  </group>;
};
export default OpenBonnetCar;
