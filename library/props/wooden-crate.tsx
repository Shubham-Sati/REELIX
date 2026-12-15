// prop category=container h=0.7
// Plain open-top wooden crate (honey planks with darker corner posts and a gap between boards). Size w x h x d in metres
// (default 1.6 x 0.7 x 0.9), base on the ground, open at the top. Front = +z. lid: a loose lid leaning against its side (true/false).
import React from "react";
import { Box, P3 } from "./_kit";

const WoodenCrate: React.FC<{ p?: P3; rotY?: number; s?: number; w?: number; h?: number; d?: number; c?: string; lid?: boolean }> = ({ p = [0, 0, 0], rotY = 0, s = 1, w = 1.6, h = 0.7, d = 0.9, c = "#b88a56", lid = false }) => {
  const th = 0.035, boards = 3, bh = (h - 0.02 * (boards - 1)) / boards, post = "#94693e";
  const wall = (len: number, pos: (y: number) => P3, rot: number, k: string) => Array.from({ length: boards }, (_, i) => {
    const y = bh / 2 + i * (bh + 0.02);
    return <Box key={k + i} s={[len, bh, th]} p={pos(y)} r={[0, rot, 0]} c={c} />;
  });
  return <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Box s={[w, 0.03, d]} p={[0, 0.015, 0]} c={post} />
    {wall(w, (y) => [0, y, d / 2 - th / 2], 0, "f")}
    {wall(w, (y) => [0, y, -d / 2 + th / 2], 0, "b")}
    {wall(d - 2 * th, (y) => [w / 2 - th / 2, y, 0], Math.PI / 2, "r")}
    {wall(d - 2 * th, (y) => [-w / 2 + th / 2, y, 0], Math.PI / 2, "l")}
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b], i) => <Box key={"p" + i} s={[0.06, h + 0.02, 0.06]} p={[a * (w / 2 - 0.02), (h + 0.02) / 2, b * (d / 2 - 0.02)]} c={post} />)}
    {lid ? <group position={[w / 2 + 0.08, 0, 0]} rotation={[0, 0, 0.22]}><Box s={[0.03, h * 1.1, d]} p={[0.015, h * 0.55, 0]} c={c} /></group> : null}
  </group>;
};
export default WoodenCrate;
