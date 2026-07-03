---
name: silicon-reader-video-render
description: Claude Code version of the 硅基读书人 "Mode 4" video engine. Use when the user provides narration audio + an SRT file (+ optional BGM, + optional Mode 1 cards HTML for design continuity) and asks to generate the final 硅基读书人 video, "渲染视频", "生成视频", "模式四", "Mode 4", or wants an MP4 produced directly instead of screen-recording a phone. Builds the same timeline-driven HTML engine as the chat skill, then renders it straight to MP4 via this repo's scripts/render.mjs (headless Chromium + ffmpeg) — no manual screen recording step.
---

# Silicon Reader Video Render — Claude Code Edition

This is the same V5.6 video engine as the chat-only `silicon-reader-video`
skill, adapted so Claude Code can go straight from (audio + SRT + BGM) to a
finished `.mp4` — no phone, no screen recording, no re-encode through a
screen recorder.

Read, in order:
1. `references/core-identity.md` — 硅基读书人 persona/tone rules (identical to the other three chat skills; nothing to adapt here).
2. `references/video-engine-rules.md` — the full HTML/CSS/JS generation ruleset (identical to the chat skill's rules, with a few callouts on which constants the render script depends on).

---

## Step 0 — Design Continuity from Mode 1 (NEW — Claude Code only)

Modes 1–3 (cards, copy, narration script) run in Claude.ai chat, in a
**separate session** from this one. There is no shared conversation memory
between that chat and this Claude Code session — so the video's palette and
content don't carry over automatically. They have to be handed off as a
file.

**If the user attaches the Mode 1 cards HTML file** (the single-file HTML
app downloaded from the chat session that generated the 小红书 image cards):

1. Read that HTML file directly (it's plain JS — no build step, so
   everything is visible in the source).
2. Extract the exact palette by finding the top-level color constants (look
   for assignments like `const A = '#...'`, `GRN =`, `RED =`, `AMB =`,
   `BG =`, `TX =`, `SB =` — names may vary slightly per generation, but the
   cards skill always defines a small set of hex constants near the top of
   the script). Use these exact hex values for the video's Gold/Green/Red/
   Amber/background/text roles instead of the engine's own defaults
   (`#d4a830` / `#4a9a4a` / `#c04040` / `#c08020`).
3. Extract the per-card structured content in card order: each card's title
   (passed to `bigTitle()`), hero numbers (passed to `hero()`), data tile
   values (`dataTile()` args), bar values (`hBar()` args), and insight text
   (`mkInsight()` body). This is the ground truth for what each scene should
   say and show — use it instead of re-deriving content from raw article
   text, and instead of the engine's own generic scene templates.
4. Map cards to scenes roughly 1:1 (a card that doesn't fit the SRT's pacing
   can be split or merged with an adjacent one, but the content and numbers
   must still trace back to a specific card — same data-fabrication ban as
   Mode 1: never invent a number that wasn't in the cards or the source SRT
   text).

**If no cards HTML is attached**, fall back to the engine's own defaults and
derive scene content directly from the narration/SRT text, same as the chat
skill does today.

This step is why it's worth asking the user, before generating, whether they
have the Mode 1 cards file handy — it's the one artifact that carries the
"visual decisions" across the chat → Code boundary.

---

## Steps 1–4 — Generate the HTML Engine

Follow `references/video-engine-rules.md` exactly (scene analysis, zone
system, component library, permanent bans, control panel IDs). The only
difference from the chat skill: if Step 0 produced a palette/content
manifest, use it as the source of truth for colors and text instead of the
engine's own defaults.

Save the generated file as `output/<slug>/engine.html` in this repo (create
the directory if needed; pick `<slug>` from the content, e.g. a company name
or topic).

---

## Step 5 — Render to MP4 (NEW — replaces "screen record on phone")

Requires the user to have already attached (or placed in the repo):
narration audio (mp3/wav), the SRT file, and optionally a BGM file. These
come from whatever external TTS/subtitle tool the user runs Mode 3's
narration script through — Claude Code doesn't generate audio itself.

```bash
npm install   # only needed once per checkout
node scripts/render.mjs \
  --html   output/<slug>/engine.html \
  --audio  <path to narration audio> \
  --srt    <path to srt file> \
  --bgm    <path to bgm file>      \  # optional
  --out    output/<slug>/final.mp4 \
  --scale  2                        \  # 2x = 1200x1600 final frame, crisp on phone screens
  --countdown 5                     \  # must match the HTML's actual countdown length
  --bgm-volume 0.10                    # must match the HTML's default BGM slider value
```

What this does (see `scripts/render.mjs` for the implementation): launches
headless Chromium, attaches the audio/SRT/BGM files to the HTML's own file
inputs (the same `change` events a human clicking "选择音频" would fire — the
HTML needs zero modification for this), clicks the start button, captures
the real-time playback via a CDP screencast, then uses ffmpeg to assemble
the frames, trim the countdown, mix narration+BGM at the right ratio, and
mux it all into a single H.264/AAC `.mp4`.

After it finishes, `ffprobe` the output to sanity-check duration/resolution
before handing the file back:

```bash
ffprobe -v error -show_entries format=duration \
  -show_entries stream=codec_type,codec_name,width,height -of default=noprint_wrappers=1 \
  output/<slug>/final.mp4
```

Confirm: duration ≈ narration length, video is H.264 at the expected
`600*scale : 800*scale` resolution, audio is AAC. Then present the finished
`output/<slug>/final.mp4` to the user — this is the deliverable, not the
HTML file.

### If `ffmpeg` isn't installed
`scripts/render.mjs` shells out to a system `ffmpeg` (needs libx264 + aac
encoders — the Playwright-bundled ffmpeg does NOT have these). Install it
once per environment:
```bash
apt-get update && apt-get install -y ffmpeg
```

### Troubleshooting
- **Render hangs / times out waiting for playback to end**: the script
  detects "done" purely from `#ctrl`'s `display` flipping `none` → `flex`
  (see references/video-engine-rules.md's Control Panel section). If the
  generated HTML changed that contract, the render will time out — check
  the HTML matches the control-panel template exactly.
- **Chromium launch fails with "Executable doesn't exist"**: the installed
  `playwright` npm version doesn't match the pre-baked browser revision.
  `scripts/render.mjs` already falls back to the pre-installed Chromium
  under `$PLAYWRIGHT_BROWSERS_PATH`; if that still fails, check
  `/opt/pw-browsers` for the actual `chromium-*` directory name.
- **Video/audio out of sync or trimmed wrong**: check `--countdown` matches
  the HTML's actual countdown overlay duration (Rule 9).
