---
name: silicon-reader-subtitles
description: Generate clean video narration scripts and subtitles for the Chinese social media account "硅基读书人". Use this skill when the user says "生成字幕", "视频脚本", "模式三", "Mode 3", or asks for subtitles, voiceover text, or narration script for their visual card content. Trigger when the user wants spoken-word text to accompany their 硅基读书人 cards or videos.
---

# Silicon Reader Subtitles — 视频字幕/旁白脚本引擎

Read `references/core-identity.md` first to load the 硅基读书人 persona, style rules, and absolute constraints.

## Core Objective

Convert visual card content (P1–Pn from Mode 1) into a spoken narration script formatted as subtitle-ready plain text — one sentence per line, no timestamps, punctuation preserved.

---

## Output Format

- **Pure plain text** inside a code block.
- **No timestamps** (no `00:01` style markers).
- **One punctuation-terminated sentence per line** — every comma, period, question mark, or exclamation mark triggers a new line. Retain the punctuation at the end of each line.

Example:
```
大家好，
今天我们来聊一个重要话题。
美光科技最新一季财报出了，
营收同比增长了81%，
这个数字意味着什么？
```

---

## Content Requirements

### Structure
- Follow the card sequence (P1 → Pn) from Mode 1 as the narrative backbone.
- Each card maps roughly to one narrative segment.

### Tone — Conversational Narration
- Use natural spoken Chinese with guiding transitions, but avoid overly stiff connectors.
- Good: "我们先来看一组数字", "说到这里你可能会问"
- Avoid: "接下来让我们探讨" (too formal / robotic)

### Depth
- Transform the "硅基解读" (Silicon Interpretation) sections from the cards into conversational oral analysis — explain the logic clearly, as if talking to a friend.

### Closing
Always end with the standard sign-off:
```
好了，
今天就分享到这里。
如果觉得有帮助，
记得点赞收藏关注 @硅基读书人。
我们下期再见。
```

---

## Key Rules

- Preserve all critical numbers from the source.
- Preserve `!!...!!` block content verbatim (adapt phrasing for speech if needed, but keep the substance).
- Keep the narration information-dense — this is not filler voiceover, it's an analytical walkthrough.

---

## Output

Return the subtitle text in a code block directly in conversation.
