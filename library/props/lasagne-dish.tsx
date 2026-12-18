// prop category=food h=0.95
// Lasagne in a white oblong dish (food units, 1 = 1 dm): layers of pasta, red and white sauce show above the low rim.
// frost / heat are fields over the top (x, z) -> 0..1: frost = thick pale-blue ice coat, heat = orange glow. `k` = cache key: change it whenever a field changes.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
type P3 = [number, number, number];
export type Field = (x: number, z: number) => number;
export const LAS = { w: 2.78, d: 1.92, r: 0.34, top: 0.95, dishW: 3.02, dishD: 2.16, cx: 1.08, cz: 0.66 };
const c01 = (x: number) => Math.max(0, Math.min(1, x));
const sm = (a: number, b: number, x: number) => { const k = c01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const C = (c: string) => new THREE.Color(c);
/** Point and outward normal on a rounded rectangle, by arc length; u 0 = middle of the back side. */
const per = (u: number, W: number, D: number, R: number): [number, number, number, number] => { const a = W - 2 * R, b = D - 2 * R, q = (Math.PI * R) / 2, T = 2 * a + 2 * b + 4 * q; let s = (((u % 1) + 1) % 1) * T;
  const X = W / 2, Z = D / 2, arc = (cx: number, cz: number, t0: number): [number, number, number, number] => { const t = t0 + s / R; return [cx + R * Math.cos(t), cz + R * Math.sin(t), Math.cos(t), Math.sin(t)]; };
  if (s < a / 2) return [s, -Z, 0, -1]; s -= a / 2; if (s < q) return arc(X - R, -Z + R, -Math.PI / 2); s -= q; if (s < b) return [X, -Z + R + s, 1, 0]; s -= b; if (s < q) return arc(X - R, Z - R, 0); s -= q;
  if (s < a) return [X - R - s, Z, 0, 1]; s -= a; if (s < q) return arc(-X + R, Z - R, Math.PI / 2); s -= q; if (s < b) return [-X, Z - R - s, -1, 0]; s -= b; if (s < q) return arc(-X + R, -Z + R, Math.PI); s -= q; return [-X + R + s, -Z, 0, -1]; };
/** Closed ring surface (u runs round, the first and last column share normals, so no seam). */
const ringGeo = (nu: number, nv: number, f: (u: number, v: number) => P3, col?: (u: number, v: number, p: P3) => number[]) => { const P: number[] = [], K: number[] = [], I: number[] = []; let n4 = 3;
  for (let i = 0; i < nu; i++) for (let j = 0; j <= nv; j++) { const p = f(i / nu, j / nv); P.push(...p); if (col) { const c = col(i / nu, j / nv, p); n4 = c.length; K.push(...c); } }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = ((i + 1) % nu) * (nv + 1) + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(K, n4)); g.setIndex(I); g.computeVertexNormals(); return g; };
const once = <T,>(f: () => T) => { let v: T | null = null; return () => v || (v = f()); };
const useG = (make: () => THREE.BufferGeometry, k: string) => { const g = useMemo(make, [k]); useEffect(() => () => g.dispose(), [g]); return g; };
const wob = (a: number) => Math.sin(a * 5 + 1) * 0.5 + Math.sin(a * 11 + 2.2) * 0.3 + Math.sin(a * 19) * 0.2;
const TAU = Math.PI * 2;

/* layers, bottom to top: [y0, y1, bulge, kind] */
const LAYERS: [number, number, number, "red" | "white" | "pasta"][] = [[0.08, 0.28, 0.01, "red"], [0.28, 0.36, 0.045, "pasta"], [0.36, 0.47, 0.02, "white"], [0.47, 0.55, 0.05, "pasta"], [0.55, 0.7, 0.02, "red"], [0.7, 0.78, 0.05, "pasta"], [0.78, 0.9, 0.0, "white"]];
const layerGeos = once(() => LAYERS.map(([y0, y1, b, k], i) => ringGeo(240, 14, (u, v) => { const [x, z, nx, nz] = per(u, LAS.w, LAS.d, LAS.r), t = (v - 0.5) * Math.PI, ruf = k === "pasta" ? 0.016 * Math.sin(u * TAU * 17 + i * 2) : 0, o = b * Math.cos(t) * (1 + (k === "pasta" ? 0.25 : 0.9) * wob(u * TAU + i)); return [x + nx * o, (y0 + y1) / 2 + ((y1 - y0) / 2 + 0.006) * Math.sin(t) + ruf, z + nz * o]; })));
const LC = { red: "#d9532f", white: "#fff3d8", pasta: "#f3cd7c" };

const bump = (x: number, z: number) => 0.022 * Math.sin(x * 4.1 + 1) * Math.cos(z * 5.2) + 0.014 * Math.sin(x * 9 + z * 7);
/** The top skin: flat bumpy middle, rounded edge, hangs `hang(u)` down the side. lift(x, z) = how far it stands proud. */
const skin = (lift: Field, hang: (u: number) => number, base: number, col?: (x: number, z: number, side: number) => number[]) => ringGeo(200, 44, (u, v) => { const [X, Z, nx, nz] = per(u, LAS.w, LAS.d, LAS.r), IN = 0.09, f0 = lift(X, Z);
  if (v <= 0.7) { const k = Math.pow(v / 0.7, 0.9), x = (X - nx * IN) * k, z = (Z - nz * IN) * k; return [x, base + bump(x, z) * (1 - sm(0.8, 1, k)) + lift(x, z), z]; }
  if (v <= 0.85) { const a = ((v - 0.7) / 0.15) * Math.PI / 2, R = IN + f0 + 0.03; return [X + nx * (-IN + R * Math.sin(a)), base + f0 - R * (1 - Math.cos(a)) * 0.9, Z + nz * (-IN + R * Math.sin(a))]; }
  const q = (v - 0.85) / 0.15, R = IN + f0 + 0.03, yb = base + f0 - R * 0.9, o = -IN + R; return q < 0.8 ? [X + nx * (o + 0.012 * Math.sin(q * 4)), yb - hang(u) * (q / 0.8), Z + nz * (o + 0.012 * Math.sin(q * 4))] : [X + nx * o * (1 - ((q - 0.8) / 0.2) * 1.6), yb - hang(u) - 0.02 * Math.sin(((q - 0.8) / 0.2) * Math.PI), Z + nz * o * (1 - ((q - 0.8) / 0.2) * 1.6)]; },
  col ? (u, v, p) => col(p[0], p[2], v > 0.8 ? 1 : 0) : undefined);
const cheeseHang = (u: number) => 0.03 + 0.06 * Math.max(0, wob(u * TAU * 2 + 1)), frostHang = (u: number) => 0.06 + 0.2 * Math.pow(0.5 + 0.5 * Math.sin(u * TAU * 13 + 2 * Math.sin(u * TAU * 5)), 1.6);

const CRUMBS = once(() => Array.from({ length: 46 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 46); return { x: Math.cos(a) * r * 1.32, z: Math.sin(a) * r * 0.88, s: 0.035 + 0.03 * ((i * 7) % 5) / 4, a: i * 1.7 }; }));
const crumbGeo = once(() => new THREE.SphereGeometry(1, 12, 8));
const Crumbs: React.FC<{ frost: Field }> = ({ frost }) => { const m = useMemo(() => { const q = new THREE.InstancedMesh(crumbGeo(), new THREE.MeshStandardMaterial({ color: "#f7fcff", roughness: 0.35, emissive: "#ffffff", emissiveIntensity: 0.08 }), 46); q.frustumCulled = false; return q; }, []);
  const o = new THREE.Object3D(); CRUMBS().forEach((c, i) => { const f = frost(c.x, c.z), k = sm(0.45, 0.9, f); o.position.set(c.x, LAS.top + bump(c.x, c.z) + 0.06 * f + 0.008, c.z); o.rotation.set(c.a, c.a * 2, 0); o.scale.set(c.s * k + 1e-4, c.s * 0.7 * k + 1e-4, c.s * 0.85 * k + 1e-4); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; return <primitive object={m} />; };

const dishGeo = once(() => { const prof = new THREE.CatmullRomCurve3([[-0.3, 0.02], [-0.16, 0], [-0.07, 0.07], [0, 0.26], [0.03, 0.33], [0.07, 0.37], [0.06, 0.41], [-0.01, 0.41], [-0.06, 0.36], [-0.09, 0.25], [-0.14, 0.08], [-0.3, 0.06]].map(([a, b]) => new THREE.Vector3(a, b, 0)), false, "centripetal").getPoints(50); return ringGeo(160, 50, (u, v) => { const [x, z, nx, nz] = per(u, LAS.dishW, LAS.dishD, 0.46), q = prof[Math.round(v * 50)]; return [x + nx * q.x, q.y, z + nz * q.x]; }); });
export const LasagneDish: React.FC<{ p?: P3; r?: P3; rotY?: number; s?: number; frost?: Field; heat?: Field; k?: string; cold?: number; children?: React.ReactNode }> = ({ p = [0, 0, 0], r, rotY = 0, s = 1, frost = () => 0, heat = () => 0, k = "0", cold = 0, children }) => {
  const fl: Field = (x, z) => 0.095 * frost(x, z) - 0.055, A = useMemo(() => ({ ch: C("#ffc94a"), br: C("#f0a236"), red: C("#e8663c"), hot: C("#ff8a2a"), ice: C("#cfeafb"), ice2: C("#f1faff"), gl: C("#ff7d1a") }), []);
  const ch = useG(() => skin(() => 0, cheeseHang, LAS.top, (x, z, side) => { const n = Math.sin(x * 6.1 + 0.6) * Math.cos(z * 7.3 + 1) + 0.5 * Math.sin(x * 12 - z * 9), q = A.ch.clone().lerp(A.br, 0.75 * sm(0.35, 0.8, n)).lerp(A.red, 0.85 * sm(0.5, 0.85, -n) * (1 - side)).lerp(A.hot, 0.8 * heat(x, z)); return [q.r, q.g, q.b]; }), "c" + k);
  const fr = useG(() => skin(fl, frostHang, LAS.top, (x, z, side) => { const n = 0.5 + 0.5 * Math.sin(x * 7 + 2 * Math.sin(z * 5)) * Math.cos(z * 8), q = A.ice.clone().lerp(A.ice2, side ? 0.25 : 0.25 + 0.65 * n); return [q.r, q.g, q.b]; }), "f" + k);
  const gl = useG(() => skin(() => 0.008, cheeseHang, LAS.top, (x, z) => [A.gl.r, A.gl.g, A.gl.b, 0.62 * heat(x, z)]), "g" + k);
  const tint = (c: string) => "#" + C(c).lerp(C("#d5ecfa"), cold * 0.35).getHexString();
  return <group position={p} rotation={r || [0, rotY, 0]} scale={s}>
    <mesh geometry={dishGeo()} castShadow receiveShadow><meshStandardMaterial color="#fdfdfb" roughness={0.22} side={THREE.DoubleSide} emissive="#ffffff" emissiveIntensity={0.05} /></mesh>
    <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[LAS.dishW - 0.6, LAS.dishD - 0.6]} /><meshStandardMaterial color="#fdfdfb" side={THREE.DoubleSide} /></mesh>
    {[-1, 1].map((q) => <mesh key={q} position={[q * (LAS.dishW / 2 + 0.09), 0.36, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.25, 1, 0.42]} castShadow receiveShadow><capsuleGeometry args={[0.13, 0.62, 12, 28]} /><meshStandardMaterial color="#fdfdfb" roughness={0.22} /></mesh>)}
    {layerGeos().map((g, i) => <mesh key={i} geometry={g} receiveShadow castShadow={i > 2}><meshStandardMaterial color={tint(LC[LAYERS[i][3]])} roughness={0.5} side={THREE.DoubleSide} /></mesh>)}
    <mesh geometry={ch} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.4} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={fr} receiveShadow><meshStandardMaterial vertexColors roughness={0.45} side={THREE.DoubleSide} emissive="#cfeaff" emissiveIntensity={0.1} /></mesh><Crumbs frost={frost} />
    <mesh geometry={gl} renderOrder={3}><meshBasicMaterial vertexColors transparent depthWrite={false} toneMapped={false} /></mesh>{children}</group>; };
export const topY = (x: number, z: number) => LAS.top + bump(x, z);
const Default: React.FC<{ p?: P3; rotY?: number; s?: number }> = (q) => <LasagneDish {...q} />;
export default Default;
