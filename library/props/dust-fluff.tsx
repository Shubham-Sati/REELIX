// prop category=home h=0.2
// Soft grey dust fluff: any number of fuzzy lumps { p, r, s (stretch), k (0 hides) }, all in three InstancedMeshes (smooth cores, soft cottony shells, thin curled fibres). Move the items freely per frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { NOISE, rng, type P3 } from "./_kit";
export type Lump = { p: P3; r: number; s?: P3; k?: number; a?: number };
const core = (() => { let g: THREE.BufferGeometry | null = null; return () => { if (g) return g; g = new THREE.SphereGeometry(1, 36, 26); const q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), n = 1 + 0.12 * Math.sin(x * 3 + 1) * Math.sin(y * 3.4 + 2) * Math.sin(z * 3.2 + 0.7); q.setXYZ(i, x * n, y * n, z * n); } g.computeVertexNormals(); return g; }; })();
const fibre = (() => { let g: THREE.BufferGeometry | null = null; return () => g || (g = new THREE.TorusGeometry(1, 0.017, 5, 12, 2.1)); })();
const H = 60, CC = ["#b9b7b4", "#b2b0ad", "#bfbdb9"], FC = ["#dddbd7", "#b0aeab", "#cbc9c5", "#a3a19e"];
/** Cottony shell: soft see-through edge with fine streaks, lit from above. */
const shellMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW; void main(){ vP = position; vec4 w = instanceMatrix * vec4(position, 1.0); vW = normalize(mat3(instanceMatrix) * normal); vec4 mv = modelViewMatrix * w; vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: NOISE + `varying vec3 vN; varying vec3 vV; varying vec3 vP; varying vec3 vW; void main(){ float d = max(dot(normalize(vN), normalize(vV)), 0.0); float n = fbm(vP.xy * 5.0 + vP.z * 4.0), m = fbm(vec2(vP.x * 22.0 + vP.z * 9.0, vP.y * 7.0 + n * 6.0)); float up = 0.5 + 0.5 * normalize(vW).y;
    vec3 col = mix(vec3(0.60, 0.595, 0.59), vec3(0.87, 0.865, 0.855), clamp(up * 0.75 + (m - 0.5) * 0.7 + 0.1, 0.0, 1.0)); gl_FragColor = vec4(col, pow(d, 1.25) * clamp(0.55 + m * 0.75, 0.0, 1.0)); }` });
const DustFluff: React.FC<{ items: Lump[]; max?: number; seed?: number }> = ({ items, max = items.length, seed = 3 }) => {
  const F = useMemo(() => { const g = rng(seed); return Array.from({ length: H * 5 }, () => { const th = Math.acos(2 * g() - 1), ph = g() * 6.283; return { d: new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(g() * 6.28, g() * 6.28, g() * 6.28)), l: 0.2 + 0.28 * g(), o: 0.88 + 0.16 * g() }; }); }, [seed]);
  const [A, B, C] = useMemo(() => { const a = new THREE.InstancedMesh(core(), new THREE.MeshStandardMaterial({ roughness: 1 }), max), b = new THREE.InstancedMesh(fibre(), new THREE.MeshStandardMaterial({ roughness: 1 }), max * H); a.castShadow = true; a.receiveShadow = true; b.receiveShadow = true; const c = new THREE.InstancedMesh(core(), shellMat(), max); c.renderOrder = 3; for (const m of [a, b, c]) m.frustumCulled = false;
    for (let i = 0; i < max; i++) { a.setColorAt(i, new THREE.Color(CC[i % 3])); for (let j = 0; j < H; j++) b.setColorAt(i * H + j, new THREE.Color(FC[(i + j) % 4])); } return [a, b, c]; }, [max]);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = new THREE.Matrix4().makeScale(0, 0, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler();
  for (let i = 0; i < max; i++) { const it = items[i], k = it ? it.k ?? 1 : 0; if (!it || k < 0.01) { A.setMatrixAt(i, Z); C.setMatrixAt(i, Z); for (let j = 0; j < H; j++) B.setMatrixAt(i * H + j, Z); continue; }
    const s = it.s || [1, 1, 1], r = it.r * k; E.set(i * 1.7, i * 2.3 , (it.a || 0) + i); Q.setFromEuler(E); M.compose(P.set(...it.p), Q, S.set(r * 0.8 * s[0], r * 0.8 * s[1], r * 0.8 * s[2])); A.setMatrixAt(i, M); M.compose(P, Q, S.set(r * 1.22 * s[0], r * 1.22 * s[1], r * 1.22 * s[2])); C.setMatrixAt(i, M);
    for (let j = 0; j < H; j++) { const f = F[(i * 17 + j) % F.length]; P.copy(f.d).multiplyScalar(r * f.o * 0.92).multiply(S.set(...s)); P.applyAxisAngle(new THREE.Vector3(0, 0, 1), it.a || 0); P.x += it.p[0]; P.y += it.p[1]; P.z += it.p[2]; M.compose(P, f.q, S.setScalar(f.l * r)); B.setMatrixAt(i * H + j, M); } }
  A.instanceMatrix.needsUpdate = true; C.instanceMatrix.needsUpdate = true; B.instanceMatrix.needsUpdate = true;
  return <><primitive object={A} /><primitive object={B} /><primitive object={C} /></>; };
export default DustFluff;
