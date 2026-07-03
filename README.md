# xiaohongshuvideo

Renders the 硅基读书人 "Mode 4" video engine straight to a finished `.mp4` —
headless Chromium plays the real HTML animation timeline while a CDP
screencast captures it, then ffmpeg muxes in the real narration/BGM audio.
No phone, no screen recording, no re-encode through a screen recorder.

## Pipeline

Modes 1–3 (image cards, 小红书 copy, narration script) stay in Claude.ai
chat — pure content/design generation, no benefit from local tools. Only
Mode 4 (the video) moved here, because it's the one step that needs real
tools: ffmpeg, a headless browser, exact frame timing.

```
Claude.ai chat                 external TTS/subtitle site       Claude Code (this repo)
──────────────                 ─────────────────────────       ───────────────────────
Mode 1 → cards.html      ┐
Mode 2 → 小红书 copy       │
Mode 3 → narration script ┴──► audio.mp3 + captions.srt  ──►   attach cards.html (optional,
                                (+ bgm.mp3 optional)             for palette/content continuity)
                                                                 + audio.mp3 + captions.srt
                                                                 + bgm.mp3
                                                                        │
                                                                        ▼
                                                      .claude/skills/silicon-reader-video-render
                                                        1. reads cards.html for palette + content
                                                        2. generates the HTML engine
                                                        3. runs scripts/render.mjs
                                                        4. hands back final.mp4
```

See `.claude/skills/silicon-reader-video-render/SKILL.md` for the full
generation + render instructions, and `reference-skills/` for the original
four chat-only skill packages (kept for reference — Modes 1–3 are unchanged).

## Using this from claude.ai/code (no local terminal needed)

If you mostly work from the Claude.ai website in Chrome: **Claude Code has a
web version** at claude.ai/code — you don't need a terminal or to install
anything locally. Day-to-day flow:

1. In regular Claude.ai chat: run Mode 1 (cards), Mode 2 (copy), Mode 3
   (narration script) exactly as you do today. Download the cards HTML file
   and copy the narration script out.
2. Take the narration script to your external TTS/SRT tool, get back
   `audio.mp3` (+`bgm.mp3` if used) and `captions.srt`.
3. Go to claude.ai/code, open (or create) a session on this repo, and attach
   the cards HTML + audio + srt + bgm files to your message. Ask it to
   generate and render the video.
4. Claude Code runs the skill above and gives you back the finished
   `.mp4` directly in the browser — download it and post it.

## Manual render (once the HTML + audio + srt exist)

```bash
npm install                     # once per checkout
node scripts/render.mjs \
  --html   output/<slug>/engine.html \
  --audio  path/to/narration.mp3 \
  --srt    path/to/captions.srt \
  --bgm    path/to/bgm.mp3 \
  --out    output/<slug>/final.mp4
```

Flags: `--scale` (default 2 → 1200×1600 final frame), `--countdown` (default
5, must match the HTML's countdown overlay length), `--fps` (default 30),
`--bgm-volume` (default 0.10, must match the HTML's BGM slider default).

Requires a full `ffmpeg` (with libx264 + aac encoders) on PATH:
```bash
apt-get update && apt-get install -y ffmpeg
```
(The ffmpeg bundled with Playwright itself is a stripped-down build used
only for its own internal video recording and can't encode H.264/AAC.)

## Smoke test

A synthetic fixture (`scripts/smoke-test/`) exercises the whole pipeline
without needing a real generated video or real narration — useful for
verifying the render script still works after any change:

```bash
npm run smoke-test
```
