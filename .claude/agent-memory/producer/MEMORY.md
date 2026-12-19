# producer memory
Lessons from earlier videos. Add 1-3 short, specific lessons after each video; keep this file under 60 lines (merge or drop old ones).

- AI motion (Wan clips: run time, drift, fix-job cost, stills cap, stale timeline): see aimotion.md (read before running or reviewing an aimotion video)
- Blocked from their own MEMORY.md (lessons only in logs/, the memory stage must copy them): reviewer, sound-designer, animator, visual-artist. The cast stage (4c) also had no Bash, so cast.json refs point at characters/_cuts/... instead of characters/<name>.png.
- Parallax always ghosts on people: the layers stage (4b) writes only s*_fg.png and the background is the untouched original, so the person shows twice when the cut-out moves (v4: all 3 parallax shots, P0). Until a background-inpaint step exists, have person shots use engine "image".
- FLUX pictures and redraws: see flux.md (read before the image stages, redraws or fix-job redo planning)
- 3D scenes: see 3d.md (read before building custom 3D scenes or reviewing a 3D video)
- Timing faults (shot timing vs spoken words, retimes, fix-job checks): see timing.md (read before reviewing a fix job)
- India map: the first build used the line-of-control outline; it was swapped mid-run for library/maps/ne_10m_admin_0_countries_ind.geojson. Still open in code: tools/map.py and tools/asset_library.py don't use or fetch that file. Tell the user.
- Run notes (waits, model fallbacks, fix-pass results, Hindi dub): see runs.md (read before a run or when a step stalls or fails)
- OPEN ENGINE BUGS (tell the user): Main.tsx cross-fade dims every cut 18-35% (seen again in microwave, set-builder measured ~30%); vignette greys pale toy3d sets.
- blood-falls (toy3d 9:16): scene 6 timeline ran ~2 s behind voice and 3 shots had been stretched to >= 3 s; the pipeline's review fix then re-cut it with no change to total length. Fix pass cost one re-render (91.7 s video); P1 timing + colour-state fixes got 7 -> 8. Unresolved: S1_0 glacier face still red-on-grey; S4_0 water not dark (sky haze).
