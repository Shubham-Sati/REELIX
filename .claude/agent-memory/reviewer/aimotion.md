---
name: aimotion
description: Reviewer lessons for Wan / aimotion (3D AI motion) videos: clip drift, strangers, props, animal heroes, timing
metadata:
  type: feedback
---

# reviewer: Wan / aimotion clips
Always compare each clip (first, mid, end frame) with assets/images/<shot>.png. If the still is clean but the clip drifts, the fix is engine "image", not a redraw.

- v6 (Wan look): compare start and end frames of every shot; if people never move, the clips are missing from the render (stale timeline.json). Also check Wan tails for squatting, extra heads, confetti and colour shifts. Loudness (-16.5 LUFS) can't be fixed per video: flag as an engine fix.
- v11 meteorite-ai (aimotion): open assets/images/*.png AND the clip frames: if the picture is clean but the clip has faces/strangers/cuts, fix = engine "image", not a redraw. Also check picture-vs-word timing (Ann's shot arrived 1.5 s late).
- v23 first-humans-australia (Wan look): P0s were Wan clips adding a stranger's face (map, flood, hero intro). Scrub clip shots mid-shot and at the end, not just the first frame; compare against assets/images/<shot>.png, which is usually clean. Also check scene timing against the voice: scene 3 ran 4-7 s behind.
- v24 hazel-under-water (aimotion): for any animal hero compare every Wan clip to its still first (hook, 1 s, mid, end); drift to cat/fox/human faces made 28/30 clips P0 (score 3). Also check length against the brief (8:19 vs 10 min target).
- v25 hazel-s-first-dive (aimotion animal, 34 s, 5): a no-cast backdrop clip (s3_1, blurry water) became a human cartoon boy in Wan. Picture-check passes backdrops, so scrub EVERY clip incl. cast-less ones. Also check props through all clips (snorkel -> blob -> neck ring) and that the line's joke is drawn (seahorse tail never on grass).
- v26 ollie-s-favourite-rock (aimotion otter, 28 s, 6.5): no drift this time; the P1s were story verbs Wan never acted ("Clonk!" = clam held still, armpit pocket never shown, rock just appears). Strip 5 frames across each key-verb shot and ask "did the verb happen?". Also check lighting between same-scene clips (day -> sunset jump) and prop shape across shots (egg vs flat stone).
- v27 arlo-the-archerfish (aimotion fish, 32 s, 6): no species drift; Wan merged two cast members (beetle landed on Arlo = fish-with-beetle-hat) in a shot whose still had only passed the 4th picture check. Water jets often flow DOWN like a tap (miss, frog hits): check jet direction in every "shoot" beat. The catch payoff dropped the prey out of frame. -17.3 LUFS.
- v29 punch-ai-motion (aimotion shrimp, 93 s, 5): the stills were all clean (mint), but EVERY Wan clip recoloured the hero (grass-green, black-spotted orange clubs, added antennae), and two drifted at the joke/payoff (winged insect; prawn out of a vanished tank). Put each clip's mid frame next to its still in one hstack. Only 30% may become stills (2 of 7), so spend those on the P0s and use grade.json saturation for the colour drift.
- punch v4 test (aimotion shrimp, 90 s, 6.5): no species drift in 20 clips, but the hero swapped between 2-3 face/colour families across shots (googly-blue vs brown-red vs on-model pink pods) and flickered inside one clip (s3_3). Group shots by face family in one grid. Payoff end clip was frozen (no punch): fix = reuse the hook's punch clip as a callback. Check redraws.json first: 4 P1 shots were at the 2-redraw cap.
