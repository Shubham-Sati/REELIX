// prop category=kitchen h=0.95
// Shiny metal toaster with two toast slices; cut = the front is open and the inside shows. Origin = centre of the base, 1.5 wide, faces +z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Ball, COL, Metal, mixC, P3, RoundGeo } from "./_kit";

const W = 1.5, H = 0.86, D = 0.62, Y0 = 0.09;
const profile = (i: number) => { const s = new THREE.Shape(), w = W / 2 - i, h = H - i, r = 0.26 - i * 0.7, b = 0.07; s.moveTo(-w + b, i); s.lineTo(w - b, i); s.quadraticCurveTo(w, i, w, i + b); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, i + b); s.quadraticCurveTo(-w, i, -w + b, i); return s; };
const ext = (s: THREE.Shape, depth: number, z: number, bevel: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 6, curveSegments: 24 }); g.translate(0, 0, z + bevel); return g; };
const solid = ext(profile(0), D, -D / 2, 0.05);
const shell = (() => { const s = profile(0); s.holes.push(new THREE.Path(profile(0.075).getPoints(24))); return ext(s, D, -D / 2, 0); })();
export const TOASTER = { W, H, D, Y0, wall: 0.075 };
/** glow 0..1 = coral glow of the metal case; lift 0..1 toast up; spread = glow grows from this side: -1 left .. 1 whole case. */
const MetalToaster: React.FC<{ p?: P3; rotY?: number; s?: number; glow?: number; cut?: boolean; toast?: number; tilt?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, glow = 0, cut = false, toast = 1, tilt = 0 }) => {
  const steel = <Metal c={mixC("#d3dade", "#f58a74", glow * 0.85)} rough={0.2} e={COL.coralLit} ek={glow * 0.5} metal={0.8} />;
  return <group position={p} rotation={[0, rotY, tilt]} scale={s}>
    {[1, -1].flatMap((a) => [1, -1].map((b) => <mesh key={a + "" + b} position={[a * 0.58, 0.045, b * 0.2]} castShadow><cylinderGeometry args={[0.07, 0.06, 0.1, 32]} /><meshStandardMaterial color={COL.dark} roughness={0.6} /></mesh>))}
    <group position={[0, Y0, 0]}>
      <mesh geometry={cut ? shell : solid} castShadow receiveShadow>{steel}</mesh>
      {cut ? <mesh position={[0, H / 2, -D / 2 + 0.03]} receiveShadow><planeGeometry args={[W - 0.12, H - 0.12]} /><meshStandardMaterial color={mixC("#8f9aa3", "#d98a7a", glow * 0.5)} roughness={0.7} /></mesh> : null}
      {/* slots and toast */}
      {[0.12, -0.12].map((z) => <group key={z} position={[0, H, z]}>
        <mesh position={[0, 0.002, 0]}><RoundGeo args={[1.0, 0.014, 0.13]} round={0.4} /><meshStandardMaterial color="#4b4f54" roughness={0.6} /></mesh>
        {cut ? null : <group position={[0, -0.3 + toast * 0.32, 0]}>
          <Box s={[0.74, 0.46, 0.085]} c="#c98d4e" round={0.45} /><Box s={[0.64, 0.38, 0.1]} p={[0, -0.01, 0]} c="#efcf94" round={0.4} /></group>}
      </group>)}
      {/* lever on the right side, dial on the front */}
      <Box s={[0.05, 0.4, 0.05]} p={[W / 2 + 0.005, 0.45, 0]} c={COL.dark} round={0.3} />
      <Box s={[0.13, 0.08, 0.2]} p={[W / 2 + 0.06, 0.56, 0]} c={COL.dark} round={0.45} />
      {cut ? null : <><mesh position={[0.5, 0.2, D / 2 + 0.012]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.075, 0.08, 0.05, 40]} /><meshStandardMaterial color={COL.dark} roughness={0.5} /></mesh><Ball r={0.012} p={[0.5, 0.245, D / 2 + 0.04]} c="#f5efe2" /></>}
    </group>
  </group>;
};
export default MetalToaster;
