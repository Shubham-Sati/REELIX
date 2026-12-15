// prop category=vehicle h=6.6
// Apollo lunar module at real size (metres), toy style: a gold-foil descent stage box on four thin splayed legs with round foot pads and
// a short ladder on the front leg, a porch, and the angular light-grey ascent stage on top with a square hatch, two small dark triangular
// windows, a little antenna dish and thruster quads. Plain, no writing. Front (hatch, ladder) = +z.
import React from "react";
import * as THREE from "three";
import { Box, Ball, Rod, P3 } from "./_kit";

const GOLD = "#d9a441", GOLD2 = "#c8902f", GREY = "#d8dade", DARK = "#3f444c";
const Tri: React.FC<{ p: P3; r?: P3; s?: number }> = ({ p, r = [0, 0, 0], s = 0.4 }) => {
  const g = React.useMemo(() => { const sh = new THREE.Shape(); sh.moveTo(-s / 2, -s * 0.4); sh.lineTo(s / 2, -s * 0.4); sh.lineTo(0, s * 0.5); sh.lineTo(-s / 2, -s * 0.4); return new THREE.ShapeGeometry(sh); }, [s]);
  return <mesh geometry={g} position={p} rotation={r}><meshStandardMaterial color={DARK} roughness={0.25} /></mesh>;
};
const LunarLander: React.FC<{ p?: P3; rotY?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1 }) => {
  const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const, B = 1.75, Y0 = 1.25, Y1 = 2.95;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {/* descent stage (gold foil, a darker band for the crinkled look) */}
    <Box s={[B * 2, Y1 - Y0, B * 2]} p={[0, (Y0 + Y1) / 2, 0]} c={GOLD} />
    <Box s={[B * 2 + 0.04, 0.25, B * 2 + 0.04]} p={[0, Y0 + 0.5, 0]} c={GOLD2} />
    <Box s={[B * 1.3, 0.12, 0.05]} p={[0, Y1 - 0.4, B + 0.02]} c={GOLD2} />
    {/* legs: main strut from the box corner out to the pad, a brace back to the box, round pads */}
    {legs.map(([a, b], i) => { const pad: P3 = [a * 3.0, 0.12, b * 3.0], top: P3 = [a * B * 0.85, Y1 - 0.2, b * B * 0.85], low: P3 = [a * B, Y0 + 0.1, b * B];
      return <group key={i}>
        <Rod a={top} b={pad} r={0.07} c="#c9c3b2" />
        <Rod a={low} b={[pad[0] * 0.82, 0.75, pad[2] * 0.82]} r={0.045} c="#c9c3b2" />
        <mesh position={pad} castShadow receiveShadow><cylinderGeometry args={[0.42, 0.48, 0.16, 32]} /><meshStandardMaterial color="#cfc9b8" roughness={0.6} /></mesh>
      </group>; })}
    {/* porch and ladder on the front leg */}
    <Box s={[0.9, 0.06, 0.6]} p={[0, Y1 - 0.15, B + 0.3]} c="#cfc9b8" />
    {Array.from({ length: 7 }, (_, i) => <Rod key={i} a={[-0.28, 0.45 + i * 0.32, 1.85 + 1.0 * (1 - (0.45 + i * 0.32) / 2.8)]} b={[0.28, 0.45 + i * 0.32, 1.85 + 1.0 * (1 - (0.45 + i * 0.32) / 2.8)]} r={0.025} c="#e6e1d4" />)}
    {[-0.28, 0.28].map((x) => <Rod key={x} a={[x, 0.3, 2.9]} b={[x, Y1 - 0.15, 1.85]} r={0.03} c="#e6e1d4" />)}
    {/* ascent stage */}
    <group position={[0, Y1, 0]}>
      <Box s={[3.0, 1.5, 2.4]} p={[0, 0.85, 0.15]} c={GREY} />
      <Box s={[2.2, 1.1, 1.0]} p={[0, 1.25, 1.2]} r={[0.35, 0, 0]} c="#e2e4e7" />
      <Box s={[2.6, 1.2, 1.6]} p={[0, 1.75, -0.5]} c="#cdd0d5" />
      <Box s={[0.8, 0.8, 0.06]} p={[0, 0.62, 1.38]} c="#c3c7cd" />
      <Box s={[0.6, 0.6, 0.07]} p={[0, 0.62, 1.39]} c="#b3b8bf" />
      <Tri p={[-0.62, 1.22, 1.77]} r={[-0.35, 0, Math.PI]} s={0.38} /><Tri p={[0.62, 1.22, 1.77]} r={[-0.35, 0, Math.PI]} s={0.38} />
      {[[1.55, 1.2, 0.9], [-1.55, 1.2, 0.9], [1.55, 1.2, -0.9], [-1.55, 1.2, -0.9]].map(([x, y, z], i) => <group key={i} position={[x, y, z]}>
        <Box s={[0.3, 0.3, 0.3]} c="#b9bcc2" />{[[0.25, 0, 0], [0, 0.25, 0], [0, 0, 0.25]].map((o, j) => <Ball key={j} r={0.07} p={o as P3} c="#9ea2a9" />)}</group>)}
      <Rod a={[0.9, 2.3, -0.6]} b={[1.2, 3.1, -0.7]} r={0.03} c="#c9ccd1" />
      <mesh position={[1.2, 3.15, -0.7]} rotation={[0.6, 0, 0.3]}><sphereGeometry args={[0.32, 32, 24, 0, Math.PI * 2, 0, 1.1]} /><meshStandardMaterial color="#eef0f2" side={THREE.DoubleSide} roughness={0.4} /></mesh>
    </group>
  </group>;
};
export default LunarLander;
