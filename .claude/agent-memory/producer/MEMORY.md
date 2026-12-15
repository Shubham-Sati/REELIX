# producer memory
Lessons from earlier videos. Add 1-3 short, specific lessons after each video; keep this file under 60 lines (merge or drop old ones).

- AI motion (Wan clips: run time, drift, fix-job cost, stills cap, stale timeline): see aimotion.md (read before running or reviewing an aimotion video)
- Blocked from their own MEMORY.md (lessons only in logs/, the memory stage must copy them): reviewer, sound-designer, animator, visual-artist. The cast stage (4c) also had no Bash, so cast.json refs point at characters/_cuts/... instead of characters/<name>.png.
- Parallax always ghosts on people: the layers stage (4b) writes only s*_fg.png and the background is the untouched original, so the person shows twice when the cut-out moves (v4: all 3 parallax shots, P0). Until a background-inpaint step exists, have person shots use engine "image".
- FLUX pictures and redraws: see flux.md (read before the image stages, redraws or fix-job redo planning)
- 3D scenes: see 3d.md (read before building custom 3D scenes or reviewing a 3D video)
- Timing faults (shot timing vs spoken words, retimes, fix-job checks): see timing.md (read before reviewing a fix job)
- db-cooper-55-years (aimotion-style stills, 9:16 60 s, 7.5 -> 8): clean run; 3 image passes left s2_1 (garbled digits on packs) and s2_3 (727 drawn as 2-engine jet) and s4_3 (black band) unresolved; the fix job redrew only s2_4/s3_3 and re-viewed 8 frames. Aircraft/real-vehicle shots FLUX can't draw should become custom scenes or a different framing early.
- v36 pen-cap (toy3d, 86 s, 7.5 -> 8): clean run, no redraws; several shots started ~1 s off their words. Cause found in v37: see timing.md (MIN_BUSY).
- v37 747-lift (toy3d, 90 s brief, 7.5 -> 8): 37 shots took 3 set-builder batches, each followed by an every-model usage-limit wait (~3.5-4 h); the pipeline waited and finished by itself, so don't restart it. Final 75 s (voice short of target).
- plug-pins (toy3d Short, 90 s brief, 81 s final, 7.5 -> 8): clean run; 1-script fell back from Fable (needs usage credits) by itself. Voice came out ~9 s short of target (80 s of Qwen voice for 247 words).
- India map: the first build used the line-of-control outline; it was swapped mid-run for library/maps/ne_10m_admin_0_countries_ind.geojson. Still open in code: tools/map.py and tools/asset_library.py don't use or fetch that file. Tell the user.
- bombardier-beetle (toy3d, 12:39 final, 7.5 -> 8): clean run; the fix pass left shared-part shots (S4_4, S6_1) and retimed S4_2 un-stilled, and the engine crossfade/vignette P2 stays open (engine only).
