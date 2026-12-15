// prop category=kitchen h=0.03
// Flat kitchen spatula (turner) lying face-up on the ground: wide soft sky-blue blade with three slots, a short grey neck and a long
// cream handle with a hanging hole. Lies along x: blade end at +x. Total length L = 1 at s = 1 (blade 0.36 long x 0.27 wide).
// Built from thin extruded rounded shapes (no rounded boxes: scaled up to 60 m, those shade dark).
import React, { useMemo } from "react";
import * as THREE from "three";
import { P3 } from "./_kit";

const rr = (w: number, d: number, r: number) => { const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
const flat = (sh: THREE.Shape, h: number) => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelThickness: h * 0.4, bevelSize: h * 0.4, bevelSegments: 3, curveSegments: 16 }); g.rotateX(-Math.PI / 2); return g; };
const KitchenSpatula: React.FC<{ p?: P3; rotY?: number; s?: number; blade?: string; handle?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, blade = "#8db0da", handle = "#efe3c8" }) => {
  const G = useMemo(() => {
    const b = rr(0.36, 0.27, 0.04); [-0.07, 0, 0.07].forEach((z) => { const h = new THREE.Path(); const w = 0.2, d = 0.022; h.moveTo(-w / 2, z - d / 2); h.lineTo(w / 2, z - d / 2); h.lineTo(w / 2, z + d / 2); h.lineTo(-w / 2, z + d / 2); h.closePath(); b.holes.push(h); });
    const hd = rr(0.5, 0.065, 0.03), hole = new THREE.Path(); hole.absarc(-0.19, 0, 0.013, 0, Math.PI * 2, true); hd.holes.push(hole);
    return { blade: flat(b, 0.012), neck: flat(rr(0.1, 0.05, 0.01), 0.01), handle: flat(hd, 0.025) };
  }, []);
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <mesh geometry={G.blade} position={[0.32, 0, 0]}><meshStandardMaterial color={blade} roughness={0.5} /></mesh>
    <mesh geometry={G.neck} position={[0.11, 0, 0]}><meshStandardMaterial color="#c4c9cf" roughness={0.4} /></mesh>
    <mesh geometry={G.handle} position={[-0.18, 0, 0]}><meshStandardMaterial color={handle} roughness={0.5} /></mesh>
  </group>;
};
export default KitchenSpatula;
