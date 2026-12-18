// prop category=food h=0.5
// Forgotten leftovers box: cloudy plastic with a coral snap lid and soft green fuzz creeping out from under the lid. 1 unit wide (s scales), front +z, stands on y = 0.
// lid 0..1 = lid lifts at the front (hinge at the back); fuzz 0..1 = how far the fuzz sticks out.
import React, { useMemo } from "react";
import * as THREE from "three";
import { ContactShadow, rng, type P3 } from "./_kit";
/** Soft box: rounded corners seen from above + a rounded edge all round. Sits on y = 0. */
export const softBox = (w: number, h: number, d: number, r: number, bev: number) => { const x = w / 2 - bev, y = d / 2 - bev, q = Math.max(0.001, r - bev), s = new THREE.Shape(); s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.absarc(x - q, -y + q, q, -Math.PI / 2, 0, false); s.lineTo(x, y - q); s.absarc(x - q, y - q, q, 0, Math.PI / 2, false); s.lineTo(-x + q, y); s.absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + q); s.absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 6, curveSegments: 14 }); g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); return g; };
const G = (() => { let q: any = null; return () => q || (q = { base: softBox(0.96, 0.4, 0.68, 0.12, 0.035), band: softBox(1.0, 0.035, 0.72, 0.13, 0.015), lid: softBox(1.05, 0.085, 0.77, 0.15, 0.032), top: softBox(0.84, 0.03, 0.56, 0.1, 0.014), clip: softBox(0.2, 0.13, 0.04, 0.018, 0.012) }); })();
const FoodBox: React.FC<{ p?: P3; rotY?: number; rotZ?: number; s?: number; lid?: number; fuzz?: number; t?: number }> = ({ p = [0, 0, 0], rotY = 0, rotZ = 0, s = 1, lid = 0, fuzz = 1, t = 0 }) => { const g = G();
  const hairs = useMemo(() => { const q = rng(9), out: { p: P3; r: P3; s: number; c: string; l: number }[] = []; const cols = ["#93c46f", "#a9d488", "#80b45f"];
    const tuft = (cx: number, w: number, n: number) => { for (let i = 0; i < n; i++) { const a = q(), x = cx + (a - 0.5) * w, e = 1 - Math.pow(Math.abs(a - 0.5) * 2, 2); out.push({ p: [x, 0.385 - q() * 0.075 * e, 0.35], r: [0.9 + q() * 1.1, 0, (0.5 - a) * 1.5 + (q() - 0.5) * 0.6], s: 0.0095 + 0.005 * q(), c: cols[i % 3], l: (0.04 + 0.06 * q()) * (0.45 + 0.55 * e) }); } };
    tuft(-0.24, 0.38, 420); tuft(0.33, 0.15, 130); return out; }, []);
  const mesh = useMemo(() => { const m = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 2, 6, 12), new THREE.MeshStandardMaterial({ roughness: 0.9 }), 550); m.frustumCulled = false; m.receiveShadow = true; hairs.forEach((h, i) => m.setColorAt(i, new THREE.Color(h.c))); return m; }, [hairs]);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); hairs.forEach((h, i) => { E.set(h.r[0] + 0.07 * Math.sin(t * 3 + i), h.r[1], h.r[2] + 0.06 * Math.sin(t * 2.3 + i * 1.7)); Q.setFromEuler(E); const L = h.l * fuzz, v = new THREE.Vector3(0, L * 0.55, 0).applyQuaternion(Q); M.compose(new THREE.Vector3(h.p[0] + v.x, h.p[1] + v.y, h.p[2] + v.z), Q, new THREE.Vector3(h.s * 0.62, L * 0.5, h.s * 0.62)); mesh.setMatrixAt(i, M); }); mesh.instanceMatrix.needsUpdate = true;
  return <group position={p} rotation={[0, rotY, rotZ]} scale={s}><ContactShadow r={0.72} k={0.7} p={[0, 0.006, 0]} />
    <mesh geometry={g.base} castShadow receiveShadow><meshStandardMaterial color="#e4eeec" roughness={0.35} emissive="#dfeeee" emissiveIntensity={0.12} /></mesh>
    <mesh geometry={g.band} position={[0, 0.355, 0]} castShadow receiveShadow><meshStandardMaterial color="#f1f6f4" roughness={0.35} /></mesh>
    <primitive object={mesh} />
    <group position={[0, 0.395, -0.37]} rotation={[-lid * 0.42, 0, 0]}><group position={[0, 0, 0.37]}>
      <mesh geometry={g.lid} castShadow receiveShadow><meshStandardMaterial color="#ee8470" roughness={0.45} /></mesh><mesh geometry={g.top} position={[0, 0.075, 0]} receiveShadow><meshStandardMaterial color="#f29a87" roughness={0.45} /></mesh>
      <mesh geometry={g.clip} position={[0.06, -0.07, 0.395]} castShadow><meshStandardMaterial color="#e57763" roughness={0.45} /></mesh></group></group>
  </group>; };
export default FoodBox;
