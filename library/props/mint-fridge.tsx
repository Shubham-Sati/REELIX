// prop category=furniture h=1.75
// Rounded pale-mint fridge, 0.75 wide, 1.75 tall, 0.7 deep. Faces +z, stands on y = 0. One tall cream-lined door, hinge on the +x front edge
// (open 0..1 = 0..112 deg), two glass shelves (SHELF_Y), bar handle (handleAt(open) = its world-free local point).
// Back (-z): thick zigzag condenser pipe (heat 0..1 lights it from the bottom up), round dark compressor low down.
// club: a small arched back door instead of the compressor, coils above it (exit 0..1 opens it, orange light inside). Children = things inside.
import React from "react";
import * as THREE from "three";
import { Ball, Box, COL, ContactShadow, Halo, haloTex, Pill, RoundGeo, curveOf, mixC, tubeGeo, zigzag, type P3 } from "./_kit";
export const FR = { W: 0.75, H: 1.75, D: 0.7, y0: 0.05, hz: 0.275, max: 1.95, shelf: [0.66, 1.19] as [number, number], floor: 0.25 };
const rr = (x0: number, y0: number, x1: number, y1: number, r: number, S: any = THREE.Shape) => { const s = new S(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
const ext = (s: THREE.Shape, d: number, z: number, bev = 0.014) => { const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 5, curveSegments: 20 }); g.translate(0, 0, z + bev); return g; };
const W2 = FR.W / 2, C = { x: W2 - 0.05, y0: 0.24, y1: FR.H - 0.055 };
const G = (() => { let q: any = null; return () => { if (q) return q;
  const body = rr(-W2, FR.y0, W2, FR.H, 0.1); body.holes.push(rr(-C.x, C.y0, C.x, C.y1, 0.06, THREE.Path));
  const lin = rr(-C.x - 0.001, C.y0 - 0.001, C.x + 0.001, C.y1 + 0.001, 0.06); lin.holes.push(rr(-C.x + 0.012, C.y0 + 0.012, C.x - 0.012, C.y1 - 0.012, 0.05, THREE.Path));
  const dh = FR.H - FR.y0 - 0.02;
  return (q = { body: ext(body, FR.hz + FR.D / 2, -FR.D / 2), back: ext(rr(-W2, FR.y0, W2, FR.H, 0.1), 0.07, -FR.D / 2 - 0.001), lin: ext(lin, FR.hz + FR.D / 2 - 0.06, -FR.D / 2 + 0.065, 0.004), linBack: new THREE.ShapeGeometry(rr(-C.x, C.y0, C.x, C.y1, 0.06)),
    door: ext(rr(-FR.W, 0, 0, dh, 0.1), 0.075, 0, 0.016), doorIn: ext(rr(-FR.W + 0.045, 0.05, -0.045, dh - 0.05, 0.07), 0.02, -0.012, 0.004), doorY: FR.y0 + 0.01, dh }); }; })();
/** Centre of the handle in the fridge's own frame, for a hand that pulls the door. */
export const handleAt = (open: number): P3 => { const a = open * FR.max, x = -0.685, z = 0.135; return [W2 + x * Math.cos(a) + z * Math.sin(a), 0.98, FR.hz - x * Math.sin(a) + z * Math.cos(a)]; };
const coil = (club: boolean) => { const z = -FR.D / 2 - 0.06, zz = club ? zigzag(0.255, -0.255, 0.86, 1.58, 7, z) : zigzag(0.255, -0.255, 0.56, 1.58, 9, z), e = zz[zz.length - 1];
  return curveOf([...(club ? [[0.3, 0.8, -FR.D / 2 + 0.03], [0.3, 0.84, z + 0.01]] : [[0.04, 0.3, z - 0.065], [0.05, 0.38, z - 0.06], [0.1, 0.425, z - 0.03], [0.17, 0.432, z], [0.255, 0.432, z], [0.3, 0.45, z], [0.319, 0.496, z], [0.3, 0.542, z]]) as P3[], ...zz, [e[0] - 0.05, e[1] + 0.02, z + 0.01], [e[0] - 0.06, e[1] + 0.05, z + 0.08]]); };
const COILS = (() => { const m: any = {}; return (club: boolean) => { const k = club ? "c" : "n"; if (!m[k]) { const c = coil(club); m[k] = { c, dim: tubeGeo(c, 0, 1, () => 0.024, 460, 20) }; } return m[k]; }; })();
const N = 460;
/** The soft-blue pipe from inside the fridge into the compressor. */
const SUCTION = (() => { let g: any = null; const z = -FR.D / 2; return () => g || (g = tubeGeo(curveOf([[-0.24, 0.44, z + 0.03], [-0.24, 0.438, z - 0.04], [-0.24, 0.37, z - 0.085], [-0.2, 0.28, z - 0.125], [-0.1, 0.26, z - 0.125]] as P3[]), 0, 1, () => 0.019, 60, 20)); })();
export const Coils: React.FC<{ club?: boolean; heat?: number; pulse?: number; o?: number }> = ({ club = false, heat = 0, pulse = 1 }) => { const { c, dim } = COILS(club), lit = React.useMemo(() => tubeGeo(c, 0, 1, () => 0.0255, N, 20), [c]), n = Math.round(Math.min(1, heat) * N); lit.setDrawRange(0, n * 120);
  const y0 = club ? 0.84 : 0.54, y = y0 + (1.6 - y0) * heat;
  return <group><mesh geometry={dim} castShadow receiveShadow><meshStandardMaterial color="#b3b5b2" roughness={0.45} /></mesh>
    {n > 0 ? <mesh geometry={lit}><meshStandardMaterial color="#ff7a22" emissive="#ff5a00" emissiveIntensity={0.55 * pulse} roughness={0.5} /></mesh> : null}
    {Array.from({ length: 7 }, (_, i) => <Pill key={i} r={0.0065} len={1.62 - y0 + 0.02} p={[(i - 3) * 0.085, (1.61 + y0) / 2, -FR.D / 2 - 0.032]} c={mixC("#d4d8d4", "#ffc08a", heat * 0.8)} />)}
    {heat > 0.02 ? <mesh position={[0, (y0 + y) / 2, -FR.D / 2 - 0.012]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.0, (y - y0) * 1.3 + 0.1]} /><meshBasicMaterial map={haloTex()} color="#ff9a48" transparent opacity={0.75 * Math.min(1, heat * 1.5) * pulse} depthWrite={false} /></mesh> : null}
    {heat > 0.02 ? <pointLight position={[0, (y0 + y) / 2, -FR.D / 2 - 0.5]} intensity={1.1 * heat * pulse} distance={2.2} decay={1.6} color="#ff9a4a" /> : null}</group>; };
const CAN = (() => { let g: any = null; return () => g || (g = new THREE.LatheGeometry(new THREE.CatmullRomCurve3([[0.0005, 0], [0.09, 0.002], [0.116, 0.018], [0.125, 0.05], [0.1255, 0.12], [0.125, 0.18], [0.114, 0.222], [0.082, 0.25], [0.04, 0.262], [0.0005, 0.265]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal").getPoints(60).map((v) => new THREE.Vector2(Math.max(0.0005, v.x), v.y)), 56)); })();
/** Sealed fridge compressor: a smooth dark-grey can with domed ends with a weld seam round its middle. 0.27 tall. */
export const Compressor: React.FC<{ p?: P3; s?: number; squash?: number }> = ({ p = [0, 0, 0], s = 1, squash = 0 }) => <group position={p} scale={[s * (1 + squash * 0.1), s * (1 - squash * 0.16), s * (1 + squash * 0.1)]}>
  <mesh geometry={CAN()} scale={[1.06, 1, 0.96]} castShadow receiveShadow><meshStandardMaterial color="#5d636b" roughness={0.4} /></mesh>
  <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.06, 0.96, 1]}><torusGeometry args={[0.1255, 0.0045, 16, 48]} /><meshStandardMaterial color="#71777f" roughness={0.45} /></mesh>
  <Box s={[0.06, 0.07, 0.03]} p={[0, 0.1, 0.118]} c="#474c53" round={0.3} /></group>;
/** Arched doorway on the club fridge's back. exit 0..1 = door open (swings out). */
const archShape = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; };
const ARCH = (() => { let q: any = null; return () => q || (q = { frame: ext(archShape(0.37, 0.64), 0.04, 0, 0.01), hole: new THREE.ShapeGeometry(archShape(0.28, 0.585), 32), door: (() => { const g = ext(archShape(0.28, 0.585), 0.03, 0, 0.007); g.translate(0.14, 0, 0); return g; })() }); })();
export const ClubDoor: React.FC<{ exit?: number }> = ({ exit = 0 }) => <group position={[0, FR.y0, -FR.D / 2]} rotation={[0, Math.PI, 0]}>
  <mesh geometry={ARCH().frame} castShadow receiveShadow><meshStandardMaterial color="#fbf1dc" roughness={0.6} /></mesh><mesh geometry={ARCH().hole} position={[0, 0.004, 0.042]}><meshBasicMaterial color="#ffc890" /></mesh>
  <group position={[-0.14, 0.004, 0.045]} rotation={[0, -exit * 1.9, 0]}><mesh geometry={ARCH().door} castShadow><meshStandardMaterial color="#8fbfae" roughness={0.5} /></mesh><Ball r={0.017} p={[0.235, 0.27, 0.042]} c="#e8c98a" /></group></group>;
const Fridge: React.FC<{ p?: P3; rotY?: number; s?: number; open?: number; heat?: number; pulse?: number; glow?: number; club?: boolean; exit?: number; squash?: number; doorO?: number; children?: React.ReactNode }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, open = 0, heat = 0, pulse = 1, glow = 0, club = false, exit = 0, squash = 0, doorO = 1, children }) => { const g = G(), mint = <meshStandardMaterial color={COL.mint} roughness={0.42} />, see = open > 0.005 || doorO < 1, z = -FR.D / 2;
  const cream = <meshStandardMaterial color={mixC("#fdf6e6", "#e6f4fb", glow * 0.8)} emissive={mixC("#fff3dc", "#cfeafa", glow)} emissiveIntensity={0.28 + 0.12 * glow} roughness={0.7} />;
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <ContactShadow r={0.62} k={0.75} p={[0, 0.006, 0]} />
    <mesh geometry={g.body} castShadow receiveShadow>{mint}</mesh><mesh geometry={g.back} castShadow receiveShadow>{mint}</mesh>
    {[-1, 1].flatMap((a) => [-1, 1].map((b) => <mesh key={a + "_" + b} position={[a * 0.28, 0.03, b * 0.24]}><cylinderGeometry args={[0.035, 0.028, 0.06, 32]} /><meshStandardMaterial color="#6d7479" roughness={0.6} /></mesh>))}
    {see ? <><mesh geometry={g.lin} receiveShadow>{cream}</mesh><mesh geometry={g.linBack} position={[0, 0, z + 0.068]} receiveShadow>{cream}</mesh>
      {FR.shelf.map((y) => <group key={y}><mesh position={[0, y - 0.01, -0.01]} receiveShadow><RoundGeo args={[2 * C.x - 0.02, 0.018, 0.5]} round={0.2} /><meshStandardMaterial color="#cfe8f4" roughness={0.2} transparent opacity={0.62} /></mesh><Box s={[2 * C.x - 0.02, 0.028, 0.02]} p={[0, y - 0.01, 0.245]} c="#ffffff" round={0.3} /></group>)}
      {glow > 0.01 ? <><pointLight position={[0, 1.3, 0.1]} intensity={1.5 * glow} distance={2.4} decay={1.4} color="#a9dcfa" /><Halo p={[0, 0.98, 0.2]} w={1.0} h={1.9} c="#bfe6fb" k={0.28 * glow} order={4} /></> : null}{children}</> : null}
    <group position={[W2, g.doorY, FR.hz]} rotation={[0, open * FR.max, 0]}>
      <mesh geometry={g.door} castShadow={doorO >= 1} receiveShadow renderOrder={doorO < 1 ? 8 : 0}><meshStandardMaterial color={COL.mint} roughness={0.42} transparent={doorO < 1} opacity={doorO} depthWrite={doorO >= 1} /></mesh>
      {doorO >= 1 && open > 0.005 ? <><mesh geometry={g.doorIn} receiveShadow>{cream}</mesh>{[0.36, 0.98].map((y) => <Box key={y} s={[0.6, 0.085, 0.09]} p={[-W2, y, -0.05]} c="#f4f9fb" round={0.3} />)}</> : null}
      {doorO > 0.4 ? <><Pill r={0.018} len={0.42} p={[-0.685, 0.92, 0.135]} c="#f4f1e6" />{[-1, 1].map((k) => <Pill key={k} r={0.013} len={0.05} p={[-0.685, 0.92 + k * 0.17, 0.1]} rot={[Math.PI / 2, 0, 0]} c="#f4f1e6" />)}</> : null}
    </group>
    <Coils club={club} heat={heat} pulse={pulse} />
    {club ? <ClubDoor exit={exit} /> : <><Box s={[0.44, 0.03, 0.25]} p={[0, 0.095, z - 0.1]} c="#c3c9c6" /><Compressor p={[0, 0.11, z - 0.125]} squash={squash} /><mesh position={[-0.24, 0.44, z - 0.004]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.034, 0.036, 0.016, 48]} /><meshStandardMaterial color="#eef4f0" roughness={0.5} /></mesh><mesh geometry={SUCTION()} castShadow><meshStandardMaterial color="#79bfe8" roughness={0.4} /></mesh></>}
  </group>; };
export default Fridge;
