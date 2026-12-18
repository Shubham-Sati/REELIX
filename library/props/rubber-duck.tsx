// prop category=toy h=0.78
// A smooth yellow rubber bath duck, front = +z, origin = bottom centre, 0.78 tall, about 0.9 long.
import React from "react";
import { Ball, Sweep } from "./_kit";
import * as THREE from "three";
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), Y = "#f7c93f", B = "#ee8a3a";
const RubberDuck: React.FC<{ p?: [number, number, number]; rotY?: number; s?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1 }) => <group position={p} rotation={[0, rotY, 0]} scale={s}>
  <Ball r={0.3} p={[0, 0.235, -0.04]} s={[0.98, 0.78, 1.28]} c={Y} />
  <Sweep pts={[V(0, 0.24, -0.2), V(0, 0.3, -0.34), V(0, 0.39, -0.44), V(0, 0.48, -0.49)]} r={(u) => 0.2 * Math.sqrt(Math.max(0.0001, 1 - u)) * (1 - 0.25 * u)} c={Y} />
  <Sweep pts={[V(0, 0.26, 0.12), V(0, 0.4, 0.16), V(0, 0.52, 0.17)]} r={(u) => 0.21 - 0.05 * u} c={Y} />
  <Ball r={0.205} p={[0, 0.575, 0.17]} s={[0.98, 1, 1]} c={Y} />
  {[1, -1].map((k) => <group key={k}><Ball r={0.17} p={[k * 0.245, 0.28, -0.08]} s={[0.36, 0.62, 1.05]} c="#f2bd2c" />
    <Ball r={0.034} p={[k * 0.095, 0.63, 0.342]} s={[0.9, 1.15, 0.5]} c="#2b2625" /><Ball r={0.011} p={[k * 0.088, 0.645, 0.36]} c="#ffffff" /></group>)}
  <Ball r={0.085} p={[0, 0.555, 0.385]} s={[1.15, 0.34, 1]} c={B} /><Ball r={0.07} p={[0, 0.527, 0.372]} s={[1.05, 0.3, 0.9]} c="#dd7427" />
</group>;
export default RubberDuck;
