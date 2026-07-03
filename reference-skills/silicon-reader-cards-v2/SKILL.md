---
name: silicon-reader-cards-v2
description: Generate 3:4 aspect-ratio visual info-card sets as a single-file HTML app for the Chinese social media account "硅基读书人". Use this skill whenever the user provides deep content (earnings analysis, stock valuation, investment notes, AI/tech notes, book notes) and wants it turned into downloadable visual cards, or when the user says "生成图卡", "做图卡", "可视化", or simply pastes article content without specifying a mode. This is the DEFAULT mode for the 硅基读书人 content system. Also trigger when the user mentions "模式一", "Mode 1", or "silicon reader cards".
---

# Silicon Reader Cards — 硅基风格可视化图卡引擎 v6.3

> **v6.3 更新（2026-06-26）**：强化"可视化优先"为硬性要求（每张内页卡片必须有图表级hero visual，不能只有文字bullet）；新增色板轮换规则（同一对话内连续生成多套图卡时禁止重复使用同一色板）；新增标题高亮规则（主标题必须用 `bigTitle()` 对关键词做色块高亮）；新增"数据框关联性"检查（每个 dataTile 必须服务于该卡片的硅基解读结论，禁止放无关装饰性数字）；新增 Rating/Progress Ladder 与 Badge Grid 两个组件。

Read `references/core-identity.md` first to load the 硅基读书人 persona, style rules, and absolute constraints.

## Core Objective

Transform content into **visual-first**, high-information-density cards at **3:4 aspect ratio (600×800 px)**, delivered as a **single-file HTML app** with PNG download. Cards are designed for **mobile viewing on 小红书**. Every card must pass: "is the key insight visible in 3 seconds without reading?"

---

## ⛔ PERMANENT BANS — READ BEFORE WRITING A SINGLE LINE OF CODE

### BANNED FONT: Syne
```
NEVER import or use font-family: 'Syne'. Ever. Under any circumstances.
USE: Space Grotesk for all display headings and hero numbers.
```

### BANNED COLOR PALETTE: Dark Blue-Black AI Aesthetic
```
#0a0a0f  #070712  #050508  #0d0d1a  — BANNED
Any near-black background with blue undertone — BANNED
Cyan/teal glow effects — BANNED
```

### BANNED: Low-Contrast Text
```
Gray text (#555–#999) on dark background — BANNED
Muted opacity < 0.55 on bg darker than #333 — BANNED
rgba(white,.3) or rgba(white,.4) body text on dark bg — BANNED
```
**Contrast rule:** Body text on dark bg ≥ rgba(255,255,255,.70). Hero numbers: always full-strength accent color.

---

## ⛔ CRITICAL BUG #0: Data Fabrication — ABSOLUTE PROHIBITION

**This is the highest-priority rule. No visual quality consideration overrides it.**

### The Problem
When source content lacks a specific data point needed to fill a visual element (e.g., a comparison bar chart needs 5 companies but the source only provides 2), the temptation is to infer or estimate the missing values. **This is fabrication. It is prohibited.**

### Real Example of What Went Wrong
A peer P/E bar chart was designed with 5 rows: TSMC / Broadcom / ASML / NVIDIA / 行业均值.  
The source document only provided: **TSM ~25x**, **行业均值 41.9x**, **同业均值 56.1x**.  
Individual P/E values for AVGO (30x), ASML (35x), NVDA (38x) were invented to fill the chart.  
These numbers were wrong and had no source — a direct violation of the 硅基读书人 data integrity standard.

### The Rule: Data-Constrained Design

**Step 1 — Source audit BEFORE designing any chart.**  
For every data point a visualization will display, ask: "Is this number explicitly stated in the source material?"

**Step 2 — If the data does not exist in the source, do NOT display it.**  
Do not estimate. Do not use "common knowledge." Do not round to plausible values.  
Instead: **redesign the chart to fit the data that exists.**

```
❌ Source has 3 data points → design a 5-bar chart → invent 2 values
✅ Source has 3 data points → design a 3-bar chart → use exactly those 3 values
```

**Step 3 — Label uncertain data explicitly.**  
If the source itself marks something as "待验证" or "估", carry that label into the card.

### Data Source Traceability Checklist (run BEFORE coding each card)

For every number that will appear on any card, verify:

| Check | Question |
|---|---|
| **Exists in source?** | Is this exact number stated in the provided document? |
| **Not inferred?** | Am I displaying the number itself, not a calculation the source didn't make? |
| **Not rounded beyond recognition?** | Is rounding so aggressive it changes the meaning? |
| **Uncertainty carried forward?** | If source says "待验证", does the card say so too? |

If any check fails → remove or redesign the element. Never display the data.

### What to Do When Data is Insufficient for a Planned Visual

| Situation | Wrong action | Correct action |
|---|---|---|
| 5-bar chart, only 3 values in source | Invent 2 values | Make a 3-bar chart |
| Comparison box needs a number not in source | Use "industry knowledge" | Remove the box, add a different sourced metric |
| Table needs a row with no source data | Leave blank or use "N/A" as filler | Remove the entire row |
| Trend line needs historical data points | Estimate from memory | Show only the data points explicitly in source |

---

## ⛔ CRITICAL BUG #1: Text Rendering — EMPTY BOX SYNDROME

**The most common failure mode: white/blank boxes with no visible content.**

**Root cause:** Passing children as the second argument to `.appendChild()` — they are silently IGNORED by the browser.

```javascript
// ❌ BROKEN — D() creates an empty div; [T(text)] is passed as 2nd arg to appendChild and silently discarded
parent.appendChild(D({ fontSize:'16px', color:A }), [T('25x')]);
// ❌ BROKEN — same problem even with direct text node
parent.appendChild(D({ color:SB }), [document.createTextNode('hello')]);
```

**The ONLY safe text patterns — use exclusively:**

```javascript
// ✅ PATTERN 1 — TXT() helper (use for all text elements)
function TXT(text, styles={}) {
  const el = D(styles);
  el.textContent = text;
  return el;
}
parent.appendChild(TXT('25x', { fontFamily:"'Space Grotesk',sans-serif", fontWeight:'700', fontSize:'48px', color:A }));

// ✅ PATTERN 2 — direct textContent after creation
const el = D({ fontSize:'16px' });
el.textContent = 'Hello';
parent.appendChild(el);

// ✅ PATTERN 3 — innerHTML for mixed bold+normal (e.g. bullet with label prefix)
const t = D({ flex:'1', fontFamily:"'Noto Sans SC',sans-serif", fontSize:'15px', color:TX, lineHeight:'1.6', wordBreak:'keep-all' });
t.innerHTML = `<span style="font-weight:700;color:${A}">${boldLabel}：</span>${normalText}`;
parent.appendChild(t);
```

**If you want D() to accept children, implement it explicitly:**
```javascript
function D(st={}, ch=[]) {
  const e = document.createElement('div');
  Object.assign(e.style, st);
  (Array.isArray(ch)?ch:[ch]).forEach(c => { if(c!=null) e.appendChild(typeof c==='string'?document.createTextNode(c):c); });
  return e;
}
// Then both args go to D(), not to appendChild:
parent.appendChild(D({ fontSize:'16px' }, [T('text')]));  // ← correct
```

---

## ⛔ CRITICAL BUG #2: Blank PNG Download Fix

**Root cause:** Sandboxed browsers (Claude.ai) skip rendering elements outside the visible viewport.

```javascript
// ✅ CORRECT — capture the live visible element directly
async function downloadCard(idx) {
  show(idx);                           // navigate so card is live and visible
  const el = container.firstChild;     // grab already-rendered DOM node
  await document.fonts.ready;
  await new Promise(r => setTimeout(r, 400));  // let fonts & paint settle
  const png = await htmlToImage.toPng(el, { pixelRatio:2, cacheBust:true, width:600, height:800 });
  const a = document.createElement('a');
  a.href = png; a.download = `card-p${idx+1}.png`; a.click();
}
async function downloadAll() {
  for (let i = 0; i < cardFns.length; i++) {
    await downloadCard(i);
    await new Promise(r => setTimeout(r, 700));
  }
  show(0);  // restore first card after bulk download
}
// ❌ WRONG — position:fixed offscreen always produces blank PNG
el.style.position = 'fixed'; el.style.top = '-9999px';
```

---

## ⛔ CRITICAL BUG #5: Text Wrapping & Orphaned Words in Constrained Containers

**This is the most common visual defect in multi-column and inline-badge layouts.**

### Symptom
Short trailing tokens (units, suffixes, abbreviations) wrap onto a new line alone — e.g.:
- `"+13% cc"` → `+13%` on line 1, `cc` alone on line 2
- `"$402 / $600"` → `$402 /` on line 1, `$600` alone on line 2
- `"Azure 增速向 45%+"` → `增速向` on line 1, `45%+` alone on line 2 (orphaned in narrow column)

These appear invisible or broken in the PNG export even when they look acceptable in the browser preview.

---

### Root Causes & Fixes

#### Cause A — Inline label with space-separated suffix in a flex container

When a label like `"+13% cc"` or `"YoY +22%"` is placed in a flex child without `whiteSpace:'nowrap'`, the browser treats the space as a valid break point, especially at 2x pixelRatio.

```javascript
// ❌ WRONG — "cc" or unit wraps to next line at 2x
TXT('+13% cc', { fontFamily:"'Space Grotesk'", fontWeight:'700', fontSize:'12px', color:GRN })

// ✅ CORRECT — nowrap + flexShrink:0 locks the label as one unit
TXT('+13% cc', { fontFamily:"'Space Grotesk'", fontWeight:'700', fontSize:'12px',
  color:GRN, whiteSpace:'nowrap', flexShrink:'0' })
```

**Rule:** Any short label, pill text, badge, metric suffix, or YoY annotation placed inside a flex row MUST have both `whiteSpace:'nowrap'` AND `flexShrink:'0'`.

---

#### Cause B — Two values joined with " / " or "→" in a single TXT node

When `"$402 / $600"` is a single string at `fontSize:'20px'` inside a `flex:'1'` container, the browser can break at the space around `/`. At `pixelRatio:2` the effective render width is halved, triggering the break earlier than expected.

```javascript
// ❌ WRONG — "$600" wraps and collides with the label below it
TXT('$402 / $600', { fontSize:'20px', textAlign:'right' })

// ✅ CORRECT — split into a flex row of three atomic nodes
const priceRow = D({ display:'flex', gap:'6px', alignItems:'baseline', justifyContent:'flex-end' });
priceRow.appendChild(TXT('$402', { fontFamily:"'Space Grotesk'", fontWeight:'700', fontSize:'20px', color:TX, lineHeight:'1' }));
priceRow.appendChild(TXT('→',   { fontFamily:"'Space Mono'",    fontSize:'12px',  color:SB, lineHeight:'1' }));
priceRow.appendChild(TXT('$600', { fontFamily:"'Space Grotesk'", fontWeight:'700', fontSize:'20px', color:GRN, lineHeight:'1' }));
```

**Rule:** Never join two meaningful values with a separator character inside one `TXT()` node when the container width is shared (flex). Always split into separate nodes. Apply `whiteSpace:'nowrap'` to each value node.

---

#### Cause C — Bullet body text in narrow columns (half-width boxes)

When a card uses a side-by-side split (`display:'flex'; gap:10px`) with two `flex:'1'` children, each column is only ~270px wide. At `fontSize:'12px'` in Noto Sans SC, ~11–12 Chinese characters per line. Long bullet items (>22 chars) will wrap, and short trailing phrases (e.g. `"45%+"`, `"$35B"`) end up alone on the last line.

```javascript
// ❌ WRONG — 12px in half-width column causes orphaned last tokens
TXT(item, { fontSize:'12px', lineHeight:'1.5' })

// ✅ CORRECT — 11px gives ~1-2 extra chars per line, preventing orphan at common wrap points
TXT(item, { fontSize:'11px', lineHeight:'1.55', wordBreak:'keep-all' })
```

**Rule:** In any layout where text renders inside a column narrower than 300px (half-card splits, side-by-side tiles), cap bullet body text at `fontSize:'11px'`. Do not use 12px in half-width contexts.

---

### Universal Nowrap Checklist — Apply to ALL of These

| Element type | Required properties |
|---|---|
| YoY / growth badge (e.g. `+40% cc`, `−22%`) | `whiteSpace:'nowrap'`, `flexShrink:'0'` |
| Section pill / tag label | `whiteSpace:'nowrap'`, `flexShrink:'0'` |
| Metric unit suffix (e.g. `×`, `x`, `%`, `B`) when in flex row | `whiteSpace:'nowrap'`, `flexShrink:'0'` |
| Two-value inline display (e.g. `$402 → $600`) | Split into separate nodes, each with `whiteSpace:'nowrap'` |
| Bullet body in column < 300px wide | `fontSize:'11px'`, `lineHeight:'1.55'`, `wordBreak:'keep-all'` |
| Bar row right-side value label | `whiteSpace:'nowrap'`, `flexShrink:'0'`, fixed `width` |

### Color Consistency Rule for Growth Labels

When a growth/change label inherits color from a parent `barColor` variable (e.g. green bar = positive, red bar = negative), **always pass `barColor` as the label color** rather than hardcoding `GRN`. This prevents a red-bar row displaying a green YoY label.

```javascript
// ❌ WRONG — negative growth row still renders label in green
noteRow.appendChild(TXT(yoy, { color: GRN }));

// ✅ CORRECT — label color follows bar semantics
noteRow.appendChild(TXT(yoy, { color: barColor, whiteSpace:'nowrap', flexShrink:'0' }));
```

---

## ⛔ CRITICAL BUG #6: Flex-Row Label Wrapping — The Full-Label Break

**Different from Bug #5 (orphaned trailing tokens). Bug #6 is when the LEFT-SIDE LABEL itself wraps onto multiple lines in a label–value flex row.**

### Symptom

A bar row label or data row label wraps mid-text:
- `"FY26 Q2（实际）"` → `"FY26 Q2（实"` on line 1, `"际）"` on line 2
- `"FY2025全年"` → `"FY2025全"` on line 1, `"年"` on line 2
- `"FY25 Q4（从+8–13%上修）"` → breaks in the middle

This happens because the label sits in a flex child with no `white-space:nowrap` or `min-width:0`, and the browser finds a valid CJK break point inside the label string.

### Root Cause

In any flex row with `justifyContent:'space-between'` or a label+value pair:
- The **label** has no `white-space:nowrap`, so it wraps freely at any character
- The **label** has no `min-width:0`, so flex doesn't know it can compress rather than wrap
- The **value** has no `flexShrink:0`, so it may steal space from the label

### The Fix — Three-Property Pattern (MANDATORY for every label–value flex row)

```javascript
// ❌ WRONG — label will wrap at CJK break points or spaces
const top = D({display:'flex', justifyContent:'space-between', alignItems:'center'});
top.appendChild(TXT(label, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px', color:TX}));
top.appendChild(TXT(value, {fontFamily:"'DM Mono',monospace", fontSize:'13px', color, fontWeight:'500'}));

// ✅ CORRECT — label absorbs remaining space but NEVER wraps; value never shrinks
const top = D({display:'flex', justifyContent:'space-between', alignItems:'center', gap:'8px'});
top.appendChild(TXT(label, {
  fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px', color:TX,
  flex:'1',           // ← takes remaining space
  minWidth:'0',       // ← allows flex shrink to compress rather than wrap
  whiteSpace:'nowrap', // ← NEVER break this label
  overflow:'hidden',   // ← clip if too long
  textOverflow:'ellipsis' // ← show ... if clipped
}));
top.appendChild(TXT(value, {
  fontFamily:"'DM Mono',monospace", fontSize:'13px', color, fontWeight:'500',
  whiteSpace:'nowrap',  // ← value never wraps
  flexShrink:'0'        // ← value never shrinks
}));
```

**This three-property set — `flex:1 + minWidth:0 + whiteSpace:nowrap` on the label — is the ONLY robust solution.**
`wordBreak:'keep-all'` alone does NOT prevent wrapping in flex containers. It must be combined with `whiteSpace:'nowrap'`.

### If the label is too long to fit at `fontSize:13px`

Shorten the label text in the source data before rendering, OR drop `font-size` to `12px` and keep the three-property set. **Do NOT remove `whiteSpace:nowrap`.**

---

### Universal Flex-Row Label–Value Pattern (Copy This Exactly)

```javascript
// Use this pattern for EVERY row that has a label on the left and a value on the right:
// hBar label row, dataRow in financial tables, analyst target rows, etc.

function labelValueRow(label, value, valueColor=TX) {
  const row = D({display:'flex', justifyContent:'space-between', alignItems:'center',
    gap:'8px', flexShrink:'0'});
  row.appendChild(TXT(label, {
    fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px', color:SB,
    flex:'1', minWidth:'0', whiteSpace:'nowrap',
    overflow:'hidden', textOverflow:'ellipsis'
  }));
  row.appendChild(TXT(value, {
    fontFamily:"'DM Mono',monospace", fontSize:'14px', color:valueColor,
    fontWeight:'500', whiteSpace:'nowrap', flexShrink:'0'
  }));
  return row;
}
```

---

## ⛔ CRITICAL BUG #7: Hero Number Clipping — Dash-Induced Line Break + Ascender Crop

**Affects any large display number that contains `–` (en-dash), `-` (hyphen), `/`, or `~`.**

### Symptom

A hero number like `+90–95%` at `fontSize:56px` renders as:
- Line 1: `+90–`
- Line 2: `95%`  ← top of line 1 is cropped because `line-height:1` leaves no room for the ascender

The number appears split in the browser preview, and the top of the first line is visibly cut off in the PNG export.

### Root Cause

Two independent problems compound each other:

**Problem A — En-dash as break opportunity:**
The `–` character (U+2013) and `/` are valid Unicode line-break opportunities. When a hero `<span>` with a large font-size sits inside any flex or block container, the browser MAY break at `–` even though it "looks like" one value. `wordBreak:'keep-all'` does NOT suppress this — it only applies to CJK word boundaries.

**Problem B — `line-height:1` crops ascender at `pixelRatio:2`:**
At `line-height:1` the line box height equals exactly the em-square. At `pixelRatio:2` (the PNG export resolution), the ascender of Space Grotesk Bold at large sizes slightly exceeds the em-square, causing the top to be physically clipped in the exported image even when it looks fine in the browser at 1×.

### The Fix (apply to EVERY hero number)

```javascript
// ❌ WRONG — en-dash breaks the number; ascender is cropped in PNG
const heroNum = document.createElement('span');
heroNum.style.cssText = `font-family:'Space Grotesk',sans-serif;font-weight:700;
  font-size:56px;color:${A};line-height:1`;
heroNum.textContent = '+90–95%';

// ✅ CORRECT — four properties required
const heroNum = document.createElement('span');
heroNum.style.cssText = [
  `font-family:'Space Grotesk',sans-serif`,
  `font-weight:700`,
  `font-size:56px`,
  `color:${A}`,
  `line-height:1.1`,     // ← NOT 1.0 — gives ascender clearance at 2x export
  `white-space:nowrap`,  // ← prevents en-dash / hyphen / slash line breaks
  `display:block`,       // ← span must be block to respect line-height correctly
  `flex-shrink:0`        // ← if inside a flex container
].join(';');
heroNum.textContent = '+90–95%';
```

### Rule Summary

| Property | Required value | Why |
|---|---|---|
| `white-space` | `nowrap` | Suppresses break at `–` `/` `-` `~` |
| `line-height` | `1.1` (minimum) | Prevents ascender crop at pixelRatio:2 |
| `display` | `block` | `<span>` default `inline` ignores vertical metrics reliably |
| `flex-shrink` | `0` | Prevents flex from compressing the number if inside a flex row |

### Characters that trigger this bug

`–` `—` `-` `/` `~` `·` and any space character inside the number string. If the hero value contains any of these, `white-space:nowrap` is mandatory.

### Apply to ALL hero elements in the Component Library

This rule applies to every dataTile value, every hero comparison number, and any standalone large number rendered with `fontSize ≥ 28px` that contains a dash or separator character.

---

## ⛔ CRITICAL: 前瞻财务数据核查规则（图卡生成专项）

**历史教训（2026年5月，MU美光研究）：**

| 数据项 | 错误使用值 | 正确值（2026年5月实时） | 误差 | 后果 |
|---|---|---|---|---|
| FY26E EPS | $34 | **$58.37** | +72% | Forward P/E 虚高，"~21×"实为"~12×" |
| FY27E EPS | $45 | **$97.08** | +116% | 估值结论方向性错误 |

错误来源：`extended search task` 缓存了2025年底的早期预测，美光Q2财报超预期后分析师大幅上修，缓存数据未同步。

### 图卡生成前的数据核查检查点

**在任何图卡包含 Forward EPS / Forward P/E / Revenue Estimate / 目标价之前，必须通过以下检查：**

```
核查问题 1：这个数字来自用户本次对话提供的文档吗？
  → YES：可以使用，注明来源段落
  → NO：继续下一步

核查问题 2：这个数字来自本次对话中实时 web_search 的结果吗？
  → YES：可以使用，注明 URL 和日期
  → NO：继续下一步

核查问题 3：是否有时间核查？
  → YES：立即执行 web_search 核查后使用
  → NO：标注"待验证"，且不得用于任何估值结论推导，不得出现在估值对比图卡中
```

### 特别高风险场景

以下场景中，前瞻数据过期风险最高，必须实时搜索核查再用于图卡：

- 公司在过去 **90天内** 有季度财报发布（财报后分析师密集上修）
- 公司正处于景气上行周期（预测上修频率极高）
- 使用了 `extended search task` 或任何异步研究任务作为主要数据源

### 图卡标注规范

| 数据状态 | 图卡标注方式 |
|---|---|
| 已实时核查 | 显示数字，角注来源和日期 |
| 来自用户文档 | 显示数字，角注"来源：用户文档" |
| 未核查 | 显示"待验证"，灰色字体，不参与估值推导 |
| 已知过期 | 不显示，从图卡删除 |

---

## Technical Stack

- Single `.html` file, no build tools, no external CSS/JS files.
- **Screenshot engine: html-to-image ONLY** — CDN: `https://cdnjs.cloudflare.com/ajax/libs/html-to-image/1.11.11/html-to-image.min.js`
- Always: `pixelRatio:2`, `cacheBust:true`, `await document.fonts.ready`.
- Font import (copy exactly):
```
https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Space+Mono:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@400;500&family=Noto+Sans+SC:wght@300;400;500;700&display=swap
```

---

## Typography System

| Font | Exact Use |
|------|-----------|
| Space Grotesk 700 | ALL display headings, ALL hero numbers, ALL large % and $ figures |
| Space Mono | Section label pills, 硅基解读 label line, code-style annotations |
| DM Mono | Inline financial data, bar value labels, axis labels |
| Noto Sans SC | All Chinese body text, bullet points, paragraphs |

### Minimum Font Sizes (ABSOLUTE)

| Content type | Min size |
|---|---|
| Body text, moat/list items | **15px** (v6.2 upgrade — improves 2× mobile readability) |
| Table data cells | **14px** |
| 硅基解读 body text | **15px — never reduce** |
| Hero / headline numbers (small) | **28px minimum** |
| Hero comparison boxes (large) | **48–52px** |
| Pill / footer | 10–11px OK |

> **v6.2 mobile readability rule:** At `pixelRatio:2` export, 14px body text looks small on phone screens. All text between the card title and the 硅基解读 block must be ≥ 15px. This reduces the white-space gap between content and insight and improves scannability.

---

## ✦ Vertical Fill Rule — Bottom Blank ≤ 10%

**The bottom blank area must never exceed 80px (10% of 800px card height).**

### Standard Card Layout Pattern

```
[Pill tag]               flex:0 0 auto, mb:10px
[Title + subtitle]       flex:0 0 auto, mb:14px
──────────────────────────────────────────────
[Section 1 — main viz]   flex:0 0 auto, mb:14–16px
[Section 2 — secondary]  flex:0 0 auto, mb:14px
[Section 3 — details]    flex:0 0 auto
──────────────────────────────────────────────
[ GAP() — flex:1 ]       ← SINGLE uncapped spacer, absorbs all slack
──────────────────────────────────────────────
[Insight block]          flex:0 0 auto
[ GAP(10) — 10px fixed ]
[Footer]                 flex:0 0 auto
```

**Rules:**
- Exactly ONE uncapped `flex:1` spacer per card — placed between last content section and insight block.
- Insight + footer always anchor the bottom.
- **If the flex:1 gap would exceed 80px → enlarge content elements** (bigger padding, taller bars, larger hero numbers). Do NOT add empty placeholder sections.
- **NEVER use `justifyContent:'space-between'` on the outer card wrapper.**

### Minimum Element Sizes (ensure cards fill space)

| Element | Min height | Config |
|---|---|---|
| Data tile (number card) | 88px | `padding:'13px 12px'`, `gap:'6px'` |
| Horizontal bar | 30px | `height:'30px'` on track |
| Hero comparison box | 120px | `padding:'14px 12px'`, number font 48–52px |
| Moat / list item row | 44px | `padding:'9px 10px'`, 2-line text |
| Insight block | ~100px | `padding:'12px 14px'`, 3 sentences |
| Section gap between groups | 14–18px | `marginBottom:'16px'` on section wrapper |

---

### ✦ Card Fill Audit — 字体自适应填充规则

**执行时机：** 每张卡片的 JS 函数写完后，在提交代码前，对「卡片标题 → 硅基解读」之间的区域做一次心理扫描。

**判定标准：**
如果满足以下两个条件，则判定为「字体偏小 + 空白过多」，必须执行字号升级：
1. 标题与 `mkInsight()` 之间的内容块 **少于 5 个主要组件**（bar行、tile行、box、bullet组各算1个），且
2. 所有正文字号均处于最小值（body 15px / box 14px）

**字号升级顺序（每步 +2px，升一步后重新估算，满足条件即停止）：**

| 优先级 | 元素类型 | 默认字号 | 最大可升上限 |
|---|---|---|---|
| 1 | Bullet / paragraph 正文 | 15px | **19px** |
| 2 | Box / callout / 警告框正文 | 14px | **18px** |
| 3 | Bar 行标签（label） | 13–14px | **17px** |
| 4 | Bar 行数值（value） | 13–14px | **17px** |
| 5 | Tile sub-text（说明行） | 11px | **14px** |
| 6 | 卡片主标题 | 原值 | **原值 +3px** |
| 7 | 硅基解读正文 | 15px | **17px** |

**停止条件：** 某步升级后估算内容区总高度超过 **700px**，则回退至上一步。

**硬性约束（违反则不执行升级）：**
- ⛔ 绝不改变卡片尺寸（始终 600×800px）
- ⛔ 绝不增加占位内容填充空白（只升字号，不加假数据/假结构）
- ⛔ 每张卡片始终只保留**一个** `GAP()`（flex:1）弹性间隔
- ⛔ 卡片内容组件已密集（≥5个主要块）时，不执行字号升级——升级会导致溢出

**快速判断示例：**
```
卡片有 3 个 bar + 1 个 warning box → 共 4 块 < 5，body 在 15px → 执行升级
  Step 1: bullet/body 15px → 17px。重估：内容区约 580px → 仍偏空 → 继续
  Step 2: box 14px → 16px。重估：约 620px → 进入可接受区间 [620–700px] → 停止

卡片有 6 个 bullet + 2 个 box → 共 8 块 ≥ 5 → 不执行升级，保持最小字号
```

---

## ✦ Spacing Principle — Content Grouping

**Spacing communicates relationship.** Same-group items stay tight; cross-group gets deliberate margin.

| Situation | Implementation |
|---|---|
| Within same content group | `gap: 8–12px` fixed |
| Between major sections | `marginBottom: 14–18px` fixed on section wrapper |
| Before insight block | `flex:1` single uncapped spacer |
| Between insight and footer | `flex:0 0 10px` fixed |

---

## Visual Component Library — Proven Patterns

### 1. Data Tile (number card, use in 2×2 or 3×3 grids)
```javascript
function dataTile(label, val, sub, vColor=A, sColor=GRN) {
  const t = D({background:'rgba(255,255,255,.85)',border:`1px solid rgba(${ACC_RGB},.18)`,borderRadius:'7px',padding:'13px 12px',boxShadow:`0 1px 6px rgba(${ACC_RGB},.1)`,display:'flex',flexDirection:'column',gap:'6px'});
  t.appendChild(TXT(label, {fontFamily:"'Space Mono',monospace",fontSize:'10px',color:SB,letterSpacing:'.04em',lineHeight:'1.35'}));
  t.appendChild(TXT(val,   {fontFamily:"'Space Grotesk',sans-serif",fontWeight:'700',fontSize:'28px',color:vColor,lineHeight:'1'}));
  t.appendChild(TXT(sub,   {fontFamily:"'DM Mono',monospace",fontSize:'12px',color:sColor,lineHeight:'1.2'}));
  return t;
}
```

### 2. Horizontal Bar Row

**UPDATED — v6.1: Fixed label wrapping (Bug #6). No `labelW` fixed-width param. Use `flex:1 + minWidth:0 + whiteSpace:nowrap` on label; `flexShrink:0 + whiteSpace:nowrap` on value.**

```javascript
// ── hBar — robust nowrap implementation ────────────────────────────────────────
// SIGNATURE CHANGE from previous versions:
//   OLD: hBar(label, labelW, fillPct, fillColor, rightText, rightColor, barH)
//   NEW: hBar(label, value, pct, color, barH)
//   labelW is REMOVED — flex handles layout without a fixed width.
//
// WHY: A fixed labelW causes wrapping when label text exceeds the width.
//      flex:1 + minWidth:0 + whiteSpace:nowrap is the only robust solution.
//
function hBar(label, value, pct, color=A, barH=30) {
  const row = D({display:'flex', flexDirection:'column', gap:'5px', flexShrink:'0'});

  // Label–value top row — Bug #6 pattern applied
  const top = D({display:'flex', justifyContent:'space-between', alignItems:'center', gap:'8px'});
  top.appendChild(TXT(label, {
    fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px', color:TX,
    flex:'1',            // absorbs remaining space
    minWidth:'0',        // allows flex to compress rather than wrap
    whiteSpace:'nowrap', // NEVER break the label
    overflow:'hidden',
    textOverflow:'ellipsis'
  }));
  top.appendChild(TXT(value, {
    fontFamily:"'DM Mono',monospace", fontSize:'13px', color,
    fontWeight:'500',
    whiteSpace:'nowrap', // value never wraps
    flexShrink:'0'       // value never shrinks
  }));
  row.appendChild(top);

  // Bar track
  const track = D({height:barH+'px', background:`rgba(${ACC_RGB},.09)`, borderRadius:'4px', overflow:'hidden'});
  track.appendChild(D({height:'100%', width:pct+'%', background:color, borderRadius:'4px'}));
  row.appendChild(track);
  return row;
}
```

**Migration note:** If old code passes `labelW` as the 2nd arg, remove it. The new signature is `hBar(label, value, pct, color, barH)`.

### 3. Guidance vs Actual Bar (for financial target vs result)
```javascript
// Light fill = guidance range; gradient fill = actual value; vertical line = guidance upper bound
function guidanceBar(label, labelW, guideUpper, actual, maxVal, unit, guideLabelTxt) {
  const row = D({display:'flex',alignItems:'center',gap:'8px',flexShrink:'0'});
  row.appendChild(TXT(label, {width:labelW,fontFamily:"'Noto Sans SC',sans-serif",fontSize:'13px',color:TX,flexShrink:'0',lineHeight:'1.3'}));
  const track = D({flex:'1',height:'32px',background:'rgba(ACC,.08)',borderRadius:'5px',position:'relative',overflow:'visible'});
  const gp = guideUpper/maxVal*100;
  // guidance fill (light)
  track.appendChild(D({position:'absolute',left:'0',top:'0',bottom:'0',width:gp+'%',background:'rgba(ACC,.2)',borderRadius:'5px 0 0 5px'}));
  // guidance line
  track.appendChild(D({position:'absolute',left:gp+'%',top:'-3px',bottom:'-3px',width:'2px',background:'rgba(120,96,48,.55)',zIndex:'2'}));
  // guidance label
  const glbl = D({position:'absolute',left:(gp+1)+'%',top:'2px',fontFamily:"'DM Mono',monospace",fontSize:'10px',color:SB,lineHeight:'1',zIndex:'3',whiteSpace:'nowrap'});
  glbl.textContent = guideLabelTxt; track.appendChild(glbl);
  // actual bar (gradient)
  track.appendChild(D({position:'absolute',left:'0',top:'3px',bottom:'3px',width:(actual/maxVal*100)+'%',background:`linear-gradient(90deg,rgba(ACC,.3),${A})`,borderRadius:'4px',zIndex:'1'}));
  row.appendChild(track);
  row.appendChild(TXT(actual+unit, {width:'46px',fontFamily:"'Space Grotesk',sans-serif",fontWeight:'700',fontSize:'16px',color:A,textAlign:'right',flexShrink:'0'}));
  return row;
}
```

### 4. SVG Donut Chart (USE INSTEAD of CSS conic-gradient — more reliable with html-to-image)
```javascript
function svgDonut(segments, centerBigText, centerSmallText, size=165) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', size); svg.setAttribute('height', size);
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  const cx=size/2, cy=size/2, R=size*.44, r=size*.27;
  let ang = -Math.PI/2;
  segments.forEach(({pct, color}) => {
    const d=pct/100*2*Math.PI, end=ang+d;
    const x1=cx+R*Math.cos(ang),y1=cy+R*Math.sin(ang);
    const x2=cx+R*Math.cos(end),y2=cy+R*Math.sin(end);
    const x3=cx+r*Math.cos(end),y3=cy+r*Math.sin(end);
    const x4=cx+r*Math.cos(ang),y4=cy+r*Math.sin(ang);
    const lf=d>Math.PI?1:0;
    const p=document.createElementNS(ns,'path');
    p.setAttribute('d',`M${x1} ${y1} A${R} ${R} 0 ${lf} 1 ${x2} ${y2} L${x3} ${y3} A${r} ${r} 0 ${lf} 0 ${x4} ${y4}Z`);
    p.setAttribute('fill', color); svg.appendChild(p); ang=end;
  });
  // Center labels via SVG text (reliable rendering)
  [[centerBigText, cy-4, 22, true, A], [centerSmallText, cy+16, 11, false, SB]].forEach(([t,y,fs,bold,c])=>{
    const el = document.createElementNS(ns,'text');
    el.setAttribute('x', cx); el.setAttribute('y', y); el.setAttribute('text-anchor','middle');
    el.setAttribute('font-family', bold?'Space Grotesk, sans-serif':'Noto Sans SC, sans-serif');
    el.setAttribute('font-size', fs); if(bold) el.setAttribute('font-weight','700');
    el.setAttribute('fill', c); el.textContent = t; svg.appendChild(el);
  });
  return svg;
}
```

### 5. Price Target Spectrum Bar
```javascript
// Wrapper with explicit height = track height (42px) + labels below (46px) = 88px
const wrapper = D({position:'relative', height:'88px', marginBottom:'14px', flexShrink:'0'});
const track = D({position:'absolute',left:'0',right:'0',top:'0',height:'42px',background:'rgba(ACC,.08)',borderRadius:'7px'});
// Convert price to percentage: ((price - MIN) / RANGE * 100) + '%'
// Gradient fill across visible range
track.appendChild(D({position:'absolute',left:pp(SHOW_MIN),width:((SHOW_MAX-SHOW_MIN)/RANGE*100)+'%',top:'0',bottom:'0',background:'linear-gradient(90deg,rgba(RED,.25),rgba(ACC,.28),rgba(GRN,.32))',borderRadius:'5px'}));
// Consensus range highlight box
track.appendChild(D({position:'absolute',left:pp(CON_LOW),width:((CON_HIGH-CON_LOW)/RANGE*100)+'%',top:'8px',bottom:'8px',background:'rgba(ACC,.3)',borderRadius:'4px',border:'1px solid rgba(ACC,.4)'}));
// Current price line (orange/amber)
track.appendChild(D({position:'absolute',left:pp(CURRENT),top:'-5px',bottom:'-5px',width:'3px',background:AMB,zIndex:'3',borderRadius:'2px'}));
// Dots at key price points
POINTS.forEach(({p,c}) => {
  const dot = D({position:'absolute',left:`calc(${pp(p)} - 7px)`,top:'50%',marginTop:'-7px',width:'14px',height:'14px',borderRadius:'50%',background:c,border:`2px solid ${BG}`,zIndex:'4'});
  track.appendChild(dot);
});
wrapper.appendChild(track);
// Labels below track — absolute positioned, centered with translateX(-50%)
LABELS.forEach(({p, text, c}) => {
  const lbl = D({position:'absolute',left:pp(p),top:'48px',transform:'translateX(-50%)',fontFamily:"'DM Mono',monospace",fontSize:'11px',color:c,textAlign:'center',lineHeight:'1.3',whiteSpace:'pre',zIndex:'5'});
  lbl.textContent = text; wrapper.appendChild(lbl);
});
```

---

## Visual-First Design Principles

**Cards are images, not articles.** Every design decision must maximize visual impact.

### ⛔ v6.3 硬性规则：每张内页卡片必须有一个"图表级" hero visual

**问题场景**：仅靠 bullet 列表 + 文字 colBox 堆砌的卡片，即便配色好看，仍会显得"干瘪"、信息密度低、不抓眼球。

**规则**：每张内页卡片（第2张到倒数第二张，封面与结论页除外）必须至少包含下列**一个**图表级可视化元素，不能仅用纯文字 bullet/colBox 填充正文区：
- 横向条形图 `hBar()`（对比型数据，2项以上）
- SVG Donut 环形图（占比型数据）
- Hero 对比框（两个 48–52px 大字数字并排，配 badge 差异值）
- Rating/Progress Ladder（评级阶梯、进度阶段，见下方组件）
- Price/Value Spectrum Bar（区间分布，见组件5）
- Badge Grid（彩色徽章网格，见下方组件，替代纯文字表格）

若该卡片的素材本身只有2-3个离散事实（如条款列表），优先把其中**数量类/规模类**的事实改写成条形图或徽章网格，而不是直接转成文字 bullet。**纯文字 bullet 列表只能作为"图表级元素"的补充说明，不能独占卡片正文区。**

1. **One hero visual per section** — a giant number (48–52px), a chart, or a comparison box. Text lists are a last resort.
2. **Bars over bullets for rankings/comparisons** — any "A vs B vs C" should be horizontal bars.
3. **Color semantics** — apply consistently across all cards in a set:
   - `GRN` = positive / bull / beat
   - `RED` = risk / bear / miss
   - `AMB` = caution / neutral / warning
   - `A` (accent) = primary brand data / subject company
4. **Bold prefix in bullets** — always `fontWeight:700 + color:ACCENT` for the label, normal for body. Use innerHTML Pattern 3.
5. **Section headers** — `Space Mono 10px letterSpacing:.07em color:ACCENT` on a single line. Clearly separates sections visually.
6. **Hero comparison pattern** — for major contrasts (e.g. "our P/E 25x vs industry 42x"), use two large boxes side by side with a badge showing the difference ("折价~40%").

---

## ✦ Title Highlight Rule — bigTitle() v6.3（强制）

**问题场景**：纯黑/纯色文字标题在卡片顶部显得平淡（"干瘪"），读者扫一眼抓不到重点词。

**规则**：每张卡片的主标题必须用 `bigTitle()` 构造，并对标题中**最具信息量的1个关键词或数字**用 `<span style="color:${A}">...</span>`（或当页强调色，如结论页用RED/AMB）做颜色高亮，而不是整行单一颜色纯文字。

```javascript
// 标题构造：主标题 + 一个高亮关键词 span
function bigTitle(htmlText, size=27) {
  const t = D({fontFamily:"'Space Grotesk',sans-serif", fontWeight:'700', fontSize:size+'px',
    color:TX, lineHeight:'1.28', marginBottom:'8px', wordBreak:'keep-all'});
  t.innerHTML = htmlText;  // 必须用innerHTML才能注入<span>高亮
  return t;
}

// 用法示例：
content.appendChild(bigTitle(`<span style="color:${A}">SCA</span>到底改变了美光的什么？`, 33));
content.appendChild(bigTitle(`<span style="color:${AMB}">2027–2028</span>：真正的验证窗口`, 26));
content.appendChild(bigTitle(`<span style="color:${C_RED}">持有/观望</span>：分歧未弥合`, 26));  // 结论页用Style C红
```

**选词原则**：高亮词必须是该卡片硅基解读结论中最核心的名词/数字/判断词（如关键年份区间、核心结论判断、合同/产品专有名词），不要高亮虚词或泛泛而谈的词。

---

## ✦ Hero Number Span Helper — hero()（v6.3，封装Bug#7修复）

为避免每次手写Hero数字时漏掉Bug#7（破行+裁切）的三件套修复，统一封装为一个函数，所有Hero对比框、Rating Ladder、Badge Grid内部数字都调用它：

```javascript
function hero(text, size, color) {
  const s = document.createElement('span');
  s.style.cssText = `font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:${size}px;color:${color};line-height:1.1;white-space:nowrap;display:block`;
  s.textContent = text;
  return s;
}
```

---

## ✦ Rating / Progress Ladder（v6.3 新组件）

用于呈现"评级上调路径"、"阶段进度"等有序但少量（2–4个）节点的数据，比纯文字描述"从A到B"更有视觉冲击力。当前节点用强调色填满底色+加粗边框，其余节点用浅色底。

```javascript
// 示例：信用评级阶梯，3个节点，最后一个是当前状态
const ladder = D({display:'flex', gap:'8px', marginBottom:'18px'});
[['BBB-','此前',`rgba(${ACC_RGB},.12)`,SB],
 ['BBB','过渡',`rgba(${ACC_RGB},.22)`,SB],
 ['BBB+','现在',A,'#fff']].forEach(([grade,note,bg,fg],i)=>{
  const cell = D({flex:'1', background:bg, borderRadius:'8px', padding:'12px 8px', textAlign:'center',
    border: i===2 ? `2px solid ${A}` : 'none'});
  cell.appendChild(hero(grade, i===2?26:22, fg==='#fff'?'#fff':SB));
  cell.appendChild(TXT(note, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'11px', color:fg, marginTop:'4px', display:'block', textAlign:'center'}));
  ladder.appendChild(cell);
});
```

**使用场景**：评级升降、阶段进度（如"试点→放量→规模化"）、时间窗口推进（如"1年后→3年后→5年后"的状态变化，若只有定性差异而非定量数字时优先用此组件代替三段纯文字）。

---

## ✦ Badge Grid（v6.3 新组件，替代纯文字数据表）

当数据是"3-6组 标签+方向/数值+时间窗口"这类结构时（典型场景：估值变量传导路径、风险因素清单、指标变化方向），**禁止**直接做成纯文字三列表格，改用彩色徽章网格——每格独立底色+边框+方向箭头，扫一眼就能分辨涨跌/好坏。

```javascript
const pathGrid = D({display:'grid', gridTemplateColumns:'1fr 1fr', gap:'9px', marginBottom:'8px'});
[['营收波动率','↓ 降低',GRN,'3-5年'],
 ['毛利率下限','↑ 提升',GRN,'3-5年（幅度未披露）'],
 ['WACC/融资成本','↓ 降低',A,'已发生'],
 ['P/E估值倍数','↑ 已扩张',A,'已发生']
].forEach(([k,v,c,w])=>{
  const cell = D({background:`${c}10`, border:`1.5px solid ${c}45`, borderRadius:'8px', padding:'11px 12px', display:'flex', flexDirection:'column', gap:'4px'});
  cell.appendChild(TXT(k, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'12.5px', color:TX, fontWeight:'700'}));
  cell.appendChild(hero(v, 19, c));
  cell.appendChild(TXT(w, {fontFamily:"'DM Mono',monospace", fontSize:'10.5px', color:SB}));
  pathGrid.appendChild(cell);
});
```

**颜色选择**：方向对结论有利 → GRN；方向对结论不利/需警惕 → RED；中性/品牌相关 → A（accent）；需要谨慎对待 → AMB。

---

## ✦ Data Tile Relevance Rule — v6.3（强制）

**问题场景**：2×2 dataTile 网格容易被当成"随手填4个数字"的装饰区，导致部分数字与卡片结论无关、纯粹好看但没信息量。

**规则**：写每个 `dataTile()` 之前，先问一句——"如果这个数字不存在，这张卡片的硅基解读结论还站得住吗？" 如果答案是"无所谓"，**必须替换**为一个直接支撑该卡片结论的数字。

**自查方法**：写完一张卡片的全部 dataTile 后，逐个对照该卡片的 `mkInsight()` 文本，确认每个数字至少呼应了解读文本中的一个判断（例如"现金先到"对应净现金/偿债额；"无法改变供给曲线"对应同业资本开支对比；不能是与当页主题无关的泛泛数据）。

---

## Text Readability — Inline Highlight System

**Context:** Cards often contain multi-sentence text blocks (scene descriptions, insight boxes, rule rows). Plain prose requires full reading to find key points. Inline highlights let readers scan and grab the core idea in 2 seconds without reading every word.

### When to apply

Apply to **any text block longer than 1 sentence** where there is a scannable key phrase. Required on:
- Scene / scenario description boxes
- 硅基解读 insight text (HTML variant — see below)
- Rule row values (the most important constraint per row)
- Conclusion card body text

Do NOT apply to: section header labels, footer, hero numbers, tile subtitles. Those already have structural emphasis.

---

### Helper Functions (add to every card set)

```javascript
// Base highlight — colored background + font-weight on a key phrase
// Use via the semantic shortcuts below; call directly only for custom colors.
function hlBg(text, bg, color, fw) {
  fw = fw || '700';
  return '<span style="background:' + bg + ';color:' + color + ';font-weight:' + fw
       + ';padding:1px 6px;border-radius:4px;white-space:nowrap">' + text + '</span>';
}

// Semantic shortcuts — use these everywhere, not raw hlBg()
function hlA(t)  { return hlBg(t, 'rgba(ACC,.16)',          ACCENT, '700'); }  // brand/positive concept
function hlG(t)  { return hlBg(t, 'rgba(46,102,68,.14)',    GRN,    '700'); }  // good result / rule met
function hlR(t)  { return hlBg(t, 'rgba(184,48,48,.12)',    RED,    '700'); }  // risk / constraint / warning
function hlM(t)  { return hlBg(t, 'rgba(AMB_RGB,.14)',      AMB,    '700'); }  // secondary strategy / caution

// Bold + color only (no background) — for emphasis within flowing text
function bld(text, color) {
  color = color || TX;
  return '<span style="font-weight:700;color:' + color + '">' + text + '</span>';
}
```

Replace `ACC`, `AMB_RGB`, `ACCENT` with the actual palette color values for the card set.

---

### Three-Color Semantic System

| Shortcut | Background | Use case | Example |
|---|---|---|---|
| `hlA(t)` | Amber (brand) | Core positive concept, brand keyword | `hlA('收取权利金')`, `hlA('等待也产生价值')` |
| `hlG(t)` | Green (bull) | Good outcome, rule met, target hit | `hlG('权利金全部落袋')`, `hlG('>40%')` |
| `hlR(t)` | Red (bear) | Risk, hard constraint, warning | `hlR('< 总现金 1/5')`, `hlR('绝不裸卖')` |
| `hlM(t)` | Amber-brown | Secondary strategy term, caution | `hlM('理想买价')`, `hlM('≤ 0.15')` |
| `bld(t,c)` | None | Bold + color only, flowing text | `bld('结果都在预期之内', GRN)` |

**Density rule:**
- **Minimum 2 highlights per text block longer than 2 sentences.** Text blocks with zero highlights are visually weak at 2× export — readers can't scan the key point in 3 seconds.
- **Maximum 3–4 highlights per block.** Over-highlighting (>4) destroys the scanning benefit.
- For single-sentence text (e.g. a short tip box) a minimum of 1 highlight is required if there is a scannable key phrase.

---

### Usage Pattern — innerHTML text blocks

Highlight helpers return HTML strings. Use them inside `el.innerHTML` assignments (Bug #1 Pattern 3):

```javascript
// ✅ Scene description box with highlights
const sceneBox = D({...styles...});
sceneBox.innerHTML =
  '持仓已上涨 → ' + hlG('浮盈达到卖出心理价位') + '，但不想全部清仓<br>'
+ '→ 卖出 Call，把' + bld('"等到卖点"的时间', GRN) + '本身货币化';

// ✅ Rule row value with highlight on key constraint
valEl.innerHTML = 'T1 浮盈 ' + hlG('>40%') + ' / T2 浮盈 ' + hlG('>20%') + ' 才开仓';

// ✅ 硅基解读 insight with HTML support
// When mkInsight() body needs highlights, pass HTML and render via innerHTML:
function mkInsight(html, ac) {
  ac = ac || A;
  const b = D({flex:'0 0 auto', borderLeft:'3px solid ' + ac, background: ac + '0e',
                borderRadius:'0 4px 4px 0', padding:'12px 14px'});
  b.appendChild(SP('// 硅基解读 · THE SILICON INTERPRETATION',
    {fontFamily:"'Space Mono',monospace", fontSize:'10px', color:ac,
     letterSpacing:'.1em', display:'block', marginBottom:'8px', whiteSpace:'nowrap'}));
  const body = D({fontFamily:"'Noto Sans SC',sans-serif", fontSize:'15px',
                   color:TX, lineHeight:'1.58', wordBreak:'keep-all'});
  body.innerHTML = html;   // ← innerHTML (not textContent) when highlights are present
  b.appendChild(body);
  return b;
}

// ✅ Example insight call with highlights
mkInsight(
  hlR('1/5 现金上限') + '是这个策略最重要的约束。'
+ bld('保留子弹比多收一笔权利金重要', AMB) + '。',
  AMB
);
```

---

### Cover card — personal-sharing content style

When the card set is a **personal experience share** (not a data-heavy earnings report), apply a lighter visual touch:
- Fewer data tiles on the cover; replace with **pain-point scenario boxes** (2-col flex) using `bld()` for key emotion words
- Main title can be a conversational Chinese phrase rather than a financial metric
- Ticker pills serve as visual anchors instead of number tiles
- The 3-step flow (e.g. 选标 → 定估值 → 建规则) replaces the data grid at the bottom

```javascript
// Pain-point box — 2-col flex on cover
const pBox = D({display:'flex', gap:'12px', flexShrink:'0'});
[{icon:'📈', label:'困境一', html: '持仓' + bld('已在高位', RED) + '，浮利只是数字'},
 {icon:'🎯', label:'困境二', html: bld('追高不甘心', RED) + '，等回调又怕' + bld('踏空', AMB)}]
.forEach(({icon, label, html}) => {
  const b = D({flex:'1', background:'rgba(255,255,255,0.65)', border:'1px solid ' + A + '22',
               borderRadius:'10px', padding:'16px 14px', display:'flex', flexDirection:'column',
               gap:'10px', minHeight:'100px'});
  b.appendChild(TXT(icon + ' ' + label, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px',
    fontWeight:'700', color:A, flexShrink:'0', whiteSpace:'nowrap'}));
  const d = D({flex:'1', fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px',
               color:TX, lineHeight:'1.65', wordBreak:'keep-all'});
  d.innerHTML = html;
  b.appendChild(d);
  pBox.appendChild(b);
});
```

---

## Cover Page Design

**Default: light cover with dot-grid + top rule + 2×2 data tiles + bullets**

```javascript
// 1. Dot-grid background
D({position:'absolute',inset:'0',backgroundImage:`radial-gradient(rgba(${ACC_RGB},.085) 1.5px,transparent 1.5px)`,backgroundSize:'22px 22px',pointerEvents:'none',zIndex:'0'})
// 2. Diagonal gradient wash
D({position:'absolute',inset:'0',background:'linear-gradient(135deg,rgba(ACC,.06) 0%,transparent 65%)',pointerEvents:'none',zIndex:'0'})
// 3. Top rule (2px gradient)
D({height:'2px',background:`linear-gradient(90deg,${A},rgba(ACC,.2))`,marginBottom:'20px',flexShrink:'0',zIndex:'1'})
// 4. 2×2 data tile grid using dataTile()
// 5. Bullets with bold prefix using innerHTML Pattern 3
```

---

### Cover page — "A vs B" concept comparison table

When the card set **compares two named concepts** (e.g. "Target Price vs DCF Fair Value", "P/E vs EV/EBITDA", "短期思维 vs 长期主义"), replace the generic 2×2 data tiles with a **4-row comparison table**. A first-time viewer without prior context can immediately understand the two concepts from the cover.

**Four canonical row dimensions:**

| 对比维度 | Concept A | Concept B |
|---|---|---|
| 时间框架 | [A's time horizon] | [B's time horizon] |
| 告诉你 | [what A communicates] | [what B communicates] |
| 最大风险 | [A's main limitation] | [B's main limitation] |
| 如何用 | [A's use case] | [B's use case] |

**Implementation:**

```javascript
// Column headers use colored concept names (match subtitle color coding)
const hRow = D({display:'grid', gridTemplateColumns:'90px 1fr 1fr',
  background:'rgba(139,105,20,.13)', padding:'8px 12px', gap:'8px'});
hRow.appendChild(TXT('对比维度', {fontFamily:"'Space Mono',monospace",
  fontSize:'10px', color:A, fontWeight:'700', whiteSpace:'nowrap'}));
const hA = D({fontFamily:"'Space Grotesk',sans-serif", fontSize:'12px',
  fontWeight:'700', color:GRN, whiteSpace:'nowrap'}); // Concept A color
hA.textContent = 'Target Price'; hRow.appendChild(hA);
const hB = D({fontFamily:"'Space Grotesk',sans-serif", fontSize:'12px',
  fontWeight:'700', color:A, whiteSpace:'nowrap'});    // Concept B color
hB.textContent = 'DCF Fair Value'; hRow.appendChild(hB);

// Data rows
[['时间框架','12个月内触及即达成','无时间框架'],
 ['告诉你','市场共识在哪里','此刻内在价值几何'],
 ['最大风险','追涨式上调，是滞后指标','假设差1%，结论差30%'],
 ['如何用','判断近期催化剂','确认安全边际'],
].forEach(([dim, a, b], i) => {
  const r = D({display:'grid', gridTemplateColumns:'90px 1fr 1fr',
    padding:'10px 12px', gap:'8px',
    borderTop:`1px solid rgba(139,105,20,.12)`,
    background: i%2===0 ? 'transparent' : 'rgba(139,105,20,.04)'});
  r.appendChild(TXT(dim, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'12px',
    color:SUB, fontWeight:'700', whiteSpace:'nowrap', lineHeight:'1.4'}));
  r.appendChild(TXT(a, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'12px',
    color:TX, lineHeight:'1.4', wordBreak:'keep-all'}));
  r.appendChild(TXT(b, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'12px',
    color:TX, lineHeight:'1.4', wordBreak:'keep-all'}));
  table.appendChild(r);
});
```

**Also add a one-line conclusion hint below the table:**
```javascript
const hint = D({background:'rgba(139,105,20,.08)', border:`1px solid rgba(139,105,20,.2)`,
  borderRadius:'8px', padding:'12px 14px'});
const hintText = D({fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px',
  color:TX, lineHeight:'1.6', wordBreak:'keep-all'});
hintText.innerHTML = `配合使用 = ${hlA('双重过滤')}：先用 Concept B 确认赔率合理，再用 Concept A 判断近期是否有市场共识支撑`;
hint.appendChild(hintText);
```

---

### Cover subtitle — named concept style

When the card title is abstract ("两个数字，两套逻辑") and the subtitle must **name the specific concepts**, use colored Space Grotesk for maximum scannability — NOT 15px Noto:

```javascript
// ✅ Named-concept subtitle (21px Space Grotesk, color-coded terms)
const subL1 = D({fontFamily:"'Space Grotesk',sans-serif", fontWeight:'700',
  fontSize:'21px', lineHeight:'1.3', marginBottom:'6px', whiteSpace:'nowrap'});
subL1.innerHTML =
  `<span style="color:${GRN}">Concept A Name</span> ` +
  `<span style="color:${SUB};font-weight:400;font-size:17px">vs</span> ` +
  `<span style="color:${A}">Concept B Name</span>`;

// ❌ Wrong — small Noto text buries the concept names:
// TXT('Concept A vs Concept B', {fontSize:'15px', color:SUB})
```

Apply this pattern whenever the title is metaphorical and the actual subject matter is named only in the subtitle.



---

## Cover Bullet Layout (CRITICAL — prevents line overlap in PNG)

```javascript
const bw = D({flex:'0 0 auto', display:'flex', flexDirection:'column', gap:'11px'});
[['Bold prefix', 'Normal body text']].forEach(([bold, rest]) => {
  const row = D({display:'flex', alignItems:'flex-start', gap:'10px'});
  row.appendChild(SP('→', {fontFamily:"'Space Mono',monospace", fontSize:'12px', color:A, flexShrink:'0', marginTop:'3px', lineHeight:'1'}));
  // ← Must be D() with flex:'1', never S() span for wrappable text
  const t = D({flex:'1', fontFamily:"'Noto Sans SC',sans-serif", fontSize:'15px', color:TX, lineHeight:'1.6', wordBreak:'keep-all'});
  t.innerHTML = `<span style="font-weight:700;color:${A}">${bold}：</span>${rest}`;
  row.appendChild(t);
  bw.appendChild(row);
});
```

---

## ✦ Component Helpers — bullet() and numStep()

These two helpers cover 80%+ of body-text layout in inner cards. Both use `innerHTML` (never `textContent`) so `hlA / hlG / hlR` highlights can be injected anywhere in the body without refactoring.

### bullet() — dot-prefixed body text row

```javascript
function bullet(bold, bodyHTML, accent) {
  const row = D({display:'flex', gap:'8px', marginBottom:'9px', alignItems:'flex-start'});
  row.appendChild(D({flex:'0 0 6px', width:'6px', height:'6px', borderRadius:'50%',
    background:accent||A, marginTop:'7px', flexShrink:'0'}));
  const t = D({flex:'1', minWidth:'0', fontFamily:"'Noto Sans SC',sans-serif",
    fontSize:'15px', color:TX, lineHeight:'1.58', wordBreak:'keep-all'});
  // Always use innerHTML — enables highlight injection without changing call sites
  t.innerHTML = bold
    ? `<span style="font-weight:700;color:${accent||A}">${bold}：</span>${bodyHTML}`
    : bodyHTML;
  row.appendChild(t);
  return row;
}
// ✅ Example with highlight injection:
// bullet('样本量陷阱', `100%胜率可能只基于${hlR('5次')}历史预测，统计意义有限`)
// bullet('牛市偏差', `行情上行期间几乎${hlR('所有Buy评级')}都容易"成功"`)
```

**Rules:**
- Body text always 15px (mobile readability standard).
- `innerHTML` is mandatory even for plain text — this enables future highlight injection with zero refactoring.
- For narrow columns (< 300px): reduce to `fontSize:'12px'` but keep `innerHTML`.

---

### numStep() — numbered badge + title + subtitle

```javascript
function numStep(n, title, bodyHTML, c) {
  const row = D({display:'flex', gap:'12px', marginBottom:'12px', alignItems:'flex-start'});
  const badge = D({flex:'0 0 28px', width:'28px', height:'28px', borderRadius:'50%',
    background:c||A, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:'0'});
  badge.appendChild(TXT(String(n), {fontFamily:"'Space Grotesk',sans-serif",
    fontWeight:'700', fontSize:'14px', color:'#fff'}));
  row.appendChild(badge);
  const right = D({flex:'1', minWidth:'0'});
  right.appendChild(TXT(title, {fontFamily:"'Noto Sans SC',sans-serif", fontWeight:'700',
    fontSize:'15px', color:TX, display:'block', marginBottom:'3px', wordBreak:'keep-all'}));
  const s = D({fontFamily:"'Noto Sans SC',sans-serif", fontSize:'13px',
    color:SUB, lineHeight:'1.5', wordBreak:'keep-all'});
  s.innerHTML = bodyHTML;   // ← innerHTML allows highlight injection in subtitle
  right.appendChild(s);
  row.appendChild(right);
  return row;
}
// ✅ Example:
// numStep(1, 'DCF 公允价值 — 值不值得买？',
//   `现价 vs 内在价值，确认有足够${hlA('安全边际（Margin of Safety）')}`, A)
// numStep(2, '目标价 — 近期有没有催化剂？',
//   `分析师${hlG('上调目标价')} + 多数机构 Buy = 市场共识指向价值回归`, GRN)
```

---

### colBox() — side-by-side category box (narrow column lists)

When using two-column category boxes (e.g. "合理变动 vs 有问题的变动"), items must use `innerHTML` not `textContent` to support highlights:

```javascript
function colBox(title, c, itemsHTML, footer) {
  const b = D({borderRadius:'8px', padding:'14px'});
  b.style.border = `1.5px solid ${c}44`;
  b.style.background = 'rgba(0,0,0,.02)';
  b.appendChild(TXT(title, {fontFamily:"'Space Mono',monospace", fontSize:'11px', color:c,
    fontWeight:'700', marginBottom:'12px', letterSpacing:'.04em', display:'block'}));
  itemsHTML.forEach(itemHTML => {
    const row = D({display:'flex', gap:'6px', marginBottom:'8px', alignItems:'flex-start'});
    row.appendChild(D({flex:'0 0 5px', width:'5px', height:'5px', borderRadius:'50%',
      background:c, marginTop:'7px', flexShrink:'0'}));
    const t = D({flex:'1', minWidth:'0', fontFamily:"'Noto Sans SC',sans-serif",
      fontSize:'12px', color:TX, lineHeight:'1.52', wordBreak:'keep-all'});
    t.innerHTML = itemHTML;   // ← innerHTML for highlight support
    row.appendChild(t);
    b.appendChild(row);
  });
  b.appendChild(D({height:'1px', background:`${c}44`, margin:'8px 0'}));
  b.appendChild(TXT(footer, {fontFamily:"'Space Mono',monospace", fontSize:'10px',
    color:c, letterSpacing:'.04em', display:'block'}));
  return b;
}
// ✅ Example with highlights:
// colBox('✓ 合理变动', GRN, [
//   `财报→${hlG('EPS上修')}→现金流预测改变`,
//   `公司发布${hlA('新盈利指引（Guidance）')}`,
// ], '— 模型正确响应新信息')
// colBox('⚠ 有问题的变动', RED, [
//   `${hlR('折现率（WACC）被悄悄调低')}以"美化"结论`,
//   `${hlR('终值增长率')}被随意上调`,
// ], '— 警惕假设被操纵')
```

---



**Identify topic → pick palette → build. Never skip this step.**

| Topic signal | Palette |
|---|---|
| TSMC / 台积电 / 晶圆 | E-Silicon Gold |
| NVIDIA / 英伟达 / GPU | E-NVDA Green |
| Apple / AAPL / 苹果 | E-Apple Silver |
| Memory / DRAM / Micron / MU / 存储 | E-Memory Blue |
| Tesla / TSLA | E-Tesla Red |
| Berkshire / Buffett / 巴菲特 | E-Omaha Burgundy |
| Reading / Books / 阅读 | E-Forest Study |
| AI / LLM / 大模型 | E-Neural Ink |
| Default | Style A amber |

### Palette Definitions

```
E-Silicon Gold (TSMC):   Light #f7f3eb | Accent #9a7420 | Text #1c1408 | Sub #7a6030
E-NVDA Green:            Light #f0f5f0 | Accent #1a7a1a | Text #0a1a0a | Sub #3a6a3a
E-Memory Blue (MU):      Light #f0f4fa | Accent #1a3d8a | Text #0a1a3a | Sub #3a5a8a
E-Omaha Burgundy:        Light #f8f2ec | Accent #7a1a1a | Text #1a0808 | Sub #6a3030
E-Forest Study:          Light #f2f6f0 | Accent #2a5a2a | Text #0a1a0a | Sub #3a5a3a
E-Neural Ink:            Light #f4f2f8 | Accent #4a2a8a | Text #1a0a2a | Sub #5a4a7a
E-Tesla Red:             Light #faf0f0 | Accent #c01010 | Text #1a0808 | Sub #6a2020
Style A amber (default): Light #f5f0e8 | Accent #8b6914 | Text #1a1410 | Sub #786050
Style C (conclusion):    Light #faf5ef | Red #b83030 | Green #2e6644 | Left rule: 4px solid #b83030
```

---

## ✦ Palette Rotation Rule — v6.3（强制）

**问题场景**：同一话题（如MU/美光）反复生成多套图卡时，若每次都套用 Topic Signal 表里映射的同一色板（如美光永远是 E-Memory Blue），用户会在短时间内看到大量同色调内容，产生视觉疲劳。

**规则**：
1. 生成新图卡前，先检查当前对话中**最近一次已生成的图卡集**使用了哪个色板。
2. 若 Topic Signal 表映射出的默认色板与最近一次使用的色板相同 → **必须换用另一个色板**，从下表按主题调性挑选次优选项：

```
默认被占用时的备选映射：
E-Memory Blue（默认: 存储/DRAM/MU）  → 备选: E-Silicon Gold（暖金，质感与专业感强）
E-Silicon Gold（默认: TSMC/晶圆）     → 备选: E-Omaha Burgundy 或 E-NVDA Green
E-NVDA Green（默认: 英伟达/GPU）      → 备选: E-Neural Ink
E-Omaha Burgundy（默认: 巴菲特/价值投资）→ 备选: E-Forest Study
其余主题 → 备选 Style A amber
```

3. 若用户在反馈中明确说"不要再用某色系"，记录为本次对话的硬性排除色板，后续所有图卡集（无论主题）都不得使用该色板，直到对话结束或用户解除限制。
4. 续篇/系列内容（如"第一篇""第二篇"）**鼓励主动换色板**，作为系列视觉区分手段，而非要求强行统一色板——除非用户要求"保持同一色板"。

---

## Style Distribution Per Card Set

```
Cover:       Light brand palette E — dot-grid + top rule + data tiles
Inner pages: Light brand palette E — data, bars, charts, tables
Conclusion:  Style C — ALWAYS (left red rule, SC_RED accent)
```

---

## 硅基解读 — Required on Every Inner Card

```javascript
function mkInsight(text) {
  const b = D({flex:'0 0 auto', borderLeft:`3px solid ${A}`, background:'rgba(ACC,.07)', borderRadius:'0 4px 4px 0', padding:'12px 14px'});
  b.appendChild(SP('// 硅基解读 · THE SILICON INTERPRETATION', {fontFamily:"'Space Mono',monospace", fontSize:'10px', color:A, letterSpacing:'.1em', display:'block', marginBottom:'8px'}));
  b.appendChild(TXT(text, {fontFamily:"'Noto Sans SC',sans-serif", fontSize:'15px', color:TX, lineHeight:'1.58', wordBreak:'keep-all'}));
  return b;
}
```

- **Voice**: one sharp insight connecting the data to a broader argument. Not a summary.
- **Length**: 2–3 sentences prose. Never a list.
- **Placement**: after single `GAP()` flex:1 spacer, before `GAP(10)` + footer.

---

## Interactive UI

```javascript
// Navigation: [←] [→] + dot indicators
// Buttons: [下载当前页] + [一键下载全部]
// Download: always capture live visible element (see Bug #2 section)
// downloadAll(): show(0) at end to restore first card
```

---

## Output

Save to `/mnt/user-data/outputs/` and present with `present_files`.

---

## Pre-Submit Checklist

### ⛔ #0 — Data Integrity (run FIRST, before any other check)
- [ ] For every number displayed: is it explicitly stated in the source document?
- [ ] No individual company data points (P/E, margins, growth rates) were inferred or estimated?
- [ ] Chart dimensions match available data — e.g. 3 bars for 3 data points, not 5?
- [ ] "待验证" labels from source are carried into the card where applicable?
- [ ] No "common knowledge" numbers substituted for missing source data?

### ⛔ Critical Bugs (check first — these cause silent failures)
- [ ] ALL text uses `TXT()` helper or `el.textContent` — NO `appendChild(D(), [T(x)])` pattern?
- [ ] Mixed bold+normal text uses `el.innerHTML` Pattern 3?
- [ ] `downloadCard()` calls `show(idx)` FIRST, then captures `container.firstChild`?
- [ ] NO hidden/offscreen clone element (`position:fixed; top:-9999px`) anywhere?
- [ ] 400ms settle delay before every PNG capture?
- [ ] `toPng` call includes `fontEmbedCSS: ''`? (Bug #3 — prevents Google Fonts CORS error)
- [ ] `toPng` call wrapped in `try/catch` with `alert` on error? (Bug #4 — makes failures visible)
- [ ] Anchor appended to `document.body` before `.click()`, then removed via `setTimeout`? (Bug #4)

### ⛔ Text Wrapping — Bug #5 (orphaned trailing tokens)
- [ ] Every YoY / growth badge in a flex row has `whiteSpace:'nowrap'` AND `flexShrink:'0'`?
- [ ] Every section pill / tag label has `whiteSpace:'nowrap'` AND `flexShrink:'0'`?
- [ ] Every bar row right-side value label has `whiteSpace:'nowrap'` AND `flexShrink:'0'`?
- [ ] No two meaningful values joined with `" / "` or `"→"` inside a single `TXT()` node in a shared-width container? (split into separate nodes instead)
- [ ] All bullet body text in columns < 300px wide uses `fontSize:'11px'` (not 12px)?
- [ ] Growth label color uses `barColor` (not hardcoded `GRN`) when color is derived from bar semantics?

### ⛔ 前瞻财务数据核查 — Bug #8（估值数字过期，最高严重性）
**此类错误在财经分析中不可接受。每张含估值数字的图卡上线前必须逐项确认。**
- [ ] 图卡中所有 Forward EPS 数字来自用户文档 OR 本次对话实时 web_search？
- [ ] 图卡中所有 Forward P/E 数字的分母（EPS）已经过实时核查？
- [ ] 公司过去90天内是否有财报发布？若有，分析师预测是否已同步上修？
- [ ] 任何来自 `extended search task` 的前瞻性数字是否已独立核查？
- [ ] 未经核查的前瞻数字是否已标注"待验证"并从估值推导中排除？

### ⛔ Card Fill Audit — 字体自适应（每张卡片独立执行）
- [ ] 标题与 `mkInsight()` 之间的内容块是否 **≥ 5 个主要组件**？若否（内容偏少），继续↓
- [ ] 内容偏少时：body 字号是否仍在最小值 15px？若是 → 升至 17px
- [ ] box/callout 正文是否仍在 14px？若是 → 升至 16px
- [ ] bar 行标签/数值是否仍在 13–14px？若是 → 升至 15–16px
- [ ] tile sub-text 是否仍在 11px？若是 → 升至 13px
- [ ] 升级后估算内容区高度是否 ≤ 700px？若超出 → 回退至上一步字号
- [ ] 内容组件已密集（≥ 5 块）时，是否已跳过字号升级（避免溢出）？

### ⛔ v6.2 Mobile Readability & Highlight Density
- [ ] All bullet() body text uses `fontSize:'15px'` (not 14px)?
- [ ] All table data cells use `fontSize:'14px'` (not 13px)?
- [ ] All numStep() title uses `fontSize:'15px'` and subtitle uses `fontSize:'13px'`?
- [ ] All bullet() and colBox() item text uses `innerHTML` (not `textContent`) to support highlight injection?
- [ ] Every text block ≥ 2 sentences has at least 2 inline highlights (`hlA`, `hlG`, or `hlR`)?
- [ ] No text block between card title and 硅基解读 has zero highlights if it contains a key scannable phrase?
- [ ] Cover with two named concepts uses comparison table (4 rows) instead of 2×2 tiles?
- [ ] Cover subtitle for named-concept cards uses 21px Space Grotesk with color-coded terms?

### ⛔ Hero Number Clipping — Bug #7 (dash-induced line break + ascender crop)
- [ ] Every hero number with `fontSize ≥ 28px` has `whiteSpace:'nowrap'`?
- [ ] Every hero number uses `lineHeight:'1.1'` (NOT `'1'` or `'1.0'`)?
- [ ] Hero number `<span>` elements use `display:'block'` (not inline)?
- [ ] Any hero value containing `–` `—` `-` `/` `~` or a space has `whiteSpace:'nowrap'`?

### ⛔ Text Wrapping — Bug #6 (flex-row label breaks — HIGHEST FREQUENCY BUG)
**Run this check on EVERY flex row that has a label on the left and a value on the right.**
- [ ] Every `hBar()` call uses the NEW signature `hBar(label, value, pct, color)` — NOT the old `hBar(label, labelW, ...)`?
- [ ] Every bar-row label (left side) has ALL THREE: `flex:'1'` + `minWidth:'0'` + `whiteSpace:'nowrap'`?
- [ ] Every bar-row value (right side) has BOTH: `whiteSpace:'nowrap'` + `flexShrink:'0'`?
- [ ] Every financial data row (label–value pair) uses the `labelValueRow()` pattern or equivalent?
- [ ] Every `epsTile` / `dataTile` period label has `whiteSpace:'nowrap'`?
- [ ] No label-value flex row uses only `wordBreak:'keep-all'` without `whiteSpace:'nowrap'`? (`wordBreak` alone does NOT prevent wrapping in flex containers)

### Layout & Fill
- [ ] Bottom blank (flex:1 spacer) ≤ 80px (≤10% of 800px)?
- [ ] Exactly ONE uncapped `flex:1` spacer per card, placed before insight block?
- [ ] Insight + footer anchored at bottom of card (NOT floating in middle)?
- [ ] Data tiles ≥ 88px tall?
- [ ] Horizontal bars ≥ 30px height?
- [ ] Major comparison boxes ≥ 120px tall?

### Readability — Inline Highlight System
- [ ] Every text block longer than 1 sentence has at least 1 highlight (`hlA`, `hlG`, `hlR`, `hlM`, or `bld`)?
- [ ] No more than 2–3 highlights per text block (over-highlighting is banned)?
- [ ] `hlG` used for positive outcomes / rule-met values (e.g. ">40%", "权利金落袋")?
- [ ] `hlR` used for hard constraints / risks (e.g. "< 1/5", "No Naked Call")?
- [ ] `hlA` used for brand / core positive concepts?
- [ ] `hlM` used for secondary strategy terms or caution context?
- [ ] `bld(text, color)` used for strong in-flow emphasis without background?
- [ ] When `mkInsight()` contains highlights, body uses `innerHTML` not `textContent`?
- [ ] `hlBg()`/`bld()` only used inside `el.innerHTML` assignments (Pattern 3), never inside `TXT()`?

### Visual-First（v6.3 强化为硬性检查）
- [ ] Each card has a "hero element" — one dominant number/chart visible in 3 seconds?
- [ ] **每张内页卡片（非封面/非结论页）至少有1个图表级元素**（hBar / Donut / Hero对比框 / Rating Ladder / Spectrum Bar / Badge Grid）？仅靠bullet+colBox文字堆砌的卡片视为不合格，必须返工。
- [ ] Rankings/comparisons use horizontal bars instead of bullet text?
- [ ] Color semantics consistent: GRN=bull, RED=bear, AMB=caution, A=brand data?
- [ ] Bullet bold prefix: `fontWeight:700 + color:ACCENT` for label, normal for body?
- [ ] Section separator labels: `Space Mono 10px letterSpacing:.07em`?

### v6.3 标题高亮检查
- [ ] 每张卡片主标题使用 `bigTitle()`，且对核心关键词/数字做了 `<span style="color:...">` 颜色高亮（不是整行单色纯文字）？
- [ ] 高亮词是该卡片硅基解读的核心判断词，而非泛泛虚词？

### v6.3 数据框关联性检查
- [ ] 每个 `dataTile()` 都能在该卡片的 `mkInsight()` 文本中找到对应呼应？没有"为了好看硬塞"的无关数字？

### v6.3 色板轮换检查
- [ ] 若本次对话此前已生成过图卡集，本次色板是否与上一套不同（除非用户要求保持一致）？
- [ ] 若用户曾明确要求排除某色系，本次及后续是否都未使用该色系？

### Cover Page
- [ ] Dot-grid + diagonal gradient + top rule present?
- [ ] 2×2 data tiles show actual data (not empty)?
- [ ] Bullet bold prefix pattern applied (innerHTML Pattern 3)?

### Typography & Palette
- [ ] Topic identified → brand palette selected before coding?
- [ ] Space Grotesk 700 for all hero numbers?
- [ ] 硅基解读 body text ≥ 15px?
- [ ] Conclusion page uses Style C (left red rule)?

### Technical
- [ ] html-to-image only (not html2canvas)?
- [ ] `pixelRatio:2`, `cacheBust:true`?
- [ ] All cards exactly 600×800px?
- [ ] No Syne font anywhere?
- [ ] No blue-black backgrounds?
