// prop category=food h=1.15
// Big takeaway coffee cup (toy size at s = 1: 1.15 m tall): cream paper cup tapering to the base, soft sky-blue card sleeve round its
// middle, white snap-on lid with a raised rim and a little sip spout. No writing or logo. Base at y 0.
import React from "react";
import * as THREE from "three";
import { Lathe, Ball, P3 } from "./_kit";

const TakeawayCup: React.FC<{ p?: P3; rotY?: number; s?: number; sleeve?: string; c?: string }> = ({ p = [0, 0, 0], rotY = 0, s = 1, sleeve = "#8db0da", c = "#f1e8d6" }) =>
  <group position={p} rotation={[0, rotY, 0]} scale={s}>
    <Lathe c={c} seg={48} side={THREE.DoubleSide} pts={[[0.001, 0], [0.27, 0], [0.29, 0.02], [0.4, 0.98], [0.41, 1.0], [0.001, 1.0]]} />
    <Lathe c={sleeve} seg={48} side={THREE.DoubleSide} pts={[[0.322, 0.3], [0.338, 0.31], [0.375, 0.68], [0.358, 0.69]]} />
    {/* lid */}
    <Lathe c="#fbfaf6" seg={48} side={THREE.DoubleSide} pts={[[0.001, 1.08], [0.3, 1.08], [0.36, 1.1], [0.43, 1.07], [0.44, 1.02], [0.42, 0.98], [0.001, 0.98]]} />
    <Ball r={0.07} p={[0, 1.1, 0.24]} s={[1.3, 0.6, 1]} c="#fbfaf6" />
    <Ball r={0.03} p={[0, 1.13, 0.26]} s={[1.6, 0.5, 1]} c="#5a4a3e" />
  </group>;
export default TakeawayCup;
