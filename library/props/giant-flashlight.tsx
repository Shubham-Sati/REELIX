// prop category=tool h=2
// Giant toy torch lying along x, lamp end toward -x, see-through tube with room for six fat batteries (prop fat-battery; slot(i) = their places). 6.4 long. cap 0..1 = end cap pushed in, on 0..1 = lamp lit with a warm beam, press 0..1 = the switch. Origin = middle of the tube axis.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Ball, GlassMat, Halo, rbox, srgb, type P3 } from "./_kit";
const PI = Math.PI, CASE = "#7ccbe2", EDGE = "#5fb3cd";
export const BAT_L = 0.775, slot = (i: number) => -1.68 + i * BAT_L;
const Turned: React.FC<{ pts: [number, number][]; c: string }> = ({ pts, c }) => { const g = useMemo(() => { const q = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([x, r]) => new THREE.Vector2(r, -x))).getPoints(60), 72); q.rotateZ(PI / 2); return q; }, []); return <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color={c} roughness={0.38} side={THREE.DoubleSide} /></mesh>; };
const GiantFlashlight: React.FC<{ p?: P3; s?: number; cap?: number; on?: number; press?: number; children?: React.ReactNode }> = ({ p = [0, 0, 0], s = 1, cap = 1, on = 0, press = 0, children }) => { const btn = useMemo(() => rbox(0.7, 0.2, 0.34, 6, 0.09), []);
  const beam = useMemo(() => { const n = 64, P: number[] = [], A: number[] = [], I: number[] = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; for (const [x, r, k] of [[0, 0.86, 1], [-1.5, 1.7, 0.35], [-3, 2.5, 0]]) { P.push(x, Math.cos(a) * r, Math.sin(a) * r * 0.3); A.push(k); } } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(A.flatMap((k) => { const c = srgb("#ffd45c"); return [c.r, c.g, c.b, k]; }), 4)); g.setIndex(I); return g; }, []);
  return <group position={p} scale={s}>
    <Turned pts={[[-3.2, 0.93], [-3.1, 0.99], [-2.75, 0.97], [-2.5, 0.8], [-2.25, 0.68], [-2.08, 0.66]]} c={CASE} />
    <mesh position={[-3.17, 0, 0]} rotation={[0, PI / 2, 0]} castShadow><torusGeometry args={[0.95, 0.075, 20, 72]} /><meshStandardMaterial color={EDGE} roughness={0.35} /></mesh>
    <mesh position={[-3.14, 0, 0]} rotation={[0, PI / 2, 0]}><circleGeometry args={[0.92, 64]} /><meshStandardMaterial color="#fff6dc" emissive="#ffc43a" emissiveIntensity={on} side={THREE.DoubleSide} /></mesh>
    <mesh position={[-2.08, 0, 0]} rotation={[0, PI / 2, 0]} castShadow><torusGeometry args={[0.61, 0.07, 20, 64]} /><meshStandardMaterial color={EDGE} roughness={0.35} /></mesh>
    {children}
    <mesh position={[0.3, 0, 0]} rotation={[0, 0, PI / 2]} renderOrder={5}><cylinderGeometry args={[0.6, 0.6, 4.76, 72, 1, true]} /><GlassMat c="#d9f2f8" rim="#4f9fb8" a={0.1} /></mesh>
    <mesh geometry={btn} position={[-2.62, 0.95 - 0.09 * press, 0.1]} rotation={[0, 0, 0.35]} castShadow><meshStandardMaterial color="#e8685a" roughness={0.45} /></mesh>
    <group position={[2.6 + 2.6 * (1 - cap), 0, 0]}><Turned pts={[[0, 0.67], [0.12, 0.7], [0.4, 0.68], [0.56, 0.58], [0.6, 0.3], [0.6, 0.001]]} c={CASE} /><mesh position={[0.04, 0, 0]} rotation={[0, PI / 2, 0]}><torusGeometry args={[0.63, 0.06, 20, 64]} /><meshStandardMaterial color={EDGE} roughness={0.35} /></mesh></group>
    {on > 0.01 ? <><mesh geometry={beam} position={[-3.2, 0, 0.3]} renderOrder={4}><meshBasicMaterial vertexColors transparent opacity={0.62 * on} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} fog={false} /></mesh><Halo p={[-4.0, 0, 0.2]} w={2.6} c="#ffd45c" k={0.6 * on} /><Ball r={0.001} c="#ffd45c" /></> : null}</group>; };
export default GiantFlashlight;
