---
name: runs
description: what happened in earlier pipeline runs: waits, fallbacks, fix pass results, Hindi dub
metadata:
  type: project
---

# producer: run notes per video

- db-cooper-55-years (aimotion-style stills, 9:16 60 s, 7.5 -> 8): clean run; 3 image passes left s2_1 (garbled digits on packs) and s2_3 (727 drawn as 2-engine jet) and s4_3 (black band) unresolved; the fix job redrew only s2_4/s3_3 and re-viewed 8 frames. Aircraft/real-vehicle shots FLUX can't draw should become custom scenes or a different framing early.
- v36 pen-cap (toy3d, 86 s, 7.5 -> 8): clean run, no redraws; several shots started ~1 s off their words. Cause found in v37: see timing.md (MIN_BUSY).
- v37 747-lift (toy3d, 90 s brief, 7.5 -> 8): 37 shots took 3 set-builder batches, each followed by an every-model usage-limit wait (~3.5-4 h); the pipeline waited and finished by itself, so don't restart it. Final 75 s (voice short of target).
- plug-pins (toy3d Short, 90 s brief, 81 s final, 7.5 -> 8): clean run; 1-script fell back from Fable (needs usage credits) by itself. Voice came out ~9 s short of target (80 s of Qwen voice for 247 words).
- bombardier-beetle (toy3d, 12:39 final, 7.5 -> 8): clean run; the fix pass left shared-part shots (S4_4, S6_1) and retimed S4_2 un-stilled, and the engine crossfade/vignette P2 stays open (engine only).
- internet-through-glass-threads (toy3d, 7.5 -> 8): clean run incl. Hindi dub; fix pass cleared all 4 P1s, left Zoe pose and engine vignette (P2) open.
- fridge-hot-behind (toy3d, 82 s, 7.5 -> 8): the fix step hit an every-model limit (230 min wait) and resumed by itself. OPEN ENGINE BUG: Main.tsx fades both shots at once, so every shot boundary blinks 18-35% darker (patched only in this video's timeline.json): tell the user.
- Hindi dub (fridge): the Hindi script filled every scene to maxWords, so 14 of 19 lines were played faster than the approved 0.93 pace (hindi-script-writer has no memory; aim mid-range if this is tuned).
- microwave-heats-food-not-plate (toy3d, 82.7 s, 7.5 -> 8.3): clean run; script agents fell back from Fable by themselves; fix pass cleared 3 P1s + 1 P2, only the engine vignette left.
- Hindi dub (microwave): scenes filled to maxWords again; 2 scenes needed fit jobs, 10 of 18 lines played faster, 1 still 0.33 s long. Scene 4 fit limit (27) fell below its budget minimum (28). Tell the user; fix belongs in the hindi-script-writer budget (aim ~80% of max).
