# sound-designer: sfx placement

- Video 1 had no sound effects at all; reviewers found it flat. Whooshes on cuts and one hit on the reveal are the minimum.
- Read word times in captions.json before placing loud effects; put hits/impacts in the pause before a stressed word, not on it.
- Effects are long: the impact is 0.94 s, so one starting 0.2 s before "The" ran over "failed." and masked it (v4). The whole effect must fit in the gap, or start right after the word ends at volume ≤0.35.
- Sync object sounds with the shot that shows the object, not the word before it: v4's ceiling hit played on "box." before the ceiling shot; it belonged at "hit the ceiling" (19.6 s).
- Storyboard has no shot times; only scene cuts are known (first line start of each scene in lines.json). Anchor whooshes there and kinetic-text hits at the shot's start (a hit at t=0.05 before the first word works).
- Ambience files (fire, crowd, wind) are ~3 s long: one per scene, starting more than 0.2 s from any whoosh or hit.
- Density that worked: 10 effects in a 25 s short and 12 in a 29 s short (3 whoosh, 2 hit, riser, heartbeat, fire/wind/wind/crowd ambience) stayed under the voice, not cluttered. The riser fits the line before the final scene's cut.
- Long 5-min video (v: village-to-city): 56 effects, mostly whoosh-soft 0.35 at every line-group cut (0.25 s early), whoosh 0.4 on scene cuts, riser before the big scene turn, crowd/wind/fire/engine ambiences; skipped whoosh where riser/jingle already sat within 0.2 s.
- 9.4-min video (first-humans-australia): 83 effects, same recipe as v: village-to-city: whoosh-soft per line-group cut, whoosh per scene cut, risers before 1300-people reveal; short kinetic hit placed after the stressed number, not on it.
- 2.5-min deer video: 19 effects (9 whoosh on scene cuts, riser into the payoff line, hit after the answer word, wind/crowd ambience). When a recorded accent sits on a cut, the whoosh slides later; check the 0.2 s gap.
- 86 s explainer (earths-core): 14 effects, whoosh on 5 scene cuts, hit/glass placed after the stressed words 'Earthquakes!', 'Boom!', 'No!' (word ends in captions.json, not line start); riser at the last line into the loop; sound-word shots get the effect ~0.1-0.4 s after the word.
- 85 s Lego explainer (pen cap): 14 effects; small soft/metal recorded thuds (0.3-0.35) right after the action word suit object shots; no ambience in plain-studio sets; a spoken 'Whoosh!' gets the cut whoosh in the pause before it.
- 74 s Lego explainer (400-ton plane): 12 effects (5 whoosh-soft cuts, hit at t=0.02, heartbeat under the quiz, riser after the cut whoosh ending on "wheels", pizzicato jingle after "runway!"); a spoken "Whoosh!" again took the whoosh in the pause before it.
- 80 s Lego explainer (plug pins): 14 effects; captions.json word times drift on sound words ('Click!'), so find real pauses with ffmpeg silencedetect (-35dB, d=0.08) on voice.wav and put object hits there; no ambience in studio sets.
- 80 s Lego explainer (fridge heat): 15 effects; silencedetect pauses placed every object accent; where a slap/snap sat right before a scene cut, keep only the cut whoosh.
- 81 s Lego explainer (microwave): 18 effects; a spoken 'Ding!' got the ding right after it (~0.3 s into the line); captions.json drifts badly on sound words, trust silencedetect + lines.json.
- 82 s Lego explainer (woodpecker): 14 effects; riser 2 s ending exactly at the 'Thunk!' word, the recorded wood hit placed in the silencedetect pause right after it; no cut whoosh where the riser ends (0.2 s rule).
