// prop category=garden h=0.85
// Cream enamel watering can with a round body, hoop handle and a long spout with a rose. Stands on y 0, spout toward +x.
import React from "react";
import * as THREE from "three";
import { Lathe, M, type P3 } from "./_kit";
const WateringCan: React.FC<{ p?: P3; rotY?: number; s?: number; c?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, c = "#f6ead0" }) => { const sp = React.useMemo(() => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.2, 0.14, 0), new THREE.Vector3(0.5, 0.2, 0), new THREE.Vector3(0.68, 0.64, 0)), 30, 0.036, 16), []);
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Lathe c={c} seg={56} pts={[[0.01, 0], [0.25, 0], [0.27, 0.03], [0.27, 0.42], [0.25, 0.47], [0.12, 0.5], [0.01, 0.5]]} />
    <mesh geometry={sp} castShadow><M c={c} /></mesh>
    <mesh position={[0.71, 0.7, 0]} rotation={[0, 0, -0.42]} castShadow><cylinderGeometry args={[0.1, 0.04, 0.12, 40]} /><M c="#e2cfa8" /></mesh>
    <mesh position={[-0.08, 0.5, 0]} castShadow><torusGeometry args={[0.25, 0.026, 16, 56, Math.PI * 1.15]} /><M c="#e2cfa8" /></mesh>
    {[0.08, 0.38].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.277, 0.277, 0.03, 56]} /><M c="#e2cfa8" /></mesh>)}
  </group>; };
export default WateringCan;
