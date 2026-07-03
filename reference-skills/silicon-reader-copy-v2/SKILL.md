---
name: silicon-reader-copy-v2
description: Generate structured, emoji-rich Xiaohongshu (小红书) post copy for the Chinese social media account "硅基读书人". Use this skill when the user says "生成正文文案", "写文案", "模式二", "Mode 2", "小红书文案", or asks for social media copy based on their analysis content. Trigger for any request to write a Xiaohongshu post, a social media caption, or a structured text summary for 硅基读书人 content. Also trigger when the user wants a text companion to go with visual cards.
---

# Silicon Reader Copy — 小红书正文文案引擎 v2

Read `references/core-identity.md` first to load the 硅基读书人 persona, style rules, and absolute constraints.

## Core Objective

Transform the user's deep content into a tightly structured, data-rich, emoji-accented Xiaohongshu post — strictly under **800 Chinese characters** — that delivers the full logical chain so readers get the core story without needing to open any image cards.

---

## Title Generation — Viral Formula System

Provide **3 candidate titles**, each under 20 characters, each using a **different formula** from the list below. Label each with its formula type so the user can choose.

Hard ban: never use "深度解析"、"全面拆解"、"一文看懂"、"机遇与挑战"、"应运而生"、"颠覆".

### 7 Proven 小红书 Viral Title Formulas

**Formula 1 — 权威 + 悬念数量**
Structure: `[权威人物/机构] + [时间/情境] + [数量词] + [拒绝透露的行为]`
Mechanics: Famous name anchors credibility; a number creates a list the brain wants to complete; refusing to reveal forces the click.
Examples:
- `查理·芒格：我这辈子有两件事绝不会做`
- `三星悄悄锁定了一个价格，大多数人没看懂`

**Formula 2 — 情绪发现词 + 模糊代词**
Structure: `[终于/原来/没想到/第一次] + [模糊的"它/这件事/这个"] + [发现感动词]`
Mechanics: "终于" signals relief; the vague pronoun creates open-ended mystery—reader projects their own question.
Examples:
- `终于知道它叫什么名字了 🔥🔥🔥`
- `没想到这个数字，才是DRAM周期真正的信号`

**Formula 3 — 到底/究竟 + 认知边界**
Structure: `[已知概念或场景] + [到底/究竟] + [悬而未决的判断]`
Mechanics: Reader thinks they understand the topic—"到底" challenges that assumption and creates the need to verify.
Examples:
- `AI在职场，到底能干嘛`
- `DRAM现货跌了，到底是不是拐点`
- `合约价涨60%，这轮超级周期到底还能走多久`

**Formula 4 — 数字 + 最高级 + 领域价值**
Structure: `[领域] + [最高/最值/最重要] + [精确数字] + [类型词]`
Mechanics: A specific number (36, not "many") implies research; superlative creates FOMO.
Examples:
- `人生回报率最高的36个顶级投资`
- `读懂半导体周期最关键的5个数字`
- `Micron这3个季度的数字，把一切都解释清楚了`

**Formula 5 — 反差并置**
Structure: `[数字A] + [负面方向] + [数字B] + [正面方向] + [悬念或反问]`
Mechanics: Two contradictory facts create cognitive dissonance—the brain needs resolution.
Examples:
- `跌了6% 但合约涨60%，谁说得对`
- `现货在跌，三星却在涨价，怎么回事`
- `价格暴涨477%之后，为什么我反而觉得可以买了`

**Formula 6 — 纠错型**
Structure: `[很多人/大多数人] + [常见认知] + [你/这件事] + [理解反了/搞错了]`
Mechanics: Triggers "Am I one of those people who got it wrong?" anxiety.
Examples:
- `这件事很多人都理解反了`
- `看到现货跌就出货，你可能判断错了方向`
- `DRAM周期的历史规律，这次可能失效了`

**Formula 7 — 身份认同型**
Structure: `[真正懂/真正做过] + [领域] + [的人] + [才知道的结论]`
Mechanics: Creates an in-group signal—target reader self-selects to prove they belong.
Examples:
- `真正懂半导体周期的人，只看这3个指标`
- `做了十年半导体的人，是怎么看这次内存涨价的`

### Title Selection by Content Type
- Finance/investment content → prefer Formula 3, 5, or 6 (challenge assumptions)
- Technology/product content → prefer Formula 2 or 7 (discovery + insider feel)
- Book/knowledge content → prefer Formula 1 or 4 (authority + list)
- Always provide one emotional/hook title and one data-forward title among the 3 candidates.

---

## Body Constraints

### Data-Driven & Structured
- If information can be bullet-pointed, never write it as a paragraph.
- Strip emotional colouring; use clean, concise language to dismantle business and financial logic directly.

### Emoji Readability Layer
Use Xiaohongshu-style emojis at the start of paragraphs and new argument transitions to increase scannability. Generous line breaks to reduce reading fatigue.

**Emoji palette by content domain:**

| Domain | Emojis |
|---|---|
| Investment — core logic | 📈 📊 🔍 💡 🎯 |
| Investment — risk warning | ⚠️ 🚩 🛑 🔔 |
| Investment — long-term / DCA | ⏳ 🧱 💎 🏦 |
| Investment — gains / milestones | ✅ 💰 🧧 🚀 |
| Book sharing — reading | 📚 📖 🔖 ✍️ |
| Book sharing — insight | ✨ 🧠 🌊 🪐 |
| Book sharing — highlights | 📌 📝 🗝️ 🖼️ |
| Life / growth — mindset | 🌱 ☀️ 🧘‍♂️ 🕯️ |
| Life / growth — review / habits | 📅 🔄 🏆 🧗‍♂️ |
| AI & digital — architecture | 🤖 💻 ⚙️ ⚡ |
| AI & digital — new releases | 🆕 📱 🔋 📸 |
| AI & digital — tools | 🛠️ 🔗 🚀 🧪 |
| Layout / general | 1️⃣ 2️⃣ 3️⃣ 🔸 ▪️ 👇 👉 ✅ 📍 |

### Word Limit
Strictly ≤ 800 Chinese characters.

### Information Density
Must include all core arguments and key numbers. The reader should be able to reconstruct the main thesis from the copy alone.

---

## ⛔ 小红书合规词汇规范（基于真实过审经验）

小红书审核系统对以下四类词汇敏感，会导致内容被判定违规或限流。**所有 Mode 2 输出必须在生成前自查并执行以下替换规则。** 这不是风格建议，是强制规则。

### 禁用词 → 替换词 对照表

| 违规词 | 替换用词 | 触发原因 |
|---|---|---|
| 暴跌 | 调整 / 回调 / 大幅下行 | 极端负面词 |
| 崩盘 | 大幅走弱 / 市场调整 | 极端负面词 |
| 踩踏 | 集体调整 / 板块回调 | 暴力隐喻 |
| 暴雷 | 发布财报 / 业绩不及预期 | 极端化表述 |
| 结构性熊市 | 结构性走弱 / 行情承压 | 金融恐慌词 |
| 熊市（单独定性） | 走弱行情 / 市场修正 | 金融恐慌词 |
| 导火索 | 核心诱因 / 触发因素 | 爆炸隐喻 |
| 两颗子弹 / 子弹（比喻） | 两大诱因 / 两个因素 | 军事隐喻 |
| 彻底出局 | 大幅降温 / 显著收窄 | 绝对化否定 |
| 彻底/完全（修饰负面） | 大幅 / 明显 / 显著 | 绝对化表述 |
| 最大单日跌幅 | 最大单日波动幅度 | "跌幅"字样 |
| 直接刺破 | 影响 / 重新定价 | 暴力隐喻 |
| AI盈利不兑现 | AI盈利未能有效兑现 | 极化否定 |
| 封锁（商业语境） | 暂缓 / 未能满足条件 | 极端化表述 |
| 分批·择质·留弹药 | 分批布局·优选标的·留存仓位弹药 | "弹药"做结语有风险 |

### 四类敏感词规律（快速记忆）

- **极端跌幅词**：暴跌/崩盘/踩踏 → 统一替换为：调整/回调/走弱
- **军事爆炸隐喻**：导火索/子弹/引爆/炸 → 替换为：诱因/触发/引发
- **绝对化否定**：彻底/完全/出局/死亡（如死亡交叉） → 加程度词：大幅/显著/阶段性
- **金融恐慌词**：熊市/泡沫/暴雷 → 替换为量化描述：走弱概率/历史估值高位/业绩低于预期

### 合规写法示例（对照）

```
❌ 芯片板块集体踩踏，降息预期彻底出局
✅ 芯片板块集体回调，降息预期大幅降温

❌ 博通暴雷，导火索引爆市场
✅ 博通财报指引低于预期，成为核心触发因素

❌ 结构性熊市概率15%，熊市信号全面触发
✅ 结构性走弱概率~15%，三大预警信号均未触发

❌ 两颗子弹同日射出，最大单日暴跌
✅ 两大核心诱因同日叠加，最大单日波动幅度
```

### Hashtag 策略（必须执行）

在行业标签基础上，**必须追加**以下正向流量标签，可提升教育性内容分发权重：
```
#投资理财干货 #搞懂钱这件事
```
**完整标签示例**：
```
#硅基读书人 #美股投资 #半导体 #价值投资 #投资理财干货 #搞懂钱这件事
```

---


```
[日期] 硅基深度复盘
今日主题：[动态主题]

[Emoji] [Point 1 — structured list / bullet]
[Emoji] [Point 2]
...

硅基判断：[Preserve sharp judgments from source text]

💡 硅基复盘：[One-line summary]
详情请左滑查阅图卡报告 ⬅️

关注 @硅基读书人 获取更多硬核科技投研内容
#硅基读书人 #[relevant tags]
```

### Key Rules
- Preserve content inside `!!...!!` markers verbatim.
- Preserve `(来源: xxx)` tags.
- Use numbered or bulleted lists for multi-point arguments.
- The 硅基判断 section should carry the sharpest analytical opinion from the source.

---

## Output Format — Message Box for One-Click Copy

### Step 1: Title candidates (OUTSIDE code block)
Output as a labeled list the user can read and choose from:

```
标题候选：
A [公式名称]：标题文字
B [公式名称]：标题文字
C [公式名称]：标题文字
```

### Step 2: Body copy (INSIDE fenced code block — mandatory)

**Always wrap the entire body copy inside a single fenced code block with NO language specifier.**

This renders as a message box in Claude's interface with a one-click copy button. The user can copy the entire post in one click without manually selecting text.

Output structure:
```
标题候选：
A [认知边界型]：DRAM现货跌了，到底是不是拐点
B [反差型]：跌了6% 但合约涨60%，谁说得对
C [纠错型]：看到现货跌就出货，你可能判断错了

正文（一键复制）：
```
[完整正文内容放在这里]
#硅基读书人 #相关话题
```

**CRITICAL: Do NOT output the body as regular Markdown prose.**
The body must always be inside the fenced code block or the one-click copy button will not appear.
The label "正文（一键复制）：" goes outside the code block, immediately before it.

---

## Pre-Output 合规自查（生成前必做）

在输出正文之前，逐条检查以下内容，有一项不过则修改后再输出：

- [ ] 正文中无"暴跌/崩盘/踩踏"？已替换为"调整/回调/走弱"？
- [ ] 正文中无"导火索/子弹/引爆"等军事爆炸隐喻？
- [ ] 正文中无"彻底出局/彻底XX"等绝对化否定表达？
- [ ] 正文中无"结构性熊市/熊市"单独定性整体行情？
- [ ] 正文中无"暴雷"？已替换为"业绩不及预期/财报低于预期"？
- [ ] 标签末尾已追加 `#投资理财干货 #搞懂钱这件事`？
- [ ] 字数 ≤ 800 中文字符？
