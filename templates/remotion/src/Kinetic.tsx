// Kinetic text scene: one paused GSAP timeline, seeked to the current frame (deterministic for rendering).
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import gsap from "gsap";
import { useMemo } from "react";
import { Scene } from "./types";

// mix two "#rrggbb" colours: t = 0 gives a, 1 gives b
const mix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

export const Kinetic: React.FC<{ s: Scene; accent: string; font: string }> = ({ s, accent, font }) => {
  const f = useCurrentFrame(); const { fps, width } = useVideoConfig();
  const words = (s.text || "").split(/\s+/).filter(Boolean);
  // 7 Dec 2026 (experiment 2026-12-07-kinetic-cards, option B "paper"): a card with no picture is light warm cream
  // from the accent with dark text; a card with a picture keeps the blurred, dimmed picture and white text.
  const light = !s.image;
  // GSAP tweens plain numbers; React draws from them.
  const { tl, st } = useMemo(() => {
    const st = { bg: 1.25, dim: 0, bar: 0, sub: 0, w: words.map(() => ({ y: 120, o: 0, r: -8 })) };
    const tl = gsap.timeline({ paused: true });
    tl.to(st, { bg: 1.05, duration: s.duration + 0.5, ease: "none" }, 0)
      .to(st, { dim: light ? 0 : 0.62, duration: 0.4, ease: "power2.out" }, 0)
      .to(st.w, { y: 0, o: 1, r: 0, duration: 0.55, ease: "back.out(2.2)", stagger: 0.12 }, 0.15)
      .to(st, { bar: 1, duration: 0.5, ease: "power3.inOut" }, 0.25 + words.length * 0.12)
      .to(st, { sub: 1, duration: 0.4, ease: "power2.out" }, 0.45 + words.length * 0.12);
    return { tl, st };
  }, [s.text, s.duration, light]);
  tl.seek(f / fps, false);
  const size = Math.min(170, (width * 0.82) / Math.max(4, Math.max(...words.map((w) => w.length)) * 0.62));
  const ink = "#1E2430";
  const top = mix(accent, "#FFFFFF", 0.86), bottom = mix(accent, "#FFFFFF", 0.66), glow = mix(accent, "#FFFFFF", 0.35);
  const key = light ? mix(accent, "#000000", 0.38) : accent; // last word: darker accent so it reads on light
  return (
    <AbsoluteFill style={{ overflow: "hidden", background: light ? top : "#000" }}>
      {s.image ? <Img src={staticFile(s.image)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${st.bg})`, filter: "blur(6px)" }} />
        : <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, ${glow}55, transparent 60%), linear-gradient(180deg, ${top}, ${bottom})`, transform: `scale(${st.bg})` }} />}
      <AbsoluteFill style={{ background: `rgba(0,0,0,${st.dim})` }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 70, top: -180 }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 28px", maxWidth: width * 0.9 }}>
          {words.map((w, i) => (
            <span key={i} style={{ fontFamily: font, fontWeight: 900, fontSize: size, lineHeight: 1.05, color: i === words.length - 1 ? key : light ? ink : "#fff",
              transform: `translateY(${st.w[i].y}px) rotate(${st.w[i].r}deg)`, opacity: st.w[i].o, display: "inline-block",
              textShadow: light ? "0 8px 30px rgba(255,255,255,.55)" : "0 10px 40px rgba(0,0,0,.6)" }}>{w.toUpperCase()}</span>
          ))}
        </div>
        <div style={{ height: 12, width: `${st.bar * 60}%`, background: accent, borderRadius: 6, marginTop: 34 }} />
        {s.sub ? <div style={{ fontFamily: font, fontWeight: 800, fontSize: 52, color: light ? "#3A4252" : "#fff", marginTop: 28, opacity: st.sub, letterSpacing: 4,
          transform: `translateY(${(1 - st.sub) * 30}px)` }}>{s.sub.toUpperCase()}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
