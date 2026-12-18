// prop category=tools h=0.5
// Steel claw hammer with a light wood handle. Origin = centre of the head, striking face toward +x, handle toward -y; head length = 1 unit (scale it: 0.3 = a chunky toy hammer).
// marsh 0..1 turns the steel head into a fat marshmallow on the same handle; squash 0..1 flattens the marshmallow along the strike axis. FACE = x of the striking face.
import React, { useMemo } from "react";
import * as THREE from "three";
import { Sweep, mat, type P3 } from "./_kit";
const PI = Math.PI, V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z), STEEL = "#aab0b9", STEELD = "#8f959f";
const steel = (c = STEEL) => mat(c, { roughness: 0.3, metalness: 0.25 });
const lathe = (pts: [number, number][]) => { const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64); g.rotateZ(-PI / 2); return g; };
/** Where the striking face is (x) for a marshmallow squashed by q. */
export const marshFace = (q: number) => 0.46 * (1 - 0.62 * q);
const ClawHammer: React.FC<{ p?: P3; r?: P3; s?: number; marsh?: number; squash?: number; handle?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, marsh = 0, squash = 0, handle = 1.55 }) => {
  const G = useMemo(() => { const face = lathe([[0, 0.5], [0.12, 0.5], [0.15, 0.49], [0.163, 0.465], [0.165, 0.43], [0.163, 0.36], [0.15, 0.335], [0.115, 0.31], [0.1, 0.26], [0.11, 0.2], [0.135, 0.16], [0.14, 0.02], [0.13, -0.1], [0.09, -0.15], [0, -0.16]].reverse() as [number, number][]);
    const sh = new THREE.Shape(); sh.moveTo(-0.02, 0.125); sh.bezierCurveTo(-0.2, 0.135, -0.4, 0.05, -0.5, -0.15); sh.lineTo(-0.47, -0.165); sh.bezierCurveTo(-0.38, -0.05, -0.24, -0.06, -0.02, -0.1); sh.closePath();
    const claw = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 5, curveSegments: 32 }); claw.translate(0, 0, -0.035); return { face, claw }; }, []);
  const m = Math.max(0, marsh), L0 = 0.92, L = L0 * (1 - 0.62 * squash), R = 0.43 * (1 + 0.42 * squash), e = Math.min(0.13, L * 0.45);
  const M = useMemo(() => { if (m < 0.01) return null; const P: [number, number][] = [[0, -L / 2]], n = 10; for (let i = 0; i <= n; i++) { const a = -PI / 2 + (i / n) * PI / 2; P.push([R - e + Math.cos(a) * e, -L / 2 + e + Math.sin(a) * e]); } P.push([R * (1 + 0.1 * squash), 0]); for (let i = 0; i <= n; i++) { const a = (i / n) * PI / 2; P.push([R - e + Math.cos(a) * e, L / 2 - e + Math.sin(a) * e]); } P.push([0, L / 2]); return lathe(P); }, [m < 0.01, L, R]);
  return <group position={p} rotation={r} scale={s}>
    <Sweep pts={[V(0, 0.15), V(0, -0.3), V(0, -handle * 0.55), V(0, -handle * 0.85), V(0, -handle)]} r={(u) => u < 0.04 ? 0.05 * Math.sqrt(u / 0.04) + 0.01 : u > 0.96 ? 0.085 * Math.sqrt(Math.max(0.01, (1 - u) / 0.04)) : 0.064 + 0.022 * Math.sin(Math.max(0, u - 0.45) * 5.2)} c="#e0b983" />
    {m < 0.98 ? <group scale={1 - m}><mesh geometry={G.face} castShadow receiveShadow>{steel()}</mesh>{[1, -1].map((k) => <mesh key={k} geometry={G.claw} position={[0, 0, k * 0.052]} rotation={[0, k * 0.07, 0]} castShadow receiveShadow>{steel(STEELD)}</mesh>)}</group> : null}
    {M ? <mesh geometry={M} scale={m} castShadow receiveShadow>{mat("#fffdf9", { roughness: 0.95 })}</mesh> : null}
  </group>; };
export default ClawHammer;
