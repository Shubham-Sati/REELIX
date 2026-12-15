// prop category=kitchen h=0.42
// Smooth round toy frying pan; origin = underside centre, bowl about 2.9 wide at s = 1 (use s = 0.1 next to a person), handle toward +x.
import React from "react";
import { Lathe, Pill } from "./_kit";
const Pan: React.FC<{ p?: [number, number, number]; rotY?: number; s?: number; c?: string; handle?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, c = "#8fc3e4", handle = "#f6e8cd" }) =>
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Lathe c={c} seg={96} side={2} pts={[[0, 0], [1.1, 0], [1.2, 0.02], [1.32, 0.14], [1.42, 0.36], [1.45, 0.4], [1.4, 0.41], [1.36, 0.36], [1.25, 0.15], [1.14, 0.07], [0, 0.06]]} />
    <Pill r={0.11} len={0.3} p={[1.58, 0.36, 0]} rot={[0, 0, Math.PI / 2 + 0.12]} c={c} />
    <Pill r={0.15} len={1.15} p={[2.35, 0.46, 0]} rot={[0, 0, Math.PI / 2 + 0.12]} s={[0.75, 1, 1]} c={handle} />
  </group>;
export default Pan;
