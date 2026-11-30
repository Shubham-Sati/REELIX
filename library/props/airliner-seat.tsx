// prop category=furniture h=1.25
// A row of airliner seats (1970s economy): blue cushions, tall backs with white headrest covers, armrests, a metal frame and legs.
// n = seats in the row (centred on p), belt = index of the seat whose lap belt is buckled (-1 none), glint 0..1 = buckle shine,
// open = indices of seats with the belt hanging open. Cushion top at y 0.5 (for SeatedIn seatY={0.5}); seat i sits at x = (i - (n-1)/2) * 0.58.
import React from "react";
import { Box, Glow, P3 } from "./_kit";

const W = 0.58;
const AirlinerSeat: React.FC<{ p?: P3; rotY?: number; s?: number; n?: number; belt?: number; glint?: number; c?: string; open?: number[]; rot?: P3 }> =
  ({ p = [0, 0, 0], rotY = 0, s = 1, n = 1, belt = -1, glint = 0, c = "#3f7cc0", open = [], rot }) => {
  const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * W);
  const frame = "#9aa3ad", strap = "#34404f";
  return <group position={p} rotation={rot || [0, rotY, 0]} scale={s}>
    {xs.map((x, i) => <group key={i} position={[x, 0, 0]}>
      <Box s={[0.5, 0.14, 0.52]} p={[0, 0.43, 0.02]} c={c} round={0.25} />
      <group position={[0, 0.5, -0.22]} rotation={[-0.12, 0, 0]}>
        <Box s={[0.5, 0.78, 0.15]} p={[0, 0.38, -0.02]} c={c} round={0.18} />
        <Box s={[0.4, 0.2, 0.03]} p={[0, 0.66, 0.065]} c="#f3f1ea" round={0.4} />
      </group>
      {belt === i ? <group>
        <Box s={[0.44, 0.05, 0.06]} p={[0, 0.725, 0.13]} c={strap} round={0.4} />
        {[1, -1].map((k) => <Box key={k} s={[0.035, 0.2, 0.05]} p={[k * 0.235, 0.6, 0.04]} r={[0, 0, k * 0.15]} c={strap} round={0.4} />)}
        <Box s={[0.11, 0.075, 0.03]} p={[0, 0.725, 0.165]} c="#e4e8ec" round={0.3} />
        {glint > 0.02 ? <Glow p={[0, 0.725, 0.19]} r={0.09} c="#fff3c0" k={glint * 0.7} /> : null}
      </group> : null}
      {open.includes(i) ? [1, -1].map((k) => <Box key={k} s={[0.035, 0.22, 0.05]} p={[k * 0.22, 0.42, 0.25]} r={[0.15, 0, 0]} c={strap} round={0.4} />) : null}
    </group>)}
    {Array.from({ length: n + 1 }, (_, i) => { const x = (i - n / 2) * W; return <group key={"a" + i}>
      <Box s={[0.06, 0.06, 0.44]} p={[x, 0.66, -0.02]} c="#5a6676" round={0.4} />
      <Box s={[0.04, 0.2, 0.04]} p={[x, 0.56, -0.2]} c={frame} />
    </group>; })}
    <Box s={[n * W, 0.05, 0.05]} p={[0, 0.34, 0.1]} c={frame} />
    <Box s={[n * W, 0.05, 0.05]} p={[0, 0.34, -0.18]} c={frame} />
    {[-n / 2 * W + 0.12, n / 2 * W - 0.12].map((x, i) => <group key={"l" + i}>
      <Box s={[0.05, 0.34, 0.05]} p={[x, 0.17, 0.1]} c={frame} /><Box s={[0.05, 0.34, 0.05]} p={[x, 0.17, -0.18]} c={frame} />
    </group>)}
  </group>;
};
export default AirlinerSeat;
