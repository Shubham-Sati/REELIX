// prop category=vehicle h=1.9
// A white four-engine turboprop airliner (Lockheed Electra style, 1970s): round fuselage with a blue cheat line and windows,
// straight wings with four engines and spinning propellers, tall tail fin. Front = +z, about 6.2 m long, 6.4 m span.
// split 0..1 breaks the fuselage into nose / middle (with the wings) / tail that drift apart and tumble; t spins the props;
// flash 0..1 lights the right wing tip (lightning strike).
import React from "react";
import { Box, Ball, Pill, Glow, mat, P3 } from "./_kit";

const WHITE = "#f4f5f3", BLUE = "#3f7cc0", GREY = "#b9c0c8", DARK = "#3b4654";
const Windows: React.FC<{ z0: number; z1: number }> = ({ z0, z1 }) => {
  const n = Math.max(1, Math.round((z1 - z0) / 0.26));
  return <>{Array.from({ length: n }, (_, i) => { const z = z0 + (i + 0.5) * (z1 - z0) / n; return [1, -1].map((s) =>
    <Ball key={i + "_" + s} r={0.055} p={[s * 0.4, 0.1, z]} s={[0.4, 1, 1]} c={DARK} />); })}</>;
};
const Section: React.FC<{ z0: number; z1: number }> = ({ z0, z1 }) => <group>
  <mesh position={[0, 0, (z0 + z1) / 2]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[0.42, 0.42, z1 - z0, 40]} />{mat(WHITE)}</mesh>
  {[1, -1].map((s) => <Box key={s} s={[0.02, 0.07, z1 - z0]} p={[s * 0.415, -0.04, (z0 + z1) / 2]} c={BLUE} round={0.3} />)}
  <Windows z0={z0 + 0.1} z1={z1 - 0.1} />
</group>;
const Engine: React.FC<{ x: number; t: number }> = ({ x, t }) => <group position={[x, -0.12, 0.55]}>
  <Pill r={0.16} len={0.7} rot={[Math.PI / 2, 0, 0]} c={WHITE} />
  <Ball r={0.07} p={[0, 0, 0.55]} c={GREY} />
  <group position={[0, 0, 0.56]} rotation={[0, 0, t * 25]}>{[0, 1, 2, 3].map((i) => <Box key={i} s={[0.06, 0.62, 0.02]} p={[0, 0, 0]} r={[0, 0, i * Math.PI / 2]} c={DARK} round={0.3} />)}</group>
</group>;
const Propliner: React.FC<{ p?: P3; rotY?: number; s?: number; split?: number; t?: number; flash?: number; rot?: P3 }> = ({ p = [0, 0, 0], rotY = 0, s = 1, split = 0, t = 0, flash = 0, rot }) => {
  const k = split, tum = k * k;
  return <group position={p} rotation={rot || [0, rotY, 0]} scale={s}>
    {/* nose */}
    <group position={[0, 0.25 * tum, 1.1 * k]} rotation={[-0.5 * tum, 0.3 * tum, 0.2 * tum]}>
      <Section z0={1.2} z1={2.6} />
      <mesh position={[0, 0, 2.6]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.5, 1]} castShadow><sphereGeometry args={[0.42, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />{mat(WHITE)}</mesh>
      <group position={[0, 0, 2.6]} rotation={[Math.PI / 2, 0, 0]} />
      <Ball r={0.2} p={[0, 0.2, 2.95]} s={[1.3, 0.5, 0.9]} c={DARK} />{/* cockpit glass */}
    </group>
    {/* middle with wings and engines */}
    <group position={[0, -0.35 * tum, 0]} rotation={[0.15 * tum, 0, -0.25 * tum]}>
      <Section z0={-1.0} z1={1.2} />
      <Box s={[6.4, 0.09, 1.0]} p={[0, -0.22, 0.2]} c={WHITE} round={0.35} />
      {[-2.15, -1.1, 1.1, 2.15].map((x) => <Engine key={x} x={x} t={t} />)}
      {flash > 0.02 ? <Glow p={[-3.1, -0.2, 0.2]} r={0.9} c="#fff0a0" k={flash} /> : null}
    </group>
    {/* tail */}
    <group position={[0, 0.2 * tum, -1.1 * k]} rotation={[0.6 * tum, -0.3 * tum, 0.3 * tum]}>
      <Section z0={-2.3} z1={-1.0} />
      <mesh position={[0, 0.05, -2.75]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.42, 0.1, 0.9, 40]} />{mat(WHITE)}</mesh>
      <Box s={[0.08, 1.05, 0.85]} p={[0, 0.75, -2.75]} r={[-0.35, 0, 0]} c={WHITE} round={0.35} />
      <Box s={[0.09, 0.4, 0.5]} p={[0, 1.05, -2.95]} r={[-0.35, 0, 0]} c={BLUE} round={0.35} />
      <Box s={[2.2, 0.06, 0.55]} p={[0, 0.15, -2.85]} c={WHITE} round={0.35} />
    </group>
  </group>;
};
export default Propliner;
