// prop category=vehicle h=2.7
// The 1903 Wright Flyer at real size (metres): two long flat cream muslin wings (12.3 m span) on honey spruce struts with silver wires,
// twin elevator in front on outriggers, twin rudder behind, two wooden pusher propellers turning opposite ways, driven by two bike chains
// from a small grey engine on the lower wing right of the pilot, two wooden skids, no wheels, no seat. Front = +z; pilot spot on its left (+x).
// pa = propeller angle (rad), blur 0..1 (fast spin: blades fade into a disc), chain [a, b] 0..1 glow of the two chains, ripple 0..1 muslin
// flutter in wind (t-driven), shake 0..1 engine shake, dim 0..1 darkens everything but the engine/chain/propeller path (diagram read),
// topOp < 1 makes the upper wing see-through (cutaway view down onto the engine). noProp 1/2 hides the left (+x) / right propeller (wrecks).
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, Ball, Rod, Tube, mat, glowMat, FLY, PAL, P3 } from "./_kit";

const dk = (c: string, d: number) => d > 0 ? "#" + new THREE.Color(c).lerp(new THREE.Color("#9aa3ad"), d * 0.45).getHexString() : c;

/** A cambered muslin surface (span along x, chord along z), flutter = ripple. */
const Surface: React.FC<{ w: number; d: number; p: P3; c: string; t: number; ripple: number; camber?: number; vertical?: boolean; op?: number }> = ({ w, d, p, c, t, ripple, camber = 0.06, vertical = false, op = 1 }) => {
  const g = useMemo(() => new THREE.PlaneGeometry(w, d, Math.max(4, Math.round(w * 2)), 6), [w, d]);
  const P = g.attributes.position as THREE.BufferAttribute, base = useMemo(() => Float32Array.from(P.array as Float32Array), [g]);
  for (let i = 0; i < P.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1], u = (y + d / 2) / d;
    P.setZ(i, camber * Math.sin(Math.PI * u) + ripple * 0.035 * Math.sin(x * 2.6 + t * 15 + y * 3) * (0.4 + 0.6 * (1 - u)));
  }
  P.needsUpdate = true; g.computeVertexNormals();
  return <mesh geometry={g} position={p} rotation={vertical ? [0, Math.PI / 2, 0] : [-Math.PI / 2, 0, 0]} castShadow={op > 0.9} receiveShadow>
    <meshStandardMaterial color={c} roughness={0.75} side={THREE.DoubleSide} emissive={c} emissiveIntensity={0.22} transparent={op < 1} opacity={op} depthWrite={op >= 1} /></mesh>;
};

const Propeller: React.FC<{ p: P3; a: number; blur: number; c: string }> = ({ p, a, blur, c }) => <group position={p}>
  <group rotation={[0, 0, a]}>
    {[1, -1].map((s) => <group key={s} rotation={[0, s * 0.35, 0]}>
      <mesh position={[0, s * FLY.propR * 0.5, 0]} scale={[1, 1, 0.3]} castShadow><capsuleGeometry args={[0.075, FLY.propR * 0.85, 6, 14]} />
        <meshStandardMaterial color={c} roughness={0.5} transparent={blur > 0.02} opacity={1 - 0.75 * blur} /></mesh></group>)}
    <Ball r={0.09} c="#8a6a40" />
  </group>
  {blur > 0.02 ? <mesh rotation={[0, 0, 0]}><circleGeometry args={[FLY.propR, 48]} /><meshBasicMaterial color="#e8cf9e" transparent opacity={0.42 * blur} depthWrite={false} side={THREE.DoubleSide} /></mesh> : null}
</group>;

const WrightFlyer: React.FC<{ p?: P3; rotY?: number; s?: number; rot?: P3; t?: number; pa?: number; blur?: number; chain?: [number, number]; ripple?: number; shake?: number; dim?: number; topOp?: number; noProp?: 0 | 1 | 2; children?: React.ReactNode }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, rot = [0, 0, 0], t = 0, pa = 0, blur = 0, chain = [0, 0], ripple = 0, shake = 0, dim = 0, topOp = 1, noProp = 0, children }) => {
  const { span, chord, yLow, yUp, engineX, propX, propY, propZ } = FLY, half = span / 2, c2 = chord / 2;
  const wood = dk(PAL.spruce, dim), cloth = dk(PAL.muslin, dim), wire = dk(PAL.wire, dim);
  const stations = [0.9, 2.7, 4.4, 6.1].map((x) => Math.min(x, half - 0.05));
  const xs = [...stations.map((x) => -x).reverse(), ...stations];
  // bracing wires: one LineSegments for all of them (cheap, thin, silver)
  const wires = useMemo(() => {
    const v: number[] = [];
    for (let i = 0; i < xs.length - 1; i++) for (const z of [c2 - 0.05, -c2 + 0.05]) { const a = xs[i], b = xs[i + 1]; v.push(a, yLow, z, b, yUp, z, a, yUp, z, b, yLow, z); }
    for (const x of xs) v.push(x, yLow, c2 - 0.05, x, yUp, -c2 + 0.05);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g;
  }, []);
  const sx = shake * 0.02 * Math.sin(t * 70), sy = shake * 0.015 * Math.sin(t * 53 + 1);
  const chainPath = (side: 1 | -1): P3[] => [[engineX + side * 0.12, yLow + 0.38, -0.62], [side * propX * 0.55, propY - 0.05, -0.95], [side * propX, propY, -1.12]];
  const chainC = (k: number) => k > 0.01 ? "#f2a73a" : PAL.chain;
  return <group position={p} rotation={[rot[0], rotY + rot[1], rot[2]]} scale={s}>
    {/* wings */}
    <Surface w={span} d={chord} p={[0, yLow, 0]} c={cloth} t={t} ripple={ripple} />
    <Surface w={span} d={chord} p={[0, yUp, 0]} c={cloth} t={t + 0.3} ripple={ripple} op={topOp} />
    {[yLow, yUp].flatMap((y) => [c2, -c2].map((z) => <Rod key={y + "_" + z} a={[-half, y, z]} b={[half, y, z]} r={0.035} c={wood} />))}
    {/* struts and wires */}
    {xs.flatMap((x) => [c2 - 0.05, -c2 + 0.05].map((z) => <Rod key={x + "s" + z} a={[x, yLow, z]} b={[x, yUp, z]} r={0.028} c={wood} />))}
    <lineSegments geometry={wires}><lineBasicMaterial color={wire} /></lineSegments>
    {/* elevator in front on outriggers */}
    <Surface w={4.0} d={0.85} p={[0, 1.1, 3.15]} c={cloth} t={t + 0.6} ripple={ripple} camber={0.05} />
    <Surface w={4.0} d={0.85} p={[0, 1.8, 3.15]} c={cloth} t={t + 0.9} ripple={ripple} camber={0.05} />
    {[-1.6, 1.6].map((x) => <Rod key={"es" + x} a={[x, 1.1, 3.15]} b={[x, 1.8, 3.15]} r={0.022} c={wood} />)}
    {[-0.5, 0.5].flatMap((x) => [<Rod key={"o1" + x} a={[x, yLow, c2]} b={[x, 1.1, 2.75]} r={0.03} c={wood} />, <Rod key={"o2" + x} a={[x, yUp, c2]} b={[x, 1.8, 2.75]} r={0.03} c={wood} />])}
    {/* skids (runners) */}
    {[-0.55, 0.55].map((x) => <group key={"k" + x}>
      <Tube pts={[[x, 0.3, -1.5], [x, 0.06, -0.9], [x, 0.06, 2.3], [x, 0.3, 3.05], [x, 1.05, 3.2]]} r={0.04} c={wood} seg={24} />
      {[-0.7, 0.7].map((z) => <Rod key={z} a={[x, 0.06, z]} b={[x, yLow, z]} r={0.025} c={wood} />)}
    </group>)}
    {/* rudder behind */}
    {[-0.3, 0.3].map((x) => <Surface key={"r" + x} w={0.6} d={1.7} p={[x, 1.75, -3.15]} c={cloth} t={t} ripple={ripple * 0.5} camber={0} vertical />)}
    {[-0.4, 0.4].flatMap((x) => [<Rod key={"ro1" + x} a={[x, yLow, -c2]} b={[x * 0.75, 1.0, -2.85]} r={0.028} c={wood} />, <Rod key={"ro2" + x} a={[x, yUp, -c2]} b={[x * 0.75, 2.45, -2.85]} r={0.028} c={wood} />])}
    {/* pilot cradle and lever */}
    <Box s={[0.45, 0.06, 0.6]} p={[FLY.pilotX, yLow + 0.05, -0.35]} c={wood} />
    <Rod a={[FLY.pilotX - 0.05, yLow, 0.82]} b={[FLY.pilotX - 0.05, yLow + 0.32, 0.9]} r={0.02} c={dk("#7a5636", dim)} />
    {/* engine (shakes), radiator, sprockets, shafts, chains */}
    <group position={[engineX + sx, yLow + sy, -0.25]}>
      <Box s={[0.5, 0.42, 0.62]} p={[0, 0.25, 0]} c={PAL.engine} />
      {[-0.18, -0.06, 0.06, 0.18].map((z) => <Box key={z} s={[0.56, 0.06, 0.05]} p={[0, 0.38, z]} c="#a3a7ad" />)}
      <mesh position={[0, 0.22, -0.34]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.06, 32]} />{mat("#5f6369")}</mesh>
    </group>
    <Box s={[0.1, 0.7, 0.32]} p={[engineX - 0.42, yLow + 0.4, 0.1]} c={dk("#6f6f70", dim)} />
    {[1, -1].map((side) => <group key={"ch" + side}>
      <Rod a={[side * propX, propY, -0.85]} b={[side * propX, propY, propZ]} r={0.035} c={PAL.engine} />
      <mesh position={[side * propX, propY, -1.12]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.12, 0.12, 0.04, 32]} />{mat("#5f6369")}</mesh>
      <Tube pts={chainPath(side as 1 | -1)} r={0.022 + 0.02 * chain[side > 0 ? 0 : 1]} c={chainC(chain[side > 0 ? 0 : 1])} glow={chain[side > 0 ? 0 : 1] * 0.7} seg={24} />
      {chain[side > 0 ? 0 : 1] > 0.05 ? <Tube pts={chainPath(side as 1 | -1).map(([x, y, z]) => [x, y - 0.09, z] as P3)} r={0.03} c="#f2a73a" glow={chain[side > 0 ? 0 : 1] * 0.7} seg={24} /> : null}
    </group>)}
    {/* propellers: left one clockwise, right one counter-clockwise */}
    {noProp !== 1 ? <Propeller p={[propX, propY, propZ]} a={pa} blur={blur} c={dk("#c8955a", 0)} /> : null}
    {noProp !== 2 ? <Propeller p={[-propX, propY, propZ]} a={-pa + 0.6} blur={blur} c={dk("#c8955a", 0)} /> : null}
    {children}
  </group>;
};
export default WrightFlyer;
