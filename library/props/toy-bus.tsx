// prop category=bus h=1.85
// Chunky toy bus (short, rounded, ~3 m long, 1.5 m wide, 1.85 m tall): body colour + two stripe bands (default cream with soft sage
// stripes), pale blue-grey window band, round headlights, four black wheels with a light hub bar so turning shows. Faces +z.
// roll = metres driven (wheels turn), pin = small white pin flag standing on the roof (the "you are here" marker).
import React from "react";
import { Box, Ball, P3, RoundGeo } from "./_kit";

const Wheel: React.FC<{ p: P3; a: number; r: number }> = ({ p, a, r }) => <group position={p} rotation={[a, 0, 0]}>
  <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[r, r, 0.26, 32]} /><meshStandardMaterial color="#2a2a2e" roughness={0.7} /></mesh>
  {[1, -1].map((s) => <group key={s} position={[s * 0.135, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.55, r * 0.55, 0.012, 32]} /><meshStandardMaterial color="#e9e6de" /></mesh>
    <Box s={[0.02, r * 1.0, 0.07]} p={[s * 0.006, 0, 0]} c="#8b8f96" />
  </group>)}
</group>;

const ToyBus: React.FC<{ p?: P3; rotY?: number; s?: number; roll?: number; body?: string; stripe?: string; pin?: boolean }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, roll = 0, body = "#efe3c6", stripe = "#a9c48e", pin = true }) => {
  const r = 0.3, a = roll / r, L = 3.0, W = 1.5;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {[L / 2 - 0.65, -L / 2 + 0.65].map((z) => [1, -1].map((x) => <Wheel key={z + "_" + x} p={[x * (W / 2 - 0.08), r, z]} a={a} r={r} />))}
    <Box s={[W, 1.0, L]} p={[0, 0.82, 0]} c={body} round={0.12} />
    <Box s={[W - 0.04, 0.55, L - 0.06]} p={[0, 1.55, 0]} c="#cbd9e3" round={0.1} />
    <Box s={[W, 0.22, L]} p={[0, 1.88, 0]} c={body} round={0.2} />
    {/* stripes printed on the body */}
    <Box s={[W + 0.02, 0.12, L + 0.02]} p={[0, 0.98, 0]} c={stripe} round={0.3} />
    <Box s={[W + 0.02, 0.08, L + 0.02]} p={[0, 0.66, 0]} c={stripe} round={0.3} />
    {/* window pillars */}
    {[-1.1, -0.37, 0.37, 1.1].map((z) => [1, -1].map((x) => <Box key={z + "p" + x} s={[0.05, 0.55, 0.1]} p={[x * (W / 2 - 0.005), 1.55, z]} c={body} />))}
    {/* front: headlights + bumper */}
    {[1, -1].map((x) => <mesh key={x} position={[x * 0.48, 0.72, L / 2 + 0.005]}><circleGeometry args={[0.1, 48]} /><meshStandardMaterial color="#fff6d6" emissive="#ffe9a0" emissiveIntensity={0.35} /></mesh>)}
    <Box s={[W + 0.04, 0.14, 0.12]} p={[0, 0.4, L / 2]} c="#9aa0a8" round={0.3} />
    <Box s={[W + 0.04, 0.14, 0.12]} p={[0, 0.4, -L / 2]} c="#9aa0a8" round={0.3} />
    {[1, -1].map((x) => <mesh key={"t" + x} position={[x * 0.55, 0.85, -L / 2 - 0.005]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.07, 48]} /><meshStandardMaterial color="#e87a62" emissive="#e87a62" emissiveIntensity={0.3} /></mesh>)}
    {pin ? <group position={[0, 1.99, 0.2]}>
      <mesh position={[0, 0.35, 0]}><cylinderGeometry args={[0.025, 0.025, 0.7, 32]} /><meshStandardMaterial color="#4f5c6b" roughness={0.5} /></mesh>
      <mesh position={[0, 0.56, -0.17]} rotation={[0, Math.PI / 2, 0]}><RoundGeo args={[0.32, 0.22, 0.02]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
      <Ball r={0.06} p={[0, 0.72, 0]} c="#ffffff" />
    </group> : null}
  </group>;
};
export default ToyBus;
