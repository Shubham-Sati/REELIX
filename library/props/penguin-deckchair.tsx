// prop category=animal h=2.3
// A small penguin on holiday: lies back on a striped deckchair under a parasol, sipping through a straw. Faces +z, its feet toward +z.
// sip 0..1 = head leans to the straw, lift 0..1 = one flipper pushes the sunglasses up onto its forehead, wig = a little foot wiggle.
import React, { useMemo } from "react";
import * as THREE from "three";
type P3 = [number, number, number];
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (a: number, b: number, x: number) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const once = <T,>(f: () => T) => { let v: T | null = null; return () => v || (v = f()); };
const M: React.FC<{ c: string; r?: number; e?: number; vc?: boolean; ds?: boolean }> = ({ c, r = 0.5, e = 0, vc, ds }) => <meshStandardMaterial color={c} roughness={r} vertexColors={vc} emissive={c} emissiveIntensity={e} side={ds ? THREE.DoubleSide : THREE.FrontSide} />;
const Bal: React.FC<{ r?: number; p?: P3; s?: P3; rot?: P3; c: string; rough?: number; e?: number }> = ({ r = 1, p = [0, 0, 0], s = [1, 1, 1], rot = [0, 0, 0], c, rough = 0.5, e = 0 }) => <mesh position={p} scale={[s[0] * r, s[1] * r, s[2] * r]} rotation={rot} castShadow receiveShadow><sphereGeometry args={[1, 40, 28]} /><M c={c} r={rough} e={e} /></mesh>;
const Rod: React.FC<{ a: P3; b: P3; r: number; c: string }> = ({ a, b, r, c }) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); return <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q} castShadow receiveShadow><capsuleGeometry args={[r, A.distanceTo(B), 10, 20]} /><M c={c} /></mesh>; };
const BLACK = new THREE.Color("#23272e"), WHITE = new THREE.Color("#fbf9f3");
/** Sphere-like surface painted black and white by direction (one smooth body, no stuck-on belly). */
const painted = (rad: (y: number) => number, sx: number, sy: number, sz: number, white: (d: THREE.Vector3) => number) => { const g = new THREE.SphereGeometry(1, 160, 120), P = g.attributes.position, K: number[] = [], d = new THREE.Vector3(), c = new THREE.Color(); for (let i = 0; i < P.count; i++) { d.fromBufferAttribute(P, i); c.copy(BLACK).lerp(WHITE, c01(white(d))); K.push(c.r, c.g, c.b); const k = rad(d.y); P.setXYZ(i, d.x * sx * k, d.y * sy, d.z * sz * k); } g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g; };
const bodyGeo = once(() => painted((y) => 1 + 0.1 * Math.sin((y - 0.2) * -2.2), 0.43, 0.62, 0.4, (d) => { const w = 0.72 * Math.sqrt(Math.max(0, 1 - (d.y + 0.08) ** 2 / 0.92)); return d.z > 0 ? sm(0.02, -0.02, Math.abs(d.x) - w) : 0; }));
const headGeo = once(() => painted(() => 1, 0.335, 0.325, 0.32, (d) => { if (d.z <= 0) return 0; const e = Math.hypot((Math.abs(d.x) - 0.36) / 0.4, (d.y - 0.05) / 0.5), j = Math.hypot(d.x / 0.5, (d.y + 0.45) / 0.36); return Math.max(sm(1.03, 0.97, e), sm(1.03, 0.97, j)); }));
const STR = ["#6fbcf0", "#fffdf6"];
/** Striped strip along a side curve (the canvas of the chair). */
const canvasGeo = once(() => { const cv = new THREE.CatmullRomCurve3([[1.62, -0.95], [1.5, -0.86], [1.02, -0.5], [0.6, -0.12], [0.42, 0.3], [0.46, 0.75], [0.5, 0.95]].map(([y, z]) => new THREE.Vector3(0, y, z)), false, "centripetal"), n = 70, m = 36, P: number[] = [], K: number[] = [], I: number[] = [], a = new THREE.Color(STR[0]), b = new THREE.Color(STR[1]);
  for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; for (let j = 0; j < m; j++) { const x0 = -0.56 + (1.12 * j) / m, x1 = -0.56 + (1.12 * (j + 1)) / m, c = Math.floor((j / m) * 6) % 2 ? b : a, q = P.length / 3; for (const [u, x] of [[u0, x0], [u1, x0], [u0, x1], [u1, x1]]) { const v = cv.getPointAt(u); P.push(x, v.y, v.z); K.push(c.r, c.g, c.b); } I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); g.setIndex(I); const N: number[] = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const u of [i / n, (i + 1) / n, i / n, (i + 1) / n]) { const t = cv.getTangentAt(u); N.push(0, t.z, -t.y); } g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); return g; });
const parasolGeo = once(() => { const g = new THREE.SphereGeometry(1, 128, 32, 0, Math.PI * 2, 0, 1.05).toNonIndexed(), P = g.attributes.position, K: number[] = [], a = new THREE.Color(STR[0]), b = new THREE.Color(STR[1]); for (let i = 0; i < P.count; i += 3) { const x = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, z = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3, c = Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * 8 + 1e-6) % 2 ? b : a; for (let q = 0; q < 3; q++) K.push(c.r, c.g, c.b); } g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); return g; });
const WOOD = "#e0b57f", FEET = "#f5a13c";
export const PenguinHoliday: React.FC<{ p?: P3; rotY?: number; s?: number; sip?: number; lift?: number; wig?: number; parasol?: boolean }> = ({ p = [0, 0, 0], rotY = 0, s = 1, sip = 0, lift = 0, wig = 0, parasol = true }) => { const foot = useMemo(() => [-1, 1], []);
  const BACK = -0.72, sh: P3 = [-0.4, 0.3, 0.06], reach = sm(0, 0.5, lift), rest = sm(0.45, 1, lift);
  // head: upright against the lean of the body, turned and bowed to the straw while it sips
  const hr: P3 = [0.5 + 0.14 * sip, 0.5 * sip, -0.05 * sip];
  // the flipper first reaches the outer rim of the sunglasses, then pushes them up and stays on them
  const rim = new THREE.Vector3(-0.3, 0.03, 0.3).applyEuler(new THREE.Euler(-0.78 * rest, 0, 0)).applyEuler(new THREE.Euler(...hr)).add(new THREE.Vector3(0, 0.7, 0.04)), arm = rim.sub(new THREE.Vector3(...sh)), far = arm.length();
  const fq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0, -0.3)).slerp(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), arm.clone().normalize()), reach), fl = 0.34 + (Math.max(0.28, far / 2 + 0.05) - 0.34) * reach;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {/* deckchair: two crossed wooden frames and one striped canvas */}
    <mesh geometry={canvasGeo()} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.8} side={THREE.DoubleSide} /></mesh>
    {[-0.62, 0.62].map((x) => <group key={x}><Rod a={[x, 0.06, 0.62]} b={[x, 1.66, -0.99]} r={0.045} c={WOOD} /><Rod a={[x * 0.99, 0.05, -0.72]} b={[x * 0.99, 0.52, 0.97]} r={0.042} c={WOOD} /><Rod a={[x, 0.86, -0.18]} b={[x, 0.86, 0.5]} r={0.05} c={WOOD} /><Rod a={[x, 0.84, 0.46]} b={[x, 0.4, 0.5]} r={0.035} c={WOOD} /></group>)}
    {[[1.66, -0.99], [0.52, 0.97], [0.06, 0.62], [0.05, -0.72]].map(([y, z], i) => <Rod key={i} a={[-0.62, y, z]} b={[0.62, y, z]} r={0.04} c={WOOD} />)}
    {/* cup in a holder on the arm rest, straw bent toward the beak */}
    <group position={[0.74, 0.9, 0.36]}><mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}><torusGeometry args={[0.135, 0.022, 16, 48]} /><M c={WOOD} /></mesh><mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.135, 0.1, 0.32, 40]} /><M c="#fffdf6" r={0.3} /></mesh><mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.1295, 0.1185, 0.13, 40]} /><M c="#6fbcf0" r={0.3} /></mesh><mesh position={[0, 0.282, 0]}><cylinderGeometry args={[0.12, 0.12, 0.01, 40]} /><M c="#ffd35c" r={0.2} /></mesh>
      <Rod a={[0.02, 0.1, 0]} b={[-0.08, 0.62, -0.1]} r={0.018} c="#ef6f5e" /><Rod a={[-0.08, 0.62, -0.1]} b={[-0.27, 0.7, -0.12]} r={0.018} c="#ef6f5e" /></group>
    {/* the penguin, lying back */}
    <group position={[0, 0.98, 0.02]} rotation={[BACK, 0, 0]}><mesh geometry={bodyGeo()} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.5} /></mesh>
      {foot.map((k) => <group key={k} position={[k * 0.2, -0.56, 0.12]} rotation={[0.72 + 0.16 * wig * (k > 0 ? 1 : -1), k * 0.28, 0]}><mesh position={[0, 0.0, 0.1]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.065, 0.2, 10, 24]} /><M c={FEET} /></mesh>
        <group position={[0, 0.06, 0.26]}>{[-0.5, 0, 0.5].map((a) => <Bal key={a} r={0.1} p={[Math.sin(a) * 0.13, 0.05 + Math.cos(a) * 0.1, 0]} s={[0.62, 1.35, 0.42]} rot={[0, 0, -a]} c={FEET} />)}<Bal r={0.11} p={[0, 0.02, 0]} s={[1.05, 0.9, 0.45]} c={FEET} /></group></group>)}
      {/* left flipper rests on the belly side; the right one reaches up to the glasses */}
      <group position={[0.4, 0.28, 0.08]} rotation={[0.5, 0, 0.32]}><Bal r={0.34} p={[0.02, -0.3, 0]} s={[0.24, 1, 0.5]} c="#23272e" /></group>
      <group position={sh} quaternion={fq}><Bal r={0.34} p={[-0.02 * (1 - reach), 0.04 - fl, 0]} s={[0.24, fl / 0.34, 0.5]} c="#23272e" /></group>
      <group position={[0, 0.7, 0.04]} rotation={hr}><mesh geometry={headGeo()} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.45} /></mesh>
        {[-1, 1].map((k) => <group key={k} position={[k * 0.12, 0.035, 0.287]} rotation={[0, k * 0.36, 0]}><Bal r={0.05} s={[0.9, 1.1, 0.45]} c="#1d1b1e" rough={0.2} /><Bal r={0.015} p={[0.014, 0.022, 0.022]} c="#ffffff" e={0.3} /></group>)}
        <mesh position={[0, -0.07, 0.36]} rotation={[Math.PI / 2 + 0.1, 0, 0]} scale={[1.15, 1, 0.8]} castShadow><coneGeometry args={[0.08, 0.2, 40]} /><M c={FEET} r={0.4} /></mesh>
        {/* sunglasses: pivot at the ears, so they slide up onto the forehead */}
        <group rotation={[-0.78 * rest, 0, 0]} scale={1 + 0.05 * rest}>{[-1, 1].map((k) => <group key={k} position={[k * 0.137, 0.04, 0.318]} rotation={[0, k * 0.36, 0]}><mesh rotation={[Math.PI / 2, 0, 0]} scale={[1.08, 1, 0.92]}><cylinderGeometry args={[0.118, 0.112, 0.035, 48]} /><M c="#2e6fb0" r={0.12} /></mesh><mesh position={[0, 0, 0.014]} scale={[1.08, 0.92, 1]}><torusGeometry args={[0.118, 0.021, 18, 56]} /><M c="#7cc8f6" r={0.25} /></mesh><mesh position={[-0.03, 0.035, 0.0185]} rotation={[0, 0, 0.7]}><capsuleGeometry args={[0.012, 0.05, 6, 14]} /><M c="#ffffff" e={0.5} /></mesh></group>)}
          <Rod a={[-0.03, 0.06, 0.352]} b={[0.03, 0.06, 0.352]} r={0.018} c="#7cc8f6" />{[-1, 1].map((k) => <Rod key={k} a={[k * 0.255, 0.06, 0.26]} b={[k * 0.335, 0.05, 0.02]} r={0.016} c="#7cc8f6" />)}</group></group></group>
    {parasol ? <group position={[-0.95, 0, -0.75]} rotation={[0.1, 0, -0.16]}><Rod a={[0, -0.1, 0]} b={[0, 2.75, 0]} r={0.045} c="#fffdf6" /><group position={[0, 1.75, 0]} scale={[1.45, 1.1, 1.45]}><mesh geometry={parasolGeo()} castShadow><meshStandardMaterial vertexColors roughness={0.7} side={THREE.DoubleSide} /></mesh></group><Bal r={0.075} p={[0, 2.88, 0]} c="#6fbcf0" /></group> : null}</group>; };
const Default: React.FC<{ p?: P3; rotY?: number; s?: number }> = (q) => <PenguinHoliday {...q} />;
export default Default;
