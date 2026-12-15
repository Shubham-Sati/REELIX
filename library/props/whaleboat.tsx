// prop category=boat h=0.65
// Nantucket whaleboat (about 1820): open double-ended cedar boat, 5.2 m long at s=1 (bow toward +z), pointed at both ends with raised
// ends, five thwarts (benches), oars on alternate sides, a steering oar trailing from the stern, optional mast + small sail.
// Waterline y = 0, gunwale y ~0.48 (ends ~0.64), thwart tops y = BOAT.seatY. Seat a Toy on thwart z with its group at y = seatY + 0.09 - legH.
// c = hull colour (pale cedar; white for boats hanging on a ship), oars = number of rowing oars (0..5), row = stroke phase (radians),
// steer = steering-oar swing, sail 0..1 raises a small cream lug sail, low = extra depth in the water (heavy boat), roll/pitch in radians.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Pill, mat, darken } from "./_kit";
type P3 = [number, number, number];
export const BOAT = { L: 5.2, seatY: 0.16, floorY: -0.16, thwarts: [1.75, 0.95, 0.15, -0.65, -1.45], hb: (u: number) => 0.66 * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.72) };
const top = (u: number) => 0.48 + 0.16 * (2 * u - 1) ** 2;
const bot = (u: number) => -0.32 + 0.24 * (2 * u - 1) ** 4;
const uOf = (z: number) => z / BOAT.L + 0.5;
/** hull shell: sections from port gunwale down to the keel and up to starboard */
const hullGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g;
  const NU = 44, NA = 18, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NU; i++) { const u = i / NU, z = (u - 0.5) * BOAT.L, hb = BOAT.hb(u), T = top(u), Bt = bot(u);
    for (let j = 0; j <= NA; j++) { const a = Math.PI * j / NA; pos.push(hb * Math.cos(a), T - (T - Bt) * Math.pow(Math.sin(a), 0.6), z); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }; })();
/** band along the outside of the hull between heights below the gunwale (d0..d1 metres under the top) */
const bandGeo = (d0: number, d1: number, out = 1.012) => { const NU = 44, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NU; i++) { const u = 0.02 + 0.96 * i / NU, z = (u - 0.5) * BOAT.L, hb = BOAT.hb(u), T = top(u), Bt = bot(u);
    for (const s of [1, -1]) for (const d of [d0, d1]) { const y = T - d, a = Math.asin(Math.min(1, Math.pow(Math.max(0, (T - y) / (T - Bt)), 1 / 0.6))); pos.push(s * hb * Math.cos(a) * out + s * 0.004, y, z); } }
  for (let i = 0; i < NU; i++) for (let s = 0; s < 2; s++) { const a = i * 4 + s * 2, b = a + 4; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const floorGeo = (() => { let g: THREE.ShapeGeometry | null = null; return () => { if (g) return g;
  const s = new THREE.Shape(), N = 24; for (let i = 0; i <= N; i++) { const u = 0.12 + 0.76 * i / N; const x = BOAT.hb(u) * 0.62, z = (u - 0.5) * BOAT.L; i ? s.lineTo(x, -z) : s.moveTo(x, -z); }
  for (let i = N; i >= 0; i--) { const u = 0.12 + 0.76 * i / N; s.lineTo(-BOAT.hb(u) * 0.62, -(u - 0.5) * BOAT.L); }
  g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; }; })();
/** an oar from the oarlock: sweep = yaw angle (+ toward the bow), elev = up/down angle (negative = blade down) */
const Oar: React.FC<{ lock: P3; side: 1 | -1; sweep: number; elev: number; len?: number; inb?: number; c: string }> = ({ lock, side, sweep, elev, len = 2.5, inb = 0.75, c }) => {
  const d = new THREE.Vector3(side * Math.cos(elev) * Math.cos(sweep), Math.sin(elev), Math.cos(elev) * Math.sin(sweep));
  const L = new THREE.Vector3(...lock), A = L.clone().addScaledVector(d, -inb), Bp = L.clone().addScaledVector(d, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const mid = A.clone().add(Bp).multiplyScalar(0.5), bl = L.clone().addScaledVector(d, len - 0.35);
  return <group>
    <mesh position={mid} quaternion={q} castShadow><cylinderGeometry args={[0.028, 0.028, len + inb, 32]} />{mat(c)}</mesh>
    <mesh position={bl} quaternion={q} scale={[1, 1, 0.25]} castShadow><capsuleGeometry args={[0.09, 0.5, 6, 12]} />{mat(c)}</mesh>
  </group>;
};
const Whaleboat: React.FC<{ p?: P3; rotY?: number; s?: number; c?: string; oars?: number; row?: number; steer?: number; sail?: number; low?: number; roll?: number; pitch?: number; inner?: string; children?: React.ReactNode; steerOar?: boolean }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, c = "#dcc29a", oars = 0, row = 0, steer = 0, sail = 0, low = 0, roll = 0, pitch = 0, inner, children, steerOar = true }) => {
  const band = useMemo(() => bandGeo(0, 0.07), []);
  const stripe = useMemo(() => bandGeo(0.13, 0.17, 1.014), []);
  const wood = darken(c, 0.78), seat = darken(c, 0.88);
  return <group position={[p[0], p[1] - low, p[2]]} rotation={new THREE.Euler(pitch, rotY, roll, "YXZ")} scale={s}>
    <mesh geometry={hullGeo()} castShadow receiveShadow><meshStandardMaterial color={c} roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={band} castShadow><meshStandardMaterial color={wood} roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={stripe}><meshStandardMaterial color={darken(c, 0.6)} roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={floorGeo()} position={[0, BOAT.floorY, 0]} receiveShadow>{mat(inner || darken(c, 0.9))}</mesh>
    {BOAT.thwarts.map((z) => { const w = 2 * BOAT.hb(uOf(z)) * 0.96; return <Box key={z} s={[w, 0.05, 0.22]} p={[0, BOAT.seatY - 0.025, z]} c={seat} />; })}
    {/* stem and stern posts */}
    {[1, -1].map((e) => <Pill key={e} r={0.035} len={0.25} p={[0, top(e > 0 ? 1 : 0) + 0.05, e * BOAT.L * 0.5 - e * 0.04]} c={wood} />)}
    {Array.from({ length: Math.min(5, oars) }, (_, i) => { const z = BOAT.thwarts[i], side = (i % 2 ? -1 : 1) as 1 | -1, u = uOf(z);
      const ph = row - i * 0.15, sweep = -0.42 * Math.cos(ph), elev = -0.3 + 0.13 * Math.sin(ph);
      return <Oar key={i} lock={[side * BOAT.hb(u) * 0.98, top(u) + 0.03, z - 0.05]} side={side} sweep={sweep} elev={elev} c={darken(c, 0.82)} />; })}
    {steerOar ? <group position={[0, top(0) + 0.02, -BOAT.L / 2 + 0.05]} rotation={[0, Math.PI + steer * 0.3, 0]}>
      <mesh position={[0, -0.38, 1.6]} rotation={[Math.PI / 2 + 0.27, 0, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 3.6, 32]} />{mat(darken(c, 0.8))}</mesh>
      <mesh position={[0, -0.82, 3.25]} rotation={[Math.PI / 2 + 0.27, 0, 0]} scale={[1, 1, 0.25]}><capsuleGeometry args={[0.1, 0.5, 6, 12]} />{mat(darken(c, 0.8))}</mesh>
    </group> : null}
    {sail > 0 ? <group position={[0, 0, 1.3]}>
      <mesh position={[0, BOAT.seatY + 1.3 * sail, 0]} castShadow><cylinderGeometry args={[0.035, 0.04, 2.7 * sail, 32]} />{mat(wood)}</mesh>
      <mesh position={[0, BOAT.seatY + 1.45 * sail, -0.55]} scale={[1, sail, 1]} rotation={[0, Math.PI / 2 - 0.25, 0]} castShadow>
        <planeGeometry args={[1.05, 1.9]} /><meshStandardMaterial color="#f1e6cc" roughness={0.7} side={THREE.DoubleSide} /></mesh>
    </group> : null}
    {children}
  </group>;
};
export default Whaleboat;
