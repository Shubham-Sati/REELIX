// prop category=landmark h=3.3
// Small grey toy Eiffel Tower: four curved lattice legs with base arches, two platforms, tapering shaft, top deck and spire.
// 3.3 units tall at s = 1 (1 unit = 100 m of the real 330 m tower), base 1.25 wide, centred on p, front +z.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box } from "./_kit";
type P3 = [number, number, number];
const GREY = "#8e959b", GREY_D = "#757c83";
const once = <T,>(f: () => T) => { let v: T | null = null; return () => v || (v = f()); };
// one corner leg (x, z > 0), mirrored for the others
const PROF: [number, number][] = [[0.62, 0], [0.47, 0.33], [0.35, 0.57], [0.27, 0.86], [0.2, 1.15], [0.135, 1.7], [0.085, 2.3], [0.05, 2.76]];
const legGeo = once(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(PROF.map(([r, y]) => new THREE.Vector3(r, y, r))), 60, 1, 10, false));
const legR = once(() => { const g = legGeo().clone(), P = g.attributes.position, N = g.attributes.normal, c = new THREE.CatmullRomCurve3(PROF.map(([r, y]) => new THREE.Vector3(r, y, r))), v = new THREE.Vector3();
  // taper: tube radius from 0.07 at the base to 0.02 at the top
  for (let i = 0; i < P.count; i++) { const k = Math.floor(i / 11) / 60, q = c.getPointAt(Math.min(1, k)); v.fromBufferAttribute(P, i).sub(q); const r = 0.07 - 0.05 * k; v.setLength(r); P.setXYZ(i, q.x + v.x, q.y + v.y, q.z + v.z); }
  g.computeVertexNormals(); void N; return g; });
const rAt = (y: number) => { for (let i = 1; i < PROF.length; i++) if (y <= PROF[i][1]) { const [r0, y0] = PROF[i - 1], [r1, y1] = PROF[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0.05; };
const M: React.FC = () => <meshStandardMaterial color={GREY} roughness={0.5} />;
const Rod: React.FC<{ a: P3; b: P3; r: number }> = ({ a, b, r }) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={q}><cylinderGeometry args={[r, r, A.distanceTo(B), 32]} /><M /></mesh>; };
export const EiffelTower: React.FC<{ p?: P3; rotY?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1 }) => {
  const brace = useMemo(() => { const out: [P3, P3][] = []; const lv = [0.05, 0.3, 0.57, 0.86, 1.15, 1.45, 1.75, 2.05, 2.4, 2.76];
    for (let i = 0; i < lv.length - 1; i++) { const y0 = lv[i], y1 = lv[i + 1], r0 = rAt(y0), r1 = rAt(y1);
      for (const [ax, az] of [[1, 0], [0, 1]] as const) for (const sg of [1, -1]) { // each face: an X
        const f = (r: number, t: number, y: number): P3 => ax ? [t * r, y, sg * r] : [sg * r, y, t * r];
        out.push([f(r0, -1, y0), f(r1, 1, y1)], [f(r0, 1, y0), f(r1, -1, y1)]); } } return out; }, []);
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    {[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => <mesh key={`${sx}${sz}`} geometry={legR()} scale={[sx, 1, sz]} castShadow><M /></mesh>)}
    {brace.map(([a, b], i) => <Rod key={i} a={a} b={b} r={0.011} />)}
    {/* base arches on each face */}
    {[0, 1, 2, 3].map((i) => <group key={"a" + i} rotation={[0, (i * Math.PI) / 2, 0]}><mesh position={[0, 0.0, 0.5]} scale={[1, 0.9, 1]}><torusGeometry args={[0.36, 0.028, 16, 48, Math.PI]} /><M /></mesh></group>)}
    {/* platforms */}
    <Box s={[0.86, 0.07, 0.86]} p={[0, 0.58, 0]} c={GREY_D} />
    <Box s={[0.5, 0.055, 0.5]} p={[0, 1.16, 0]} c={GREY_D} />
    <Box s={[0.16, 0.09, 0.16]} p={[0, 2.78, 0]} c={GREY_D} />
    <mesh position={[0, 2.98, 0]}><coneGeometry args={[0.05, 0.36, 32]} /><M /></mesh>
    <mesh position={[0, 3.24, 0]}><cylinderGeometry args={[0.008, 0.012, 0.14, 32]} /><M /></mesh>
  </group>;
};
const Default: React.FC<{ p?: P3; rotY?: number; s?: number }> = (q) => <EiffelTower {...q} />;
export default Default;
