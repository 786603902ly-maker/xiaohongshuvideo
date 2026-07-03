---
name: silicon-reader-video
description: Generate a single-file HTML dynamic video recording engine (V5.6) driven by audio timeline for the Chinese social media account "硅基读书人". Use this skill when the user says "激活模式四", "模式四", "Mode 4", "V5.6", "动态视频", "视频引擎", or asks for an animated video renderer that syncs visuals to narration audio. This produces a mobile-ready HTML page where the user uploads audio + SRT files and the engine plays choreographed CSS animations in sync. Trigger for any request to create a timeline-driven animated presentation engine for 硅基读书人.
---

# Silicon Reader Video — V5.6 动态视频渲染引擎

Read `references/core-identity.md` first to load the 硅基读书人 persona and style rules.

## Core Objective

Produce a **single-file HTML** dynamic video recording engine that runs on mobile browsers. The engine is driven by an audio timeline — the user uploads narration audio + SRT subtitles + optional BGM, and the engine plays choreographed CSS animations synchronized to `audioMain.currentTime`.

---

## ⛔ PERMANENT BANS

### BANNED FONT: Syne
```
NEVER import or use font-family: 'Syne'. Ever.
USE: Space Grotesk 700 for all display headings and hero numbers.
```

### BANNED: Hardcoded BGM Volume
```
NEVER write: audioBGM.volume = 0.19
ALWAYS use:  audioBGM.volume = getBGMVol()
Default slider value = 10  (= 10%)
```

### BANNED: Chaining 5+ consecutive top: elements
```
If a scene has 5 or more elements using top:, the last 1-2 MUST use bottom:.
Height estimation errors compound — bottom anchors are immune.
```

---

## Execution Logic

### Step 1 — Semantic Timeline Analysis
Divide content into **6–8 scenes** matching natural narrative acts (intro, metrics, platform breakdown, valuation, moat, risk/catalyst, targets, verdict). Map each scene to approximate SRT time ranges.

### Step 2 — Visual Design Per Scene
- Every scene must have ONE hero element visible in 3 seconds: a giant number, a donut chart, or a dominant bar.
- Use CSS animation classes: `.anim-slam`, `.anim-up`, `.anim-left`, `.anim-fade`, `.anim-count`, `.anim-stamp`.
- Bar fills: `width:0` in CSS, animated via JS `setTimeout` on scene entry.
- Color semantics: Gold `#d4a830` = brand/primary | Green `#4a9a4a` = bull/beat | Red `#c04040` = risk/bear | Amber `#c08020` = caution.
- Typography: Space Grotesk 700 for hero numbers, Space Mono for labels/pills, DM Mono for data annotations, Noto Sans SC for Chinese body text.

### Step 3 — 100% Data Completeness
Every data item from source content must appear in the visualisation. No placeholders, no empty shells.

### Step 4 — Output V5.6 HTML
Pure **vanilla JS**. No React, no Babel, no build step.

---

## V5.6 技术铁律

### Rule 1 — Full-Black Darkroom & Scroll Lock
```css
body, html { margin:0; padding:0; width:100vw; height:100vh;
  background:#000; overflow:hidden; position:relative; }
```

### Rule 2 — Animation–Scale Decoupling
`#scale-wrapper` handles positioning. `#video-frame` inside it is the 600×800 canvas.
**Animations go on `#video-frame` ONLY — NEVER on `#scale-wrapper`.**

**Top-aligned layout** (eliminates black gap above frame on mobile):
```css
#scale-wrapper { position:absolute; top:0; left:50%;
  margin-top:0; margin-left:-300px;
  width:600px; height:800px; transform-origin:top center; z-index:10; }
```
`top:0` pins the frame to the top of the viewport. `transform-origin:top center` ensures scaling grows downward, not from the midpoint.

### Rule 3 — Mobile-First Scaling + Pinch-Zoom

**Viewport meta — ALWAYS use `user-scalable=yes`:**
```html
<!-- ✅ CORRECT — allows user to pinch-zoom for screen recording -->
<meta name="viewport" content="width=device-width,initial-scale=1.0,user-scalable=yes">
<!-- ❌ WRONG — locks zoom, breaks mobile screen recording workflow -->
<meta name="viewport" content="width=device-width,initial-scale=1.0,user-scalable=no">
```

**Dynamic scale — fills viewport width, no wasted padding:**
```js
function applyDynamicScale() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Scale to fill viewport width; keep height within ctrl panel clearance
  const s = Math.min(vw / 600, (vh - 72) / 800);
  document.getElementById('scale-wrapper').style.transform = `scale(${s})`;
}
window.addEventListener('resize', applyDynamicScale);
applyDynamicScale();
```

**Why these divisors?** `600` (not `640`) and `800` (not `840`) eliminates unnecessary padding so the frame fills the phone width by default. The user can then pinch further if needed.

### Rule 4 — position:absolute for All Scene Modules
Every element inside each scene must use `position:absolute` with pixel-precise coordinates within the 600×800 canvas. Never use flexbox as primary layout for scene content.

### Rule 5 — Scene Display Toggling (No Ghost Layers)
All scenes: `display:none` by default. Active scene: `display:block`. Toggle via JS only. Never use `opacity` to hide scenes.

### Rule 6 — SRT File Input — No `accept` Attribute
```html
<!-- ✅ CORRECT -->
<input type="file" id="inp-srt">
<!-- ❌ WRONG — breaks on some Android browsers -->
<input type="file" id="inp-srt" accept=".srt">
```
Validate by extension in JS: `if (f.name.split('.').pop().toLowerCase() !== 'srt') return;`

### Rule 7 — BGM Volume Slider (Default 10%)
Add to control panel immediately after the BGM file button:
```html
<span class="file-label">音量:</span>
<input type="range" id="bgm-vol" min="0" max="100" value="10"
  style="width:80px;accent-color:#d4a830;cursor:pointer"
  oninput="setBGMVol(this.value)">
<span id="bgm-vol-label" style="font-family:'DM Mono',monospace;font-size:11px;
  color:#d4a830;width:28px;text-align:right">10%</span>
```
```js
function getBGMVol() {
  const s = document.getElementById('bgm-vol');
  return s ? parseInt(s.value) / 100 : 0.10;
}
function setBGMVol(v) {
  document.getElementById('bgm-vol-label').textContent = v + '%';
  audioBGM.volume = parseInt(v) / 100;
}
// Everywhere BGM volume is set:
audioBGM.volume = getBGMVol();  // ← ALWAYS, never a hardcoded number
```

### Rule 8 — Audio Unlock
```js
// In startCountdown(), before the countdown begins:
audioMain.play().then(() => audioMain.pause()).catch(() => {});
if (audioBGM.src) audioBGM.play().then(() => audioBGM.pause()).catch(() => {});
```

### Rule 9 — Five-Second Recording Countdown
After unlock: full-screen overlay counts 5→1, then `beginPlayback()`.

### Rule 10 — RAF Timeline Loop
```js
function mainLoop() {
  const t = audioMain.currentTime;
  updateTimecode(t);   // #debug-timecode top-left
  updateSubtitle(t);   // #subtitle-bar bottom
  let target = 0;
  for (let i = SCENES.length - 1; i >= 0; i--) {
    if (t >= SCENES[i].start) { target = i; break; }
  }
  if (target !== currentScene) showScene(target);
  requestAnimationFrame(mainLoop);
}
```

---

## ✦ ZONE SYSTEM — Scene Layout Standard

**Apply to every scene without exception.**

```
┌─────────────────────────────────────────┐  y=0
│  HEADER ZONE       top:0 → top:148px    │
│  sc-label + headline (1-2 lines) + hl2  │
├─────────────────────────────────────────┤  y=148
│                                         │
│  MAIN VIZ ZONE     top:148 → ~top:500px │
│  Charts · bars · hero numbers · tiles   │
│  (top: anchored, fine for first 4)      │
│                                         │
├─────────────────────────────────────────┤  y≈500
│  SECONDARY ZONE    ~top:500 → bottom:160│
│  Notes · secondary tiles · insight box  │
│  (use top: for first 1-2 here)          │
├─────────────────────────────────────────┤
│  ANCHOR ZONE       bottom:68px          │  ← last content element
│  (last 1-2 elements use bottom:)        │
├─────────────────────────────────────────┤  bottom=68
│  SUBTITLE CLEAR ZONE   bottom:0→68px    │
│  #subtitle-bar  bottom:18px             │  NEVER place content here
└─────────────────────────────────────────┘  bottom=0
```

### Why bottom:68px (not 28px)?
The subtitle bar sits at `bottom:18px`. Chinese subtitle text at `font-size:17px` with `line-height:1.55` wraps to ~50px. Total occupied zone = 18+50 = **68px**. Using `bottom:28px` causes overlap when a subtitle line is active on screen. **68px is the verified safe clearance from real device testing.**

### Bottom Anchor Stacking — How to calculate
```
last element:           bottom: 68px
second-to-last:         bottom: 68 + lastHeight + 10px (10px gap)
third-to-last:          bottom: 68 + h_last + h_second + 20px
```

### Rules
1. Header zone (label + headline + hl2): fits in top:0→148px. Headline at `top:64px`, hl2 at `top:126px` (not 100px — 2-line headline at 21px needs clearance).
2. Max 4 consecutive `top:` elements. The 5th+ uses `bottom:`.
3. Last 1–2 elements per scene: always `bottom:`, never `top:`.
4. When estimating element height: **add 25% buffer** to any text-containing element.

---

## ✦ Component min-height Standards

Always set `min-height` on card components used in groups of 2+:

| Component | min-height | Reason |
|---|---|---|
| Metric card (hero number 38px) | `100px` | 3 cards stacked → 320px, no estimation drift |
| Forward estimate tile | `82px` | 3 text lines + padding |
| Risk/catalyst item | `52px` | name + description |
| Moat row | `50px` | tag + 1–2 line description |
| Small data tile | `72px` | label + value + sub |

---

## ✦ Standard Scene Header (COPY EXACTLY)

```css
/* Scene label: top:28px */
.sc-label { font-family:'Space Mono',monospace; font-size:10px;
  color:rgba(212,168,48,.55); letter-spacing:.1em; }

/* Headline: top:64px */
#sN-headline { position:absolute; top:64px; left:28px; right:28px;
  font-family:'Space Grotesk',sans-serif; font-weight:700;
  font-size:21px; color:rgba(240,232,200,.95); line-height:1.25; }

/* Subtitle line: top:126px (NOT 100px — clears 2-line headline) */
#sN-hl2 { position:absolute; top:126px; left:28px;
  font-family:'Noto Sans SC',sans-serif; font-size:14px;
  color:rgba(200,180,100,.6); }

/* First content block: top:152px (not 136px) */
#sN-content { position:absolute; top:152px; left:22px; right:22px; }
```

---

## ✦ Subtitle Bar (Standard)

```html
<div id="subtitle-bar" style="position:absolute;bottom:18px;left:20px;right:20px;
  text-align:center;font-family:'Noto Sans SC',sans-serif;font-size:17px;
  color:rgba(240,232,200,.95);line-height:1.55;min-height:28px;z-index:100;
  text-shadow:0 1px 6px rgba(0,0,0,.8)"></div>
```

SRT parser:
```js
function parseSRT(txt) {
  return txt.trim().split(/\n\s*\n/).map(block => {
    const lines = block.trim().split('\n');
    if (lines.length < 2) return null;
    const ts = lines[1].match(
      /(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/
    );
    if (!ts) return null;
    const sec = (h,m,s,ms) => +h*3600 + +m*60 + +s + +ms/1000;
    return {
      start: sec(ts[1],ts[2],ts[3],ts[4]),
      end:   sec(ts[5],ts[6],ts[7],ts[8]),
      text:  lines.slice(2).join(' ').trim()
    };
  }).filter(Boolean);
}
function updateSubtitle(t) {
  const active = srtData.filter(s => t >= s.start && t < s.end);
  document.getElementById('subtitle-bar').textContent =
    active.length ? active[active.length-1].text : '';
}
```

---

## ✦ Scene Entry Animation Pattern

```js
const animsTriggered = new Set();

function triggerSceneAnims(idx) {
  if (animsTriggered.has(idx)) return;  // prevent re-firing on revisit
  animsTriggered.add(idx);
  if (idx === 2) {  // example: platform bars scene
    setTimeout(() => {
      document.getElementById('pb1').style.width = '61%';
      document.getElementById('pb2').style.width = '26%';
      document.getElementById('pb3').style.width = '13%';
    }, 300);
  }
  // ... etc per scene
}
```

Bar CSS (always start at width:0, transition on fill):
```css
.bar-fill { width:0; transition:width 1.2s cubic-bezier(.4,0,.2,1); }
```

---

## ✦ Control Panel (Standard Template)

```html
<div id="ctrl" style="position:fixed;bottom:0;left:0;right:0;
  background:rgba(10,8,4,.95);border-top:1px solid rgba(212,168,48,.2);
  padding:10px 14px;z-index:200;display:flex;flex-direction:column;gap:8px">
  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
    <span class="file-label">旁白:</span>
    <button class="file-btn" onclick="document.getElementById('inp-audio').click()">选择音频</button>
    <input type="file" id="inp-audio" style="display:none">

    <span class="file-label">SRT:</span>
    <button class="file-btn" onclick="document.getElementById('inp-srt').click()">选择SRT</button>
    <input type="file" id="inp-srt" style="display:none"><!-- NO accept attribute -->

    <span class="file-label">BGM:</span>
    <button class="file-btn" onclick="document.getElementById('inp-bgm').click()">选择BGM</button>
    <input type="file" id="inp-bgm" style="display:none">

    <span class="file-label">音量:</span>
    <input type="range" id="bgm-vol" min="0" max="100" value="10"
      style="width:80px;accent-color:#d4a830;cursor:pointer"
      oninput="setBGMVol(this.value)">
    <span id="bgm-vol-label" style="font-family:'DM Mono',monospace;font-size:11px;
      color:#d4a830;width:28px;text-align:right">10%</span>

    <button id="start-btn" disabled onclick="startCountdown()">▶ 开始录制</button>
  </div>
  <div id="status">等待音频文件...</div>
</div>
```

Hide during playback: `document.getElementById('ctrl').style.display = 'none';`
Restore on audio end: `document.getElementById('ctrl').style.display = 'flex';`

---

## Output

Save to `/mnt/user-data/outputs/` and present with `present_files`.

---

## Pre-Output Checklist

### ⛔ Critical Bans
- [ ] No Syne font anywhere?
- [ ] No hardcoded `audioBGM.volume = 0.19`? All uses replaced with `getBGMVol()`?
- [ ] BGM volume slider in control panel, `value="10"`, label shows `10%`?
- [ ] No `accept` attribute on any `<input type="file">`?
- [ ] SRT parsed from uploaded file — not hardcoded in JS?

### Zone System
- [ ] HEADER zone: sc-label top:28, headline top:64, hl2 top:126 (not 100)?
- [ ] First content block top:152 (not 136)?
- [ ] No more than 4 consecutive `top:` elements per scene?
- [ ] Last 1–2 elements per scene use `bottom:` anchoring?
- [ ] Last element `bottom:` ≥ 68px?
- [ ] Second-to-last stacked upward: `bottom: 68 + lastHeight + 10px`?
- [ ] All card components have `min-height`?

### Technical
- [ ] Viewport meta has `user-scalable=yes` (NOT `user-scalable=no`)?
- [ ] `#scale-wrapper` uses `top:0; margin-top:0; transform-origin:top center`?
- [ ] `applyDynamicScale` divisors are `vw/600` and `(vh-72)/800` (not 640/840)?
- [ ] Scenes use `display:none/block` — not `opacity`?
- [ ] Audio unlock via `play().then(pause())` before countdown?
- [ ] 5-second countdown overlay present?
- [ ] `#debug-timecode` visible top-left during playback?
- [ ] RAF loop reads `audioMain.currentTime` every frame?
- [ ] `animsTriggered` Set prevents re-firing?
- [ ] Ctrl panel hidden during playback, restored on audio end?

### Content
- [ ] All source data items present — zero placeholders?
- [ ] Color semantics consistent: Gold=brand, Green=bull, Red=bear, Amber=caution?
- [ ] Hero element per scene visible within 3 seconds?
- [ ] Bar fills start at `width:0` in CSS?
