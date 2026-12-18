// prop category=furniture h=0.83
// Small pale-mint fridge, 0.62 wide, 0.56 deep, front +z, stands on y = 0. Two kinds of hot pipe, heat 0..1 lights it from one end to the other:
// kind "under": on tall legs, a flat coil under the raised body (1.1 tall); kind "side": a coil inside its -x side wall, see 0..1 = the wall turns see-through.
import React from "react";
import * as THREE from "three";
import { ContactShadow, Halo, Pill, curveOf, haloTex, tubeGeo, zigzag, type P3 } from "./_kit";
import { softBox } from "./_prop_food-box";
export const MF = { W: 0.62, H: 0.78, D: 0.56, leg: { under: 0.32, side: 0.05 } };
const face = (w: number, h: number, r: number) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false); return s; };
const G = (() => { let q: any = null; return () => { if (q) return q; const stand = (h: number, d: number, r: number, b: number) => { const g = softBox(MF.W, d, h, r, b); g.rotateX(Math.PI / 2); g.translate(0, h / 2, -d / 2); return g; };
  const u = curveOf([[0.2, 0.34, -0.24], [0.2, 0.22, -0.24], [0.16, 0.15, -0.22], ...zigzag(0.2, -0.2, 0.2, -0.2, 5, 0).map(([x, y]) => [x, 0.13, -y] as P3).slice(1)]);
  const sd = curveOf(zigzag(0.12, -0.12, 0.14, 0.64, 6, 0).map(([a, y]) => [0, y, a] as P3));
  return (q = { body: stand(MF.H, MF.D - 0.075, 0.07, 0.02), door: stand(MF.H, 0.07, 0.07, 0.02), win: new THREE.ShapeGeometry(face(0.38, 0.64, 0.05), 20), u: [tubeGeo(u, 0, 1, () => 0.027, 260, 20), tubeGeo(u, 0, 1, () => 0.0285, 260, 20)], s: [tubeGeo(sd, 0, 1, () => 0.021, 260, 20), tubeGeo(sd, 0, 1, () => 0.0225, 260, 20)] }); }; })();
const LitTube: React.FC<{ g: THREE.BufferGeometry[]; heat: number; pulse: number; o?: number }> = ({ g, heat, pulse, o = 1 }) => { const n = Math.round(Math.min(1, heat) * 260); g[1].setDrawRange(0, n * 120);
  const pos = g[0].attributes.position, end = (i: number): P3 => [0, 1, 2].map((a) => (pos.getComponent(i * 21, a) + pos.getComponent(i * 21 + 10, a)) / 2) as P3, R = new THREE.Vector3().fromBufferAttribute(pos as any, 0).distanceTo(new THREE.Vector3(...end(0)));
  return <>{[0, 260].map((i) => <mesh key={i} position={end(i)}><sphereGeometry args={[R * 1.06, 32, 24]} /><meshStandardMaterial color={(i ? heat > 0.98 : heat > 0) ? "#ff7a22" : "#b3b5b2"} emissive="#ff5a00" emissiveIntensity={(i ? heat > 0.98 : heat > 0) ? 0.55 * pulse : 0} transparent={o < 1} opacity={o} roughness={0.5} /></mesh>)}<mesh geometry={g[0]} castShadow={o >= 1}><meshStandardMaterial color="#b3b5b2" roughness={0.45} transparent={o < 1} opacity={o} /></mesh>{n > 0 ? <mesh geometry={g[1]}><meshStandardMaterial color="#ff7a22" emissive="#ff5a00" emissiveIntensity={0.55 * pulse} roughness={0.5} /></mesh> : null}</>; };
const MiniFridge: React.FC<{ kind: "under" | "side"; p?: P3; rotY?: number; s?: number; heat?: number; see?: number; pulse?: number }> = ({ kind, p = [0, 0, 0], rotY = 0, s = 1, heat = 0, see = 0, pulse = 1 }) => { const g = G(), L = MF.leg[kind], mint = <meshStandardMaterial color="#a6e0c6" roughness={0.42} />, x = -MF.W / 2;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}><ContactShadow r={0.52} k={0.7} p={[0, 0.006, 0]} />
    {[-1, 1].flatMap((a) => [-1, 1].map((b) => <mesh key={a + "_" + b} position={[a * 0.26, L / 2 + 0.01, b * 0.2]} castShadow><cylinderGeometry args={[0.026, 0.02, L + 0.02, 32]} /><meshStandardMaterial color="#6d7479" roughness={0.6} /></mesh>))}
    <group position={[0, L, 0]}><mesh geometry={g.body} position={[0, 0, -0.04]} castShadow receiveShadow>{mint}</mesh><mesh geometry={g.door} position={[0, 0, 0.245]} castShadow receiveShadow>{mint}</mesh>
      <Pill r={0.013} len={0.24} p={[-0.25, 0.46, 0.32]} c="#f4f1e6" />{[1, -1].map((k) => <Pill key={k} r={0.009} len={0.03} p={[-0.25, 0.46 + k * 0.1, 0.295]} rot={[Math.PI / 2, 0, 0]} c="#f4f1e6" />)}
      {kind === "side" && see > 0.01 ? <group position={[x - 0.002, 0, -0.04]}><mesh geometry={g.win} position={[0, MF.H / 2, 0]} rotation={[0, -Math.PI / 2, 0]}><meshStandardMaterial color="#ffdcae" emissive="#ffc88c" emissiveIntensity={0.3 + 0.2 * heat} roughness={0.7} transparent opacity={see} /></mesh>
        {heat > 0.02 ? <mesh position={[-0.003, MF.H / 2, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.6, 0.85]} /><meshBasicMaterial map={haloTex()} color="#ff9a48" transparent opacity={0.6 * heat * pulse} depthWrite={false} /></mesh> : null}
        <group position={[-0.006 - 0.012 * see, 0, 0]}><LitTube g={g.s} heat={heat} pulse={pulse} o={see} /></group></group> : null}
    </group>
    {kind === "under" ? <><LitTube g={g.u} heat={heat} pulse={pulse} />{heat > 0.02 ? <><mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.1, 1.0]} /><meshBasicMaterial map={haloTex()} color="#ff9a48" transparent opacity={0.7 * heat * pulse} depthWrite={false} /></mesh><pointLight position={[0, 0.2, 0.1]} intensity={0.5 * heat} distance={1} decay={1.6} color="#ff9a4a" /></> : null}</> : null}
  </group>; };
export default MiniFridge;
