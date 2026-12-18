// prop category=clothes h=0.42
// Bike helmet that copies a woodpecker's head: glossy black shell, one white side stripe, coral-red swept-back crest fin, short dark grey beak visor, chin strap.
// Origin = the wearer's head centre, +z = front, sized for the kit's Toy head (put it in Person onHead). k 0 = plain grey bike helmet, 1 = woodpecker helmet.
// half "L" | "R" = only that half (cut face showing shell, gap, lining); sponge 0..1 = the holey layer slid into the far half.
import React, { useMemo } from "react";
import * as THREE from "three";
import { C, Sweep, clamp01, mat, rng, soft, type P3 } from "./_kit";
import { loftXY, prof } from "./_bird";
import { Dimples } from "./_world";
const PI = Math.PI, R0: P3 = [0.16, 0.186, 0.172], N_TH = 30;
/** How far down the helmet reaches at azimuth az (0 = front). */
const thMax = (az: number) => (58 + 43 * Math.pow((1 - Math.cos(az)) / 2, 0.85)) * PI / 180;
const at = (az: number, th: number, d: number): P3 => [(R0[0] + d) * Math.sin(th) * Math.sin(az), (R0[1] + d) * Math.cos(th), (R0[2] + d) * Math.sin(th) * Math.cos(az)];
function dome(d0: number, d1: number, a0: number, a1: number, shrink = 0) {
  const P: number[] = [], U: number[] = [], I: number[] = [], M = Math.round(96 * (a1 - a0) / (PI * 2)), rows: ((az: number) => [number, number])[] = [], dm = (d0 + d1) / 2, dh = (d1 - d0) / 2;
  for (let i = 0; i <= N_TH; i++) rows.push((az) => [(thMax(az) - shrink) * (i / N_TH), d1]); for (let i = 1; i < 8; i++) rows.push((az) => [thMax(az) - shrink + Math.sin(PI * i / 8) * dh / 0.19, dm + dh * Math.cos(PI * i / 8)]); for (let i = N_TH; i >= 0; i--) rows.push((az) => [(thMax(az) - shrink) * (i / N_TH), d0]);
  const W = rows.length; for (let j = 0; j <= M; j++) { const az = a0 + (a1 - a0) * (j / M); rows.forEach((f) => { const [th, d] = f(az); P.push(...at(az, th, d)); U.push((az + PI) / (PI * 2), 1 - th / PI); }); }
  for (let j = 0; j < M; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
  if (a1 - a0 > 6.2) { const N = g.attributes.normal; for (let i = 0; i < W; i++) { const p = i, q = M * W + i, v = new THREE.Vector3(N.getX(p) + N.getX(q), N.getY(p) + N.getY(q), N.getZ(p) + N.getZ(q)).normalize(); N.setXYZ(p, v.x, v.y, v.z); N.setXYZ(q, v.x, v.y, v.z); } }
  return g; }
/** The flat cut face of a layer in the plane x = 0: from the front rim over the top to the back rim. */
function cutFace(d0: number, d1: number, shrink = 0) { const P: number[] = [], I: number[] = [], n = 80, tf = thMax(0) - shrink, tb = thMax(PI) - shrink; for (let i = 0; i <= n; i++) { const t = tf + (-tb - tf) * (i / n), az = t >= 0 ? 0 : PI, th = Math.abs(t); for (const d of [d0, d1]) { const q = at(az, th, d); P.push(0, q[1], q[2]); } } for (let i = 0; i < n; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
const once = <T,>(f: () => T) => { let v: T | undefined; return () => v ?? (v = f()); };
const A = { lin: [0, 0.01], sp: [0.01, 0.036], sh: [0.036, 0.05] } as const, SPAN = { full: [-PI, PI], R: [0, PI], L: [-PI, 0] } as const;   // R = the half with x > 0
const cache = new Map<string, THREE.BufferGeometry>(); const geo = (k: string, f: () => THREE.BufferGeometry) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k)!; };
const shellTex = once(() => { const cv = document.createElement("canvas"); cv.width = 2048; cv.height = 1024; const g = cv.getContext("2d")!, X = (az: number) => (az + PI) / (PI * 2) * 2048, Y = (d: number) => d / 180 * 1024; g.fillStyle = soft("#24262c"); g.fillRect(0, 0, 2048, 1024);
  for (const s of [1, -1]) { const up: [number, number][] = [], dn: [number, number][] = []; for (let i = 0; i <= 40; i++) { const u = i / 40, az = s * (0.42 + u * 2.45), mid = 52 + u * 30, w = 8.5 * Math.pow(Math.sin(PI * Math.min(1, u * 0.9 + 0.1)), 0.55); up.push([X(az), Y(mid - w)]); dn.unshift([X(az), Y(mid + w)]); }
    g.fillStyle = soft("#fdfaf1"); g.beginPath(); [...up, ...dn].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
const CR: { p: [number, number][]; n: [number, number][]; z: [number, number][] }[] = [
  { p: [[0.185, 0.115], [0.12, 0.205], [-0.02, 0.268], [-0.17, 0.318], [-0.345, 0.37]], n: [[0, 0.012], [0.3, 0.04], [0.55, 0.07], [0.8, 0.045], [1, 0.003]], z: [[0, 0.012], [0.3, 0.026], [0.55, 0.026], [0.8, 0.015], [1, 0.003]] },
  { p: [[0.02, 0.21], [-0.1, 0.235], [-0.21, 0.245], [-0.32, 0.245]], n: [[0, 0.03], [0.4, 0.055], [0.7, 0.036], [1, 0.003]], z: [[0, 0.02], [0.4, 0.026], [0.7, 0.015], [1, 0.003]] },
  { p: [[-0.08, 0.17], [-0.17, 0.165], [-0.24, 0.145], [-0.29, 0.115]], n: [[0, 0.03], [0.4, 0.045], [0.7, 0.028], [1, 0.003]], z: [[0, 0.02], [0.4, 0.025], [0.7, 0.014], [1, 0.003]] }];
const crestG = once(() => CR.map((q) => loftXY(q.p, prof(q.n, 0.08), prof(q.z, 0.08), { n: 44, m: 28 })));
const visorG = once(() => loftXY([[0.185, 0.128], [0.27, 0.122], [0.385, 0.096]], prof([[0, 0.034], [0.5, 0.024], [1, 0.006]], 0.02, 0.04), prof([[0, 0.092], [0.45, 0.056], [1, 0.014]], 0.02, 0.05), { n: 44, m: 32 }));
const strapPts = (s: number): THREE.Vector3[] => [[0.183, 0.0, -0.01], [0.163, -0.07, 0.02], [0.11, -0.15, 0.06], [0.045, -0.178, 0.085], [0, -0.182, 0.09]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z));
const spongeDots = once(() => { const r = rng(9), face: number[][] = [], out: number[][] = [], tf = thMax(0) - 0.03, tb = thMax(PI) - 0.03; for (let t = tf - 0.03; t > -tb + 0.03; t -= 0.085) { const q = at(t >= 0 ? 0 : PI, Math.abs(t), 0.0165 + r() * 0.013); face.push([0.001, q[1], q[2], 1, 0, 0, 0.0055 + r() * 0.0045]); }
  for (let i = 0; i < 130; i++) { const az = -0.12 - r() * (PI - 0.24), th = 0.1 + r() * (thMax(az) - 0.22), q = at(az, th, 0.0362), n = at(az, th, 0.2); out.push([...q, n[0], n[1], n[2], 0.008 + r() * 0.006]); } return { face, out }; });
/** The curved layer of holey bone for the LEFT half (x < 0), its cut face at x = 0. */
export const SpongeLayer: React.FC = () => { const d = spongeDots(); return <group><mesh geometry={geo("spL", () => dome(A.sp[0] + 0.001, A.sp[1] - 0.001, -PI, 0, 0.03))} castShadow receiveShadow><meshStandardMaterial color={C.sponge} roughness={0.75} side={THREE.DoubleSide} /></mesh>
  <mesh geometry={geo("spF", () => cutFace(A.sp[0], A.sp[1], 0.03))}><meshStandardMaterial color={C.sponge} roughness={0.75} side={THREE.DoubleSide} /></mesh><Dimples list={d.face} /><Dimples list={d.out} /></group>; };
const Helmet: React.FC<{ k?: number; half?: "full" | "L" | "R"; strap?: boolean; crest?: number; crestX?: number; p?: P3; rotY?: number; s?: number; children?: React.ReactNode }> = ({ k = 1, half = "full", strap = true, crest = k, crestX = 0, p = [0, 0, 0], rotY = 0, s = 1, children }) => {
  const [a0, a1] = SPAN[half], side = half === "full" ? THREE.FrontSide : THREE.DoubleSide, K = clamp01(k), B = new THREE.Color("#c3c8ce").lerp(new THREE.Color("#ffffff"), K);
  const body = useMemo(() => ({ sh: geo("sh" + half, () => dome(A.sh[0], A.sh[1], a0, a1)), li: geo("li" + half, () => dome(A.lin[0], A.lin[1], a0, a1, 0.02)) }), [half]);
  const cr = Math.max(0.001, crest), part = half === "R" ? 0 : 1;   // crest, visor: drawn with the L half (a cut helmet keeps them whole)
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={body.sh} castShadow receiveShadow><meshPhysicalMaterial key={K > 0.5 ? "b" : "g"} map={K > 0.5 ? shellTex() : null} color={K > 0.5 ? "#ffffff" : B} roughness={0.22} clearcoat={0.7} clearcoatRoughness={0.15} side={side} /></mesh>
    <mesh geometry={body.li} receiveShadow><meshStandardMaterial color="#e9ecef" roughness={0.9} side={side} /></mesh>
    {half !== "full" ? <><mesh geometry={geo("shF", () => cutFace(A.sh[0], A.sh[1]))}><meshStandardMaterial color="#4b4f59" roughness={0.6} side={THREE.DoubleSide} /></mesh><mesh geometry={geo("liF", () => cutFace(A.lin[0], A.lin[1], 0.02))}><meshStandardMaterial color="#cfd5db" roughness={0.8} side={THREE.DoubleSide} /></mesh></> : null}
    {part ? <group rotation={[0, -PI / 2, 0]}>
      {crest > 0.01 ? <group position={[0.1, 0.16, -crestX]} scale={[cr, cr, Math.min(1, cr * 1.3)]}><group position={[-0.1, -0.16, 0]}>{crestG().map((g, i) => <mesh key={i} geometry={g} castShadow receiveShadow><meshPhysicalMaterial color={C.red} roughness={0.3} clearcoat={0.6} side={THREE.DoubleSide} /></mesh>)}</group></group> : null}
      {K > 0.02 ? <group position={[0.18, 0.125, 0]} scale={[K, 1, 1]}><mesh position={[-0.18, -0.125, 0]} geometry={visorG()} castShadow receiveShadow><meshPhysicalMaterial color="#5a5e68" roughness={0.35} clearcoat={0.4} /></mesh></group> : null}</group> : null}
    {strap && half === "full" ? [1, -1].map((q) => <Sweep key={q} pts={strapPts(q)} r={() => 0.0085} c="#4a4d55" />) : null}
    {children}
  </group>; };
/** The helmet worn on a Toy head: tipped back a little so the brows and face stay clear (Person onHead). */
export const Worn: React.FC<{ k?: number }> = ({ k = 1 }) => <group position={[0, 0.02, -0.004]} rotation={[-0.14, 0, 0]}><Helmet k={k} /></group>;
export default Helmet;
export { mat };
