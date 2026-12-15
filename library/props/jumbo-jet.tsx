// prop category=vehicle h=19.4
// Boeing 747 jumbo jet at real size (metres): white body with a soft blue belly band, the raised upper-deck hump behind the round nose,
// long swept-back low wings (59.2 m tip to tip, slight dihedral) with four engines hung underneath, tall swept tail fin, tailplane,
// landing gear. Plain: no writing or logos. Front (nose) = +z, left wing = +x. Measurements match JET / jetWingY / jetLE / jetTE in _kit.
// wheel = wheel turn (rad) while rolling. wingGlow: [x0, x1, colour] lights the top of the wing between |x| = x0..x1 on the +x or -x side
// (sign of x0/x1 picks the side), for "the part left over" shots.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Box, mat, JET, jetWingY, jetLE, jetTE, P3 } from "./_kit";

const WHITE = "#f4f4f1", BLUE = "#8db0da", GREY = "#c9ccd1", DARK = "#4a4f57";

/** Lofted wing: sections along local x (span), each [x, yTop, zLE, zTE, thickness]. Returns one smooth closed geometry. */
function loft(secs: [number, number, number, number, number][], M = 14) {
  const pos: number[] = [], idx: number[] = [];
  const ring = (s: [number, number, number, number, number]) => {
    const [x, y, zl, zt, th] = s, pts: P3[] = [];
    for (let i = 0; i <= M; i++) { const u = i / M, z = zl + (zt - zl) * u, h = th * (1.3 * Math.sqrt(u) - 1.0 * u * 0.95 + 0.0) * 0.9; pts.push([x, y - th * 0.15 + Math.max(0.02, h) * 0.6, z]); }
    for (let i = M - 1; i >= 1; i--) { const u = i / M, z = zl + (zt - zl) * u, h = th * (1.3 * Math.sqrt(u) - 0.95 * u) * 0.9; pts.push([x, y - th * 0.15 - Math.max(0.02, h) * 0.4, z]); }
    return pts;
  };
  const R = secs.map(ring), n = R[0].length;
  R.forEach((r) => r.forEach((p) => pos.push(...p)));
  for (let s = 0; s < R.length - 1; s++) for (let i = 0; i < n; i++) {
    const a = s * n + i, b = s * n + ((i + 1) % n), c = (s + 1) * n + i, d = (s + 1) * n + ((i + 1) % n);
    idx.push(a, c, b, b, c, d);
  }
  // tip cap (fan)
  const last = R.length - 1, cx = R[last].reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n], [0, 0, 0]);
  const ci = pos.length / 3; pos.push(...cx);
  for (let i = 0; i < n; i++) idx.push(last * n + i, ci, last * n + ((i + 1) % n));
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const mirrorX = (g: THREE.BufferGeometry) => { const m = g.clone(); m.scale(-1, 1, 1); const ix = m.getIndex()!; const a = ix.array as any; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } ix.needsUpdate = true; m.computeVertexNormals(); return m; };

/** Fuselage radius at z (round nose, long straight body, tapering tail cone rising). */
const fusR = (z: number) => {
  if (z > 27) { const u = (35.3 - z) / 8.3; return 3.25 * Math.sqrt(Math.max(0, u * (2 - u))); }
  if (z > -20) return 3.25;
  const u = (z + 20) / -15.2; return 3.25 * (1 - 0.82 * u * u * 0.9 - 0.08 * u);
};
const fusY = (z: number) => z < -20 ? JET.fy + 1.6 * ((z + 20) / -15.2) ** 1.6 : JET.fy;

const JumboJet: React.FC<{ p?: P3; rotY?: number; s?: number; wheel?: number; wingGlow?: [number, number, string, number?] }> = ({ p = [0, 0, 0], rotY = 0, s = 1, wheel = 0, wingGlow }) => {
  const G = useMemo(() => {
    // fuselage: lathe along z built from rings (centre line rises toward the tail)
    const zs: number[] = []; for (let i = 0; i <= 80; i++) zs.push(35.3 - (70.5 * i) / 80);
    const seg = 40, pos: number[] = [], idx: number[] = [];
    zs.forEach((z) => { const r = Math.max(0.05, fusR(z)), y = fusY(z); for (let j = 0; j <= seg; j++) { const a = (j / seg) * Math.PI * 2; pos.push(Math.sin(a) * r, y - Math.cos(a) * r * 1.02, z); } });
    for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const fus = new THREE.BufferGeometry(); fus.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); fus.setIndex(idx); fus.computeVertexNormals();
    // belly band: same rings, a little bigger, only the lower part
    const bp: number[] = [], bi: number[] = [], bs = 16, A = 1.15;
    zs.forEach((z) => { const r = Math.max(0.05, fusR(z)) * 1.008 + 0.01, y = fusY(z); for (let j = 0; j <= bs; j++) { const a = -A + (2 * A * j) / bs; bp.push(Math.sin(a) * r, y - Math.cos(a) * r * 1.02, z); } });
    for (let i = 0; i < zs.length - 1; i++) { if (zs[i] > 33.5 || zs[i] < -24) continue; for (let j = 0; j < bs; j++) { const a = i * (bs + 1) + j, b = a + 1, c = a + bs + 1, d = c + 1; bi.push(a, c, b, b, c, d); } }
    const belly = new THREE.BufferGeometry(); belly.setAttribute("position", new THREE.Float32BufferAttribute(bp, 3)); belly.setIndex(bi); belly.computeVertexNormals();
    // wing (+x side): root inside the body, tip at x 29.62
    const wx = [2.0, 6, 11.5, 18, 24, 29.62];
    const wing = loft(wx.map((x) => [x, jetWingY(x) - 0.1, jetLE(Math.max(3, x)) + (x < 3 ? 0 : 0), jetTE(x), 1.5 - (x / 29.62) * 1.15] as [number, number, number, number, number]));
    const tail = loft([[1.0, JET.fy + 1.5, -26.5, -33.6, 0.7], [5.5, JET.fy + 2.1, -30.0, -34.3, 0.45], [10.9, JET.fy + 2.6, -33.4, -35.4, 0.25]]);
    // fin: built along x then turned upright (x -> y)
    const fin = loft([[0, 0, -21.5, -33.5, 0.9], [5, 0, -26.0, -34.0, 0.65], [10.8, 0, -30.8, -34.7, 0.4]]);
    fin.rotateZ(Math.PI / 2);
    return { fus, belly, wingL: wing, wingR: mirrorX(wing), tailL: tail, tailR: mirrorX(tail), fin };
  }, []);
  const white = mat(WHITE, { roughness: 0.4, emissive: "#dfe3e8", emissiveIntensity: 0.22 } as any);
  const engX = [11.8, 20.6];
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={G.fus} castShadow receiveShadow>{white}</mesh>
    <mesh geometry={G.belly}>{mat(BLUE, { roughness: 0.45, emissive: BLUE, emissiveIntensity: 0.3 } as any)}</mesh>
    {/* upper-deck hump behind the nose */}
    <mesh position={[0, JET.fy + 1.5, 18]} scale={[2.45, 2.75, 13]} castShadow><sphereGeometry args={[1, 40, 24]} />{white}</mesh>
    {/* cockpit windows: a dark strip at the front of the hump */}
    <mesh position={[0, JET.fy + 2.45, 31.3]} rotation={[-0.95, 0, 0]} scale={[1.45, 0.3, 0.35]}>
      <sphereGeometry args={[1, 32, 24]} />{mat(DARK, { roughness: 0.25 })}</mesh>
    {/* smooth round nose cap over the lathe tip */}
    <mesh position={[0, JET.fy - 0.05, 33.9]} scale={[1.55, 1.6, 1.45]}><sphereGeometry args={[1, 40, 24]} />{white}</mesh>
    <mesh geometry={G.wingL} castShadow receiveShadow>{white}</mesh>
    <mesh geometry={G.wingR} castShadow receiveShadow>{white}</mesh>
    <mesh geometry={G.tailL} castShadow>{white}</mesh>
    <mesh geometry={G.tailR} castShadow>{white}</mesh>
    <mesh geometry={G.fin} position={[0, JET.fy + 2.4, 0]} castShadow>{white}</mesh>
    {/* soft blue band on the fin */}
    <mesh position={[0, JET.fy + 9.2, -31.6]} rotation={[0, 0, 0]} scale={[0.32, 3.0, 2.6]}><sphereGeometry args={[1, 32, 24]} />{mat(BLUE)}</mesh>
    {/* four engines under the wings */}
    {[1, -1].flatMap((sd) => engX.map((ex) => { const z0 = jetLE(ex) + 1.6, y0 = jetWingY(ex) - 2.15, r = ex < 15 ? 1.35 : 1.25;
      return <group key={sd + "_" + ex} position={[sd * ex, y0, z0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[r, 4.2, 10, 28]} />{mat(GREY, { roughness: 0.35 })}</mesh>
        <mesh position={[0, 0, 2.55]}><circleGeometry args={[r * 0.82, 48]} />{mat(DARK)}</mesh>
        <mesh position={[0, 0, 0.6]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r * 1.03, r * 1.03, 1.1, 32]} />{mat(BLUE)}</mesh>
        <Box s={[0.4, 1.6, 4.0]} p={[0, 1.3, -1.3]} c={WHITE} />
      </group>; }))}
    {/* landing gear */}
    {([[0, 26.5, 1], [2.6, -1.5, 2], [-2.6, -1.5, 2], [5.6, 1.0, 2], [-5.6, 1.0, 2]] as [number, number, number][]).map(([gx, gz, n], i) =>
      <group key={i} position={[gx, 0, gz]}>
        <mesh position={[0, 1.6, 0]} castShadow><cylinderGeometry args={[0.18, 0.18, 1.8, 32]} />{mat(GREY)}</mesh>
        {Array.from({ length: n }, (_, k) => [0.42, -0.42].map((wx) =>
          <mesh key={k + "_" + wx} position={[wx, 0.62, (k - (n - 1) / 2) * 1.5]} rotation={[wheel, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.62, 0.62, 0.42, 32]} />{mat("#33363b")}</mesh>))}
      </group>)}
    {wingGlow ? (() => { const [a0, a1, c, k = 1] = wingGlow, sd = Math.sign(a1 || a0) || 1, x0 = Math.abs(a0), x1 = Math.abs(a1), n = 10, pts: number[] = [], ii: number[] = [];
      for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = jetWingY(x) + 0.08, le = jetLE(Math.max(3, x)) - 0.4, te = jetTE(x) + 0.4; pts.push(sd * x, y, le, sd * x, y, te); }
      for (let i = 0; i < n; i++) { const a = i * 2; ii.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(ii);
      return <mesh geometry={g}><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.45 * k} side={THREE.DoubleSide} transparent opacity={0.85 * k} /></mesh>; })() : null}
  </group>;
};
export default JumboJet;
