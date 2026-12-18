// prop category=furniture h=0.2
// Round twin-bell alarm clock, front +z, standing on y = 0, 0.2 m tall. hour / minute = hand angles in hours and minutes; ring 0..1 = shaking bells.
import React from "react";
import { Ball, C, Pill, mat, type P3 } from "./_kit";
const PI = Math.PI;
const AlarmClock: React.FC<{ p?: P3; rotY?: number; s?: number; hour?: number; minute?: number; ring?: number; c?: string; tilt?: number }> = ({ p = [0, 0, 0], rotY = 0, s = 1, hour = 6, minute = 0, ring = 0, c = "#7fb1d6", tilt = 0 }) => { const ha = -((hour % 12) + minute / 60) / 12 * PI * 2, ma = -minute / 60 * PI * 2;
  return <group position={p} rotation={[0, rotY, tilt]} scale={s}>
    {[1, -1].map((q) => <group key={q}><Pill r={0.011} len={0.035} p={[q * 0.045, 0.018, 0]} rot={[0, 0, q * 0.5]} c={C.steel} /><group position={[q * 0.045, 0.168, 0]} rotation={[0, 0, -q * 0.55 + ring * 0.1 * q]}><mesh castShadow scale={[1, 0.75, 1]}><sphereGeometry args={[0.031, 32, 24, 0, PI * 2, 0, PI / 2]} />{mat("#f0c65a", { roughness: 0.3 })}</mesh><Ball r={0.007} p={[0, 0.025, 0]} c={C.steel} /></group></group>)}
    <Pill r={0.006} len={0.03} p={[ring * 0.012, 0.185, 0]} c={C.steel} />
    <group position={[0, 0.095, 0]}><mesh rotation={[PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[0.078, 0.078, 0.06, 64]} />{mat(c, { roughness: 0.4 })}</mesh>
      <mesh position={[0, 0, 0.03]} castShadow><torusGeometry args={[0.072, 0.008, 16, 64]} />{mat(c, { roughness: 0.35 })}</mesh>
      <mesh position={[0, 0, 0.0315]}><circleGeometry args={[0.068, 64]} />{mat("#fffdf6", { roughness: 0.7 })}</mesh>
      {Array.from({ length: 12 }, (_, i) => { const a = i / 12 * PI * 2, big = i % 3 === 0; return <mesh key={i} position={[Math.sin(a) * 0.056, Math.cos(a) * 0.056, 0.033]} rotation={[0, 0, -a]}><planeGeometry args={[big ? 0.0065 : 0.0035, big ? 0.015 : 0.009]} />{mat("#4a4e58")}</mesh>; })}
      <group position={[0, 0, 0.035]} rotation={[0, 0, ha]}><Pill r={0.0045} len={0.028} p={[0, 0.015, 0]} s={[1, 1, 0.5]} c="#33363e" /></group><group position={[0, 0, 0.0385]} rotation={[0, 0, ma]}><Pill r={0.0032} len={0.044} p={[0, 0.022, 0]} s={[1, 1, 0.5]} c="#33363e" /></group><Ball r={0.0065} p={[0, 0, 0.039]} s={[1, 1, 0.6]} c={C.red} /></group>
  </group>; };
export default AlarmClock;
