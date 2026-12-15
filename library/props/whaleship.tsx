// prop category=boat h=12
// Whaleship Essex (1820): three-masted wooden whaler about 12 m long (bow toward +z), honey-brown hull with a dark stripe along the side,
// cream square sails braced at an angle (they read from the side), bowsprit + two jibs, spanker on the mizzen, white whaleboats on davits
// (two per side), brick try-works on deck. Waterline y = 0, deck y = SHIP.deckY. A 12 m ship next to an 11.5 m whale.
// heel = roll (rad, + leans to starboard/-x... see rotation z), pitch, sink (metres down), hole 0..1 (smashed bow on the starboard +x side),
// boats = which davit boats hang [port fwd, port aft, stbd fwd, stbd aft], lower 0..1 lowers the starboard-fwd boat (index 0) to the water,
// brace = yard angle, sails 0..1 (furl), crew = sailors on deck (scaled toys), t = time for crew idle. Named export SHIP has handy points.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Ball, Pill, mat, darken, Toy, SAILORS, Person } from "./_kit";
import Whaleboat from "./_prop_whaleboat";
type P3 = [number, number, number];
const L = 12, HB = 1.65;
const hb = (u: number) => HB * (u < 0.38 ? 0.62 + 0.38 * Math.sin((u / 0.38) * Math.PI / 2) : Math.sqrt(Math.max(0, 1 - ((u - 0.38) / 0.62) ** 2.2)));
const top = (u: number) => 1.62 + 0.42 * (2 * u - 1) ** 2 * (u > 0.5 ? 1.1 : 0.7);
const bot = (u: number) => -1.05 + 0.9 * Math.max(0, (u - 0.82) / 0.18) ** 2 + 0.2 * Math.max(0, (0.1 - u) / 0.1);
const uOf = (z: number) => z / L + 0.5;
const EXP = 0.5;
export const SHIP = { L, deckY: 1.25, bowZ: L / 2, sternZ: -L / 2, hb: (z: number) => hb(uOf(z)), railY: (z: number) => top(uOf(z)),
  /** point on the starboard (+x) hull surface at z and height y */
  side: (z: number, y: number, s: 1 | -1 = 1): P3 => { const u = uOf(z), T = top(u), Bt = bot(u), a = Math.asin(Math.min(1, Math.pow(Math.max(0, (T - y) / (T - Bt)), 1 / EXP))); return [s * hb(u) * Math.cos(a), y, z]; },
  masts: [3.2, 0.1, -3.1], mastH: [9.4, 10.4, 8.0] };
const shellGeo = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g;
  const NU = 56, NA = 22, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NU; i++) { const u = i / NU, z = (u - 0.5) * L, h = hb(u), T = top(u), Bt = bot(u);
    for (let j = 0; j <= NA; j++) { const a = Math.PI * j / NA; pos.push(h * Math.cos(a), T - (T - Bt) * Math.pow(Math.sin(a), EXP), z); } }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  // stern transom: fan from the centre of the first section
  const c0 = pos.length / 3; pos.push(0, (top(0) + bot(0)) / 2, -L / 2);
  for (let j = 0; j < NA; j++) idx.push(c0, j + 1, j);
  g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }; })();
/** band on the outside of the hull between two heights (absolute y0 < y1), or measured down from the rail top when fromTop */
const band = (y0: number, y1: number, fromTop = false, out = 1.01) => { const NU = 56, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NU; i++) { const u = 0.004 + 0.99 * i / NU, z = (u - 0.5) * L, h = hb(u), T = top(u), Bt = bot(u);
    for (const s of [1, -1]) for (const yy of [y0, y1]) { const y = fromTop ? T - yy : yy, a = Math.asin(Math.min(1, Math.pow(Math.max(0, (T - y) / (T - Bt)), 1 / EXP))); pos.push(s * (h * Math.cos(a) * out + 0.006), y, z); } }
  for (let i = 0; i < NU; i++) for (let s = 0; s < 2; s++) { const a = i * 4 + s * 2, b = a + 4; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const deckGeo = (() => { let g: THREE.ExtrudeGeometry | null = null; return () => { if (g) return g;
  const s = new THREE.Shape(), N = 40, k = 0.95; for (let i = 0; i <= N; i++) { const u = 0.005 + 0.985 * i / N, x = hb(u) * k, z = (u - 0.5) * L; i ? s.lineTo(x, -z) : s.moveTo(x, -z); }
  for (let i = N; i >= 0; i--) { const u = 0.005 + 0.985 * i / N; s.lineTo(-hb(u) * k, -(u - 0.5) * L); }
  g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 4 }); g.rotateX(-Math.PI / 2); return g; }; })();
/** bellied square sail, w x h, hanging below its yard (origin at the yard), belly toward +z */
const sailCache = new Map<string, THREE.BufferGeometry>();
const sailGeo = (w: number, h: number, belly = 0.1) => { const key = `${w}|${h}|${belly}`; if (sailCache.has(key)) return sailCache.get(key)!;
  const g = new THREE.PlaneGeometry(w, h, 10, 8), P = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), v = (y + h / 2) / h, xx = x * (1 + 0.12 * (1 - v)); P.setXYZ(i, xx, y - h / 2, belly * w * (1 - (2 * x / w) ** 2) * Math.sin(Math.PI * (0.15 + 0.85 * v))); }
  g.computeVertexNormals(); sailCache.set(key, g); return g; };
const triGeo = (a: P3, b: P3, c: P3) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return g; };
const quadGeo = (a: P3, b: P3, c: P3, d: P3) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
const ropeMat = new THREE.MeshStandardMaterial({ color: "#5a4636", roughness: 0.8 });
const Line: React.FC<{ a: P3; b: P3; r?: number }> = ({ a, b, r = 0.022 }) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
  return <mesh position={A.clone().add(B).multiplyScalar(0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())} material={ropeMat}><cylinderGeometry args={[r, r, d.length(), 32]} /></mesh>; };
const SAIL = "#f1e6cc", SPAR = "#6b4a30";
const Mast: React.FC<{ z: number; H: number; brace: number; sails: number; w: number }> = ({ z, H, brace, sails, w }) => {
  const y0 = SHIP.deckY, levels = [[0.44, 0.17, 1.0], [0.7, 0.46, 0.84], [0.9, 0.72, 0.64]];   // [yard, foot, width]
  return <group position={[0, y0, z]}>
    <mesh position={[0, H / 2, 0]} castShadow><cylinderGeometry args={[0.07, 0.13, H, 32]} />{mat(SPAR)}</mesh>
    <Box s={[0.7, 0.07, 0.55]} p={[0, H * 0.47, 0]} c={SPAR} />
    <group rotation={[0, brace, 0]}>
      {levels.map(([yy, ff, ww], i) => { const sw = w * ww, sh = (yy - ff) * H * sails;
        return <group key={i} position={[0, yy * H, 0.12]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.045, 0.045, sw + 0.5, 32]} />{mat(SPAR)}</mesh>
          {sails > 0.02 ? <mesh geometry={sailGeo(sw, sh)} position={[0, -0.04, 0.04]} castShadow receiveShadow><meshStandardMaterial color={SAIL} roughness={0.75} side={THREE.DoubleSide} /></mesh> : null}
        </group>; })}
    </group>
  </group>;
};
const Whaleship: React.FC<{ p?: P3; rotY?: number; s?: number; heel?: number; pitch?: number; sink?: number; hole?: number; boats?: boolean[]; lower?: number; brace?: number; sails?: number; crew?: number; t?: number; boatC?: string; hullC?: string; stripeC?: string; capC?: string; deckC?: string }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, heel = 0, pitch = 0, sink = 0, hole = 0, boats = [true, true, true, true], lower = 0, brace = 0.5, sails = 1, crew = 0, t = 0, boatC = "#f3efe6", hullC = "#c08a4c", stripeC = "#3b2d22", capC = "#8a5f36", deckC = "#d6b07a" }) => {
  const stripe = useMemo(() => band(0.82, 1.06), []), cap = useMemo(() => band(0, 0.07, true, 1.012), []), water = useMemo(() => band(-0.25, -0.02, false, 1.008), []);
  const [fz, mz, zz] = SHIP.masts, [fh, mh, zh] = SHIP.mastH, D = SHIP.deckY;
  const bsTip: P3 = [0, 3.0, L / 2 + 3.1];
  const jib1 = useMemo(() => triGeo([0, 2.75, L / 2 + 2.6], [0, D + fh * 0.86, fz + 0.1], [0, 2.35, L / 2 + 0.2]), []);
  const jib2 = useMemo(() => triGeo([0, 2.6, L / 2 + 1.5], [0, D + fh * 0.62, fz + 0.1], [0, 2.1, L / 2 - 0.4]), []);
  const spanker = useMemo(() => quadGeo([0, D + 0.9, zz - 0.15], [0, D + zh * 0.62, zz - 0.15], [0, D + zh * 0.5, zz - 2.7], [0, D + 0.8, zz - 3.0]), []);
  // davit boats: [x side, z]
  const davits: [1 | -1, number][] = [[1, 1.7], [1, -1.6], [-1, 1.7], [-1, -1.6]];
  const holeZ = 4.5, holeP = SHIP.side(holeZ, 0.55), dz = 0.05, n1 = SHIP.side(holeZ + dz, 0.55), slope = (n1[0] - holeP[0]) / dz, holeYaw = Math.atan2(1, -slope);
  return <group position={[p[0], p[1] - sink, p[2]]} rotation={new THREE.Euler(pitch, rotY, heel, "YXZ")} scale={s}>
    <mesh geometry={shellGeo()} castShadow receiveShadow><meshStandardMaterial color={hullC} roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={stripe}><meshStandardMaterial color={stripeC} roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={cap}><meshStandardMaterial color={capC} roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={water}><meshStandardMaterial color="#f1ece0" roughness={0.6} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={deckGeo()} position={[0, D - 0.04, 0]} receiveShadow>{mat(deckC)}</mesh>
    {/* try-works (brick furnace) and a hatch */}
    <Box s={[1.3, 0.75, 1.1]} p={[0, D + 0.4, 1.7]} c="#b86a50" />
    <mesh position={[0.35, D + 1.0, 1.55]} castShadow><cylinderGeometry args={[0.1, 0.12, 0.6, 32]} />{mat("#6b5246")}</mesh>
    <Box s={[1.0, 0.25, 1.0]} p={[0, D + 0.12, -1.6]} c="#9a6a3e" />
    <Box s={[1.5, 0.6, 1.4]} p={[0, D + 0.3, -5.0]} c="#b0804a" />
    {/* bowsprit, masts, yards and sails */}
    <mesh position={[0, 2.55, L / 2 + 1.3]} rotation={[Math.PI / 2 - 0.28, 0, 0]} castShadow><cylinderGeometry args={[0.06, 0.11, 3.8, 32]} />{mat(SPAR)}</mesh>
    <Mast z={fz} H={fh} brace={brace} sails={sails} w={4.2} />
    <Mast z={mz} H={mh} brace={brace} sails={sails} w={4.7} />
    <Mast z={zz} H={zh} brace={brace} sails={sails} w={3.5} />
    {sails > 0.02 ? <>
      <mesh geometry={jib1} castShadow><meshStandardMaterial color={SAIL} roughness={0.75} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={jib2} castShadow><meshStandardMaterial color={SAIL} roughness={0.75} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={spanker} castShadow><meshStandardMaterial color={SAIL} roughness={0.75} side={THREE.DoubleSide} /></mesh>
    </> : null}
    <Line a={[0, D + zh * 0.62, zz - 0.1]} b={[0, D + zh * 0.5, zz - 2.8]} r={0.04} />
    <Line a={[0, D + 0.8, zz - 0.1]} b={[0, D + 0.8, zz - 3.1]} r={0.045} />
    {/* rigging: stays and shrouds */}
    <Line a={[0, D + fh, fz]} b={bsTip} /><Line a={[0, D + mh, mz]} b={[0, D + fh * 0.5, fz]} /><Line a={[0, D + zh, zz]} b={[0, D + mh * 0.5, mz]} />
    {SHIP.masts.map((z, i) => [1, -1].map((sd) => [-0.6, 0.6].map((o) => <Line key={i + "s" + sd + o} a={[0, D + SHIP.mastH[i] * 0.47, z]} b={[sd * SHIP.hb(z + o - 0.9) * 0.98, SHIP.railY(z + o - 0.9), z + o - 0.9]} />)))}
    {/* whaleboats on davits */}
    {davits.map(([sd, z], i) => { if (!boats[i]) return null; const x = sd * (SHIP.hb(z) + 0.55), ry = SHIP.railY(z), lw = i === 0 ? lower : 0, y = (ry + 0.75) * (1 - lw) + 0.02 * lw;
      return <group key={"d" + i}>
        {[-1.25, 1.25].map((o) => <group key={o}>
          <Line a={[sd * SHIP.hb(z + o) * 0.95, ry - 0.2, z + o]} b={[sd * SHIP.hb(z + o) * 0.98, ry + 1.4, z + o]} r={0.05} />
          <Line a={[sd * SHIP.hb(z + o) * 0.98, ry + 1.4, z + o]} b={[x, ry + 1.5, z + o]} r={0.05} />
          <Line a={[x, ry + 1.5, z + o]} b={[x, y + 0.45, z + o]} r={0.018} />
        </group>)}
        <Whaleboat p={[x, y, z]} s={0.62} c={boatC} steerOar={false} />
      </group>; })}
    {/* smashed bow (starboard): dark jagged hole with planks bent inward */}
    {hole > 0 ? <group position={holeP} rotation={[0, holeYaw, 0]}>
      <mesh position={[0, 0, 0.03]} scale={[hole, hole * 0.75, 1]}><circleGeometry args={[0.62, 48]} /><meshStandardMaterial color="#2a1e16" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = i / 7 * Math.PI * 2 + 0.3, r = 0.6 * hole; return <Box key={i} s={[0.12, 0.42 * hole, 0.05]} p={[Math.cos(a) * r, Math.sin(a) * r * 0.75, -0.05]} r={[0.9 * hole, 0, a + Math.PI / 2]} c={i % 2 ? "#a8743e" : "#c08a4c"} />; })}
    </group> : null}
    {/* small sailors on deck */}
    {Array.from({ length: crew }, (_, i) => { const z = [-3.9, 2.6, -0.9, 4.5, -2.3][i % 5], x = [0.8, -0.7, 0.6, 0.3, -0.9][i % 5], sp = SAILORS[i % SAILORS.length];
      return <group key={"c" + i} position={[x, D + 0.02, z]} scale={0.48} rotation={[0, i % 2 ? 1.2 : -1.6, 0]}><Toy spec={sp.spec} pose={{ armR: i === 1 ? 2.4 + 0.2 * Math.sin(t * 3) : 0.2, head: 0.3 * Math.sin(t + i) }} /></group>; })}
  </group>;
};
export default Whaleship;
