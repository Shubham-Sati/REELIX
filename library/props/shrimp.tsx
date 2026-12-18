// prop category=animal h=0.5
// Small pink shrimp: curled body with darker bands, tail fan, little legs, black eyes, two long feelers. About 1 long, head toward +x, back +y, origin = middle of the body. t = time (tail flicks by flick 0..1, legs paddle).
import React from "react";
import * as THREE from "three";
import { Ball, Sweep, curveOf, ptAt, type P3 } from "./_kit";
const V = (q: P3) => new THREE.Vector3(...q), PINK = "#f29a92", BAND = "#e2766f", LEG = "#f6b9b0";
const Shrimp: React.FC<{ p?: P3; r?: P3; s?: number; t: number; flick?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, t, flick = 1 }) => {
  const w = 0.07 * flick * Math.sin(t * 22), line: P3[] = [[0.5, 0.0, 0], [0.32, 0.07, 0], [0.08, 0.1, 0], [-0.16, 0.06 + w * 0.3, 0], [-0.34, -0.06 + w, 0], [-0.42, -0.22 + w * 1.8, 0]];
  const c = curveOf(line), rad = (u: number) => 0.03 + 0.125 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + u * 0.84)), 0.75) * (1 - 0.35 * u), tip = ptAt(c, 1), a = Math.atan2(tip[1] - ptAt(c, 0.94)[1], tip[0] - ptAt(c, 0.94)[0]);
  return <group position={p} rotation={r} scale={s}>
    <Sweep pts={line.map(V)} r={rad} c={PINK} seg={60} />
    {[0.38, 0.5, 0.62, 0.74, 0.86].map((u) => { const q = ptAt(c, u), n = ptAt(c, u + 0.02); return <mesh key={u} position={q} rotation={[0, Math.PI / 2, Math.atan2(n[1] - q[1], n[0] - q[0]), "ZYX"]}><torusGeometry args={[rad(u) * 0.97, 0.014, 16, 48]} /><meshStandardMaterial color={BAND} roughness={0.45} /></mesh>; })}
    <group position={tip} rotation={[0, 0, a]}>{[-0.6, 0, 0.6].map((b) => <mesh key={b} rotation={[0, b, 0]} castShadow><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color={BAND} roughness={0.45} /></mesh>).map((m, i) => <group key={i} position={[0.1, 0, (1 - i) * 0.07]} scale={[0.13, 0.028, 0.06]}>{m}</group>)}</group>
    {[0.2, 0.3, 0.4, 0.5, 0.6].flatMap((u, i) => [1, -1].map((z) => { const q = ptAt(c, u), y = q[1] - rad(u) * 0.8, k = 0.05 * Math.sin(t * 14 - i); return <Sweep key={u + "" + z} pts={[V([q[0], y, z * 0.04]), V([q[0] - 0.02 + k, y - 0.08, z * 0.07]), V([q[0] - 0.07 + k, y - 0.14, z * 0.06])]} r={(v) => 0.016 * (1 - 0.6 * v)} c={LEG} seg={12} />; }))}
    {[1, -1].map((z) => <Ball key={z} r={0.032} p={[0.43, 0.085, z * 0.065]} c="#17130f" />)}
    {[1, -1].map((z) => <Sweep key={"f" + z} pts={[V([0.48, 0.03, z * 0.03]), V([0.66, 0.14, z * 0.1]), V([0.8, 0.02 + 0.03 * Math.sin(t * 5 + z), z * 0.17])]} r={(v) => 0.011 * (1 - 0.6 * v)} c={BAND} seg={24} />)}</group>; };
export default Shrimp;
