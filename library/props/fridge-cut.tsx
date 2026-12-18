// prop category=furniture h=1.75
// The mint fridge sliced open from the side: door LEFT (-x), back RIGHT (+x), camera on +z, cut face at z = 0. See-through cold pipe inside
// the back wall (COLD path), hot coils outside (HOT path), compressor low at the back, all one loop: compressor -> HOT up -> through the wall -> COLD down -> compressor.
// hot [from, to] = lit part of the coils; cold 0..1 = filled part of the cold pipe; children = things drawn inside (z <= 0.1). Width -0.43 .. 0.69.
import React from "react";
import * as THREE from "three";
import { Box, COL, ContactShadow, Pipe, curveOf, mixC, zigzag, type P3 } from "./_kit";
import { Compressor } from "./_prop_mint-fridge";
export const CUT = { shelf: [0.66, 1.17] as [number, number], floor: 0.2, milk: [-0.15, 0.67, -0.16] as P3, bowl: [-0.14, 1.18, -0.16] as P3, comp: [0.575, 0.1, 0.0] as P3 };
const Z = 0.035;
export const COLD = curveOf([[0.56, 1.6, Z], [0.43, 1.6, Z], [0.28, 1.59, Z], ...zigzag(0.23, 0.11, 1.5, 0.44, 12, Z).slice(1), [0.275, 0.425, Z], [0.31, 0.37, Z], [0.37, 0.31, Z], [0.46, 0.275, Z], [0.53, 0.255, Z]]);
export const HOT = curveOf([[0.6, 0.27, Z], [0.63, 0.38, Z], ...zigzag(0.635, 0.525, 0.46, 1.5, 12, Z).slice(1), [0.665, 1.52, Z], [0.67, 1.57, Z], [0.63, 1.6, Z], [0.56, 1.6, Z]]);
type Q = [number, number, number];
const poly = (pts: Q[]) => { const s = new THREE.Shape(), n = pts.length; pts.forEach(([x, y, r], i) => { const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], la = Math.hypot(a[0] - x, a[1] - y), lc = Math.hypot(c[0] - x, c[1] - y);
  const p0: [number, number] = [x + ((a[0] - x) / la) * r, y + ((a[1] - y) / la) * r], p1: [number, number] = [x + ((c[0] - x) / lc) * r, y + ((c[1] - y) / lc) * r]; if (!i) s.moveTo(...p0); else s.lineTo(...p0); if (r > 0) s.quadraticCurveTo(x, y, ...p1); }); s.closePath(); return s; };
const ex = (s: THREE.Shape, d = 0.7) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -d); return g; };
const G = (() => { let q: any = null; return () => q || (q = {
  skin: ex(poly([[-0.34, 1.75, 0], [0.43, 1.75, 0.1], [0.43, 0.06, 0.1], [-0.34, 0.06, 0], [-0.34, 0.092, 0], [0.398, 0.092, 0.07], [0.398, 1.718, 0.07], [-0.34, 1.718, 0]])),
  foam: ex(poly([[-0.34, 1.718, 0], [0.398, 1.718, 0.07], [0.398, 0.092, 0.07], [-0.34, 0.092, 0], [-0.34, 0.2, 0], [0.315, 0.2, 0.05], [0.315, 1.655, 0.05], [-0.34, 1.655, 0]])),
  side: new THREE.PlaneGeometry(0.66, 1.46), doorS: ex(poly([[-0.43, 1.75, 0.035], [-0.35, 1.75, 0.02], [-0.35, 0.06, 0.02], [-0.43, 0.06, 0.035]])), doorF: ex(poly([[-0.405, 1.7, 0.01], [-0.338, 1.68, 0.02], [-0.338, 0.14, 0.02], [-0.405, 0.11, 0.01]]), 0.702) }); })();
const FridgeCut: React.FC<{ p?: P3; s?: number; t?: number; open?: number; cold?: number; hot?: [number, number]; hotC?: string; gas?: boolean; flow?: number; squash?: number; glow?: number; children?: React.ReactNode }> =
  ({ p = [0, 0, 0], s = 1, t = 0, open = 0, cold = 1, hot = [0, 0], flow = 0.5, squash = 0, glow = 0, children }) => { const g = G(), lit = hot[1] > hot[0];
  return <group position={p} scale={s}><ContactShadow r={0.75} k={0.6} p={[0.06, 0.006, -0.3]} />
    <mesh geometry={g.skin} castShadow receiveShadow><meshStandardMaterial color={COL.mintD} roughness={0.45} /></mesh>
    <mesh geometry={g.foam} receiveShadow><meshStandardMaterial color="#fdf4e0" roughness={0.8} emissive="#fff0d4" emissiveIntensity={0.42} /></mesh>
    <mesh geometry={g.side} position={[-0.012, 0.928, -0.6]} receiveShadow><meshStandardMaterial color="#e3f2fa" emissive="#c6e7fa" emissiveIntensity={0.55} roughness={0.8} /></mesh>
    {CUT.shelf.map((y) => <Box key={y} s={[0.4, 0.022, 0.55]} p={[-0.13, y - 0.005, -0.31]} c="#ffffff" round={0.3} />)}
    {([[-0.25, -0.55], [0.32, -0.55], [-0.25, -0.1], [0.32, -0.1]] as [number, number][]).map(([x, z], i) => <mesh key={i} position={[x, 0.03, z]}><cylinderGeometry args={[0.035, 0.028, 0.06, 32]} /><meshStandardMaterial color="#6d7479" roughness={0.6} /></mesh>)}
    <group position={[-0.39, 0, -0.7]} rotation={[0, -open * 1.7, 0]}><group position={[0.39, 0, 0.7]}><mesh geometry={g.doorF} position={[0, 0, 0.001]} receiveShadow><meshStandardMaterial color="#fdf4e0" roughness={0.8} emissive="#fff0d4" emissiveIntensity={0.15} /></mesh><mesh geometry={g.doorS} castShadow receiveShadow><meshStandardMaterial color={COL.mintD} roughness={0.45} /></mesh><mesh position={[-0.475, 0.98, -0.62]} castShadow><capsuleGeometry args={[0.017, 0.42, 8, 20]} /><meshStandardMaterial color="#f4f1e6" roughness={0.5} /></mesh></group></group>
    {children}
    <Box s={[0.3, 0.03, 0.4]} p={[0.57, 0.085, -0.1]} c="#c3c9c6" /><Compressor p={CUT.comp} squash={squash} />
    <Pipe curve={HOT} r={0.031} from={hot[0]} to={lit ? hot[1] : 0} c="#ff7a22" e={0.5} glass={lit ? "#ffe6cc" : "#e6ebec"} rim={mixC("#8d979b", "#f0a060", lit ? 0.7 : 0)} a={lit ? 0.12 : 0.5} n={300} t={t} flow={lit ? flow : 0} beads="#fff0d0" beadGap={0.2} />
    <Pipe curve={COLD} r={0.034} to={cold} c={mixC("#6dbdee", "#9ad6f8", glow)} e={0.3 + 0.25 * glow} glass="#d9f0fb" rim="#5ba6d6" a={0.12} n={300} t={t} flow={flow} beads="#f2fbff" beadGap={0.17} />
  </group>; };
export default FridgeCut;
