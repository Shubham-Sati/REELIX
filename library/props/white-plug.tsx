// prop category=home h=1
// Chunky white three-pin plug, pins toward +y, cord stub toward -y, flat face +z. About 0.9 wide and 1.5 long (pins included); origin = middle of the body.
import React, { useMemo } from "react";
import { rbox } from "./_kit";
const WhitePlug: React.FC<{ p?: [number, number, number]; r?: [number, number, number]; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => { const q = useMemo(() => ({ body: rbox(0.9, 0.62, 0.62, 8, 0.17), neck: rbox(0.5, 0.36, 0.46, 8, 0.15) }), []);
  return <group position={p} rotation={r} scale={s}><mesh geometry={q.body} castShadow receiveShadow><meshStandardMaterial color="#fdfcf8" roughness={0.42} /></mesh><mesh geometry={q.neck} position={[0, -0.36, 0]} castShadow receiveShadow><meshStandardMaterial color="#f1efe7" roughness={0.45} /></mesh>
    <mesh position={[0, -0.6, 0]} castShadow><capsuleGeometry args={[0.07, 0.16, 8, 20]} /><meshStandardMaterial color="#fdfcf8" roughness={0.45} /></mesh>
    {([[0, -0.13, 0.07, 0.4], [-0.22, 0.13, 0.052, 0.32], [0.22, 0.13, 0.052, 0.32]] as const).map(([x, z, R, l], i) => <mesh key={i} position={[x, 0.31 + l / 2, z]} castShadow><cylinderGeometry args={[R, R, l, 32]} /><meshStandardMaterial color="#c3c7c6" roughness={0.28} metalness={0.25} /></mesh>)}
    {([[0, -0.13, 0.07, 0.4], [-0.22, 0.13, 0.052, 0.32], [0.22, 0.13, 0.052, 0.32]] as const).map(([x, z, R, l], i) => <mesh key={"t" + i} position={[x, 0.31 + l, z]} scale={[1, 0.5, 1]}><sphereGeometry args={[R, 32, 24]} /><meshStandardMaterial color="#c3c7c6" roughness={0.28} metalness={0.25} /></mesh>)}</group>; };
export default WhitePlug;
