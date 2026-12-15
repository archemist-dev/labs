# shorts-rustmotion (trial)

A trial of [rustmotion](https://github.com/LeadcodeDev/rustmotion) 0.8.1 for Shorts: one Rust binary that renders a
video from a JSON scenario, with no browser and no Node.js. The Shorts themselves are still made with Remotion in
`../shorts/`; this folder holds the same Short built a second time, to compare.

## What was built

`09-cold-cache/gen.py` writes `scenario.json` for the week 8 Short "Who pays the refill": the same narration, word
timings, numbers (`../shorts/src/shorts/09-cold-cache/data.json`) and stage as the Remotion version (visuals v3).

```
python 09-cold-cache/gen.py
rustmotion icons prefetch -f 09-cold-cache/scenario.json
rustmotion --allow-remote-fonts render -f 09-cold-cache/scenario.json -o ../shorts/out/08-short1-en-rustmotion.mp4
```

The narration (`../shorts/public/audio/08-short1-en.wav`) and the sound bank are not in git, as for Remotion.

## Result (2026-12-15, the same PC, the same 49.9 s Short)

| | Remotion | rustmotion 0.8.1 |
|---|---|---|
| Full render | 31.8 s | 10.8 s |
| One still | about 5 s | about 0.2 s |
| File size | 4.3 MB | 1.9 MB |
| Safe zones (`tools/safezone.py`) | clean | clean |

What it does well: fast stills make layout rounds quick; `validate` catches unknown fields and text too small to
read on a phone; absolute positions, dashed borders, Google fonts, Iconify icons (Redis, PostgreSQL), audio tracks.

What it lacks for these Shorts, in 0.8.1:
- No code: a scenario is data. State over time (20 connection slots, a counter, a phone screen) becomes one element
  per state with `start_at`/`end_at`; this Short is about 600 components, written by a Python script.
- Captions light only the word being spoken; the Remotion captions keep the spoken words lit.
- `text-decoration: line-through` validated but was not drawn; the struck price is a drawn line.
- No three.js: the 3D stages and the 3D covers of the other Shorts cannot be moved over as they are.
- The README on GitHub describes an older schema (`size`, `position: {x, y}`); `rustmotion schema` and
  `rustmotion skills show <rule>` are the reference. Never run `rustmotion skills install` in the vault: it writes
  `.claude/skills/` and `CLAUDE.md`.

## Install on Windows (what it took)

- Rust 1.82 was too old (a dependency needs edition 2024): `rustup toolchain install 1.100.1 --profile minimal`,
  then `cargo +1.100.1 install rustmotion --version 0.8.1 --locked`. The default toolchain stays as it was.
- The build needs `libclang.dll`: the `libclang` wheel from PyPI holds one; point `LIBCLANG_PATH` at its folder.
- The prebuilt Skia expects a newer MSVC toolset than 14.42 (`__std_search_1` is missing at link time). Updating
  Visual Studio 2022 fixes it; for the trial a 12-line C stand-in was linked in with
  `RUSTFLAGS="-C link-arg=<path>/shim.obj"`.
- A small project (16 stars, about 270 downloads on 2026-12-15): pin the version.
