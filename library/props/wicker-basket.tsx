// prop category=container h=0.32
// Round wicker basket (about 0.55 m across): woven straw bowl with darker weave bands, a thick rim and two side handles.
// fill 0..1 heaps green leafy fodder inside. Origin = centre of the bottom; opening up +y.
import React, { useMemo } from "react";
import { Lathe, Ball, rng } from "./_kit";
type P3 = [number, number, number];
const WickerBasket: React.FC<{ p?: P3; rot?: P3; s?: number; fill?: number }> = ({ p = [0, 0, 0], rot = [0, 0, 0], s = 1, fill = 0 }) => {
  const leaves = useMemo(() => { const g = rng(17); return Array.from({ length: 16 }, () => { const a = g() * Math.PI * 2, r = Math.sqrt(g()) * 0.2; return { p: [Math.cos(a) * r, g() * 0.08, Math.sin(a) * r] as P3, r: 0.06 + g() * 0.04, c: ["#6fae4f", "#5b9c44", "#84bd5e"][Math.floor(g() * 3)] }; }); }, []);
  return <group position={p} rotation={rot} scale={s}>
    <Lathe c="#d2a861" side={2} pts={[[0.001, 0], [0.17, 0], [0.22, 0.05], [0.26, 0.16], [0.28, 0.28], [0.275, 0.3]]} />
    {[0.06, 0.13, 0.2, 0.26].map((y, i) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2 + y * 0.29 + 0.012, 0.009, 16, 64]} /><meshStandardMaterial color="#a77a3d" roughness={0.7} /></mesh>)}
    <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.278, 0.022, 16, 64]} /><meshStandardMaterial color="#b98a48" roughness={0.65} /></mesh>
    {[1, -1].map((k) => <mesh key={k} position={[k * 0.29, 0.27, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.05, 0.014, 16, 48, Math.PI]} /><meshStandardMaterial color="#b98a48" roughness={0.65} /></mesh>)}
    {fill > 0.02 ? <group position={[0, 0.12 + 0.16 * fill, 0]} scale={[1, Math.max(0.05, fill), 1]}>{leaves.map((l, i) => <Ball key={i} r={l.r} p={l.p} s={[1.2, 0.6, 1]} c={l.c} />)}</group> : null}
  </group>;
};
export default WickerBasket;
