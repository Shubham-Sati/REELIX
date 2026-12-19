# Music mood samples
One 30-second sample per mood of config/music-moods.json, made by REELIX itself with ACE-Step (Apache-2.0) through
`python3 tools/music_samples.py` (tools/music.py, the pipeline's own music tool). FE-Reelix plays them in the channel form, so the
user can hear a mood before picking it for a channel. The mp3 files are not in git: run the script after setup (about 1 minute per
mood; never next to a video run). `--force` makes them again; give mood ids to make only those.
