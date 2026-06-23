# AXA 项目：ArXiv → 能力差值 + 工程差距 → 创业洞察

## 〇、定位声明

**AXA 不是一个论文阅读器，而是一个"AI 能力变化雷达"。**

输入：arXiv 每日新论文（cs.AI / cs.LG / cs.CV / cs.CL / cs.RO / cs.SE）
输出：能力变化信号 → 趋势聚类 → 可行动的商业洞察

### 三层架构总览

```
┌─────────────────────────────────────────────────┐
│                 AXA 三层体系                      │
├─────────────────────────────────────────────────┤
│  Layer 1: 自媒体层 ✅ 已完成                      │
│  输出：每日精选解读 → 公众号/视频号/推特          │
│  价值：建立"能提前看到东西"的声誉                  │
├─────────────────────────────────────────────────┤
│  Layer 2: 理论层 ← 🎯 当前工作重点                │
│  输出：Paper Object + Cluster + Startup Map      │
│  价值：构建能力雷达、形成判断力、积累时间序列       │
├─────────────────────────────────────────────────┤
│  Layer 3: 实践层（GitHub）→ 下一阶段              │
│  输出：Repo Object + Build/Launch/Traction 信号  │
│  价值：验证理论、发现产品形态、对齐市场需求         │
└─────────────────────────────────────────────────┘
```

### 三条核心哲学

> arXiv 是人类"在定义什么问题、用什么方法证明"的公共记录。
> GitHub 是人类"在用什么方式把问题解决"的公共记录。
> 把两个雷达叠在一起看同一个关键词/行业/能力线，你就会比绝大多数人早 6 个月看到未来。

---

## 一、五级筛选流水线

```
arXiv Raw (161篇)
    │
    ▼
[L1 硬过滤] ──→ 砍掉 70%
    │  规则：纯性能+1%、无应用场景、无新结构/新问题
    │  产出：~50篇
    ▼
[L2 信号过滤] ──→ 留下 10–15%
    │  3个问题：是否有能力变化？是否多团队同时做？是否触达真实世界？
    │  满足 ≥2 个 → 保留
    │  产出：~15篇
    ▼
[L3 创业过滤] ──→ 筛出 1–3%
    │  3个问题：能力能变成产品吗？存在工程鸿沟吗？有明确付费方吗？
    │  全部满足 → 核心论文
    │  产出：3–5篇
    ▼
[L4 能力聚类] ──→ 从离散论文到趋势簇
    │  按能力标签 + 问题类型 + 行业领域聚类
    │  产出：5–10个能力演化簇
    ▼
[L5 创业映射] ──→ 从趋势到机会
    │  每个簇 → 未来能力 + 行业影响 + 创业机会
    │  产出：Builder Report
```

---

## 二、arXiv 类别范围（问题一）

### 决定：锁定五个 + 增加一个 + 溢出监听

```
✅ cs.AI   — 人工智能（主矿脉）
✅ cs.LG   — 机器学习（方法源头）
✅ cs.CV   — 计算机视觉（感知能力）
✅ cs.CL   — 计算语言学（语言能力）
✅ cs.RO   — 机器人学（行动能力）
🆕 cs.SE   — 软件工程（AI 编码 + Agent 工具链）
📡 溢出监听 — cs.HC, cs.CR, cs.IR（仅收交叉列表至 cs.AI 的）
```

### 能力标签与类别的映射

| 能力标签 | 主要来源 | 说明 |
|----------|----------|------|
| reasoning | cs.AI, cs.LG | 推理、规划、逻辑 |
| generation | cs.CL, cs.CV | 文本/图像/视频生成 |
| perception | cs.CV, cs.RO | 视觉感知、环境理解 |
| action | cs.RO, cs.AI | 机器人执行、Agent行动 |
| memory | cs.AI, cs.CL | RAG、长上下文、记忆机制 |
| interaction | cs.CL, cs.CV | 多模态交互、对话系统 |

### 溢出监听规则

> 如果一篇论文列在 cs.HC / cs.CR / cs.IR，同时交叉列在 cs.AI 或 cs.LG → 收入；否则 → 放弃。

---

## 三、Paper Object 3.0（最终数据结构）

```json
{
  "meta": {
    "arxiv_id": "",
    "title": "",
    "url": "",
    "published": "",
    "primary_category": "",
    "authors_summary": "前3作者 + 机构类型速判"
  },

  "classification": {
    "research_type": "model | method | system | benchmark | application | position",
    "domain_tags": [],
    "capability_tags": [],
    "problem_type": "efficiency | capability_limit | reliability | safety | scaling"
  },

  "soul": {
    "capability_delta": "🔥 这篇论文让AI往前推进了什么能力？",
    "engineering_gap": "🔧 论文能做到但市场还没产品化的具体东西",
    "half_life": "3m | 6m | 12m | 24m",
    "expiry_date": "YYYY-MM-DD",
    "decay_reason": "为什么猜这个时间？",
    "status": "active | decaying | archived"
  },

  "signals": {
    "team_strength": "weak | moderate | strong",
    "has_assets": false,
    "cross_listed_to_csSE_or_csHC": false,
    "multi_team_convergence": false
  },

  "startup_seed": {
    "use_cases": [],
    "product_form_hint": "",
    "time_to_market": "short | mid | long"
  },

  "scoring": {
    "capability_shift": 0,
    "engineering_gap_size": 0,
    "startup_readiness": 0,
    "final_signal": 0
  },

  "visibility": {
    "public": ["meta", "classification", "soul.capability_delta"],
    "private": ["soul.engineering_gap", "soul.half_life", "startup_seed", "scoring"]
  }
}
```

### 灵魂字段 = capability_delta + engineering_gap 的孪生配对

> capability_delta 回答："AI 变了什么"
> engineering_gap 回答："这个变化打开了哪扇还没人推的门"
> 两个字段合在一起，才构成 AXA 真正的灵魂。

---

## 四、执行环境

| 维度 | 配置 |
|------|------|
| LLM 引擎 | DeepSeek API（主力），Claude API（预留备用） |
| 存储后端 | Obsidian 本地仓库 `D:\Brain`，Markdown + 双向链接 |
| 当前阶段 | 第 1 阶段：半自动化（手动 L1/L2/L3 + DeepSeek 跑 Prompt） |
| 日报落点 | `D:\Brain\AXA\Daily\` 按日期归档 |

---

## 五、Prompt 系统

### Prompt 1：单篇解析引擎

```
你是一个 AI 能力分析与创业映射引擎。

输入一篇 arXiv 论文的标题、摘要、作者、机构、分类标签。
输出一个严格的 JSON，字段如下：

【classification】
- research_type: model / method / system / benchmark / application / position
- domain_tags: 行业领域列表（healthcare / law / finance / robotics / enterprise / content / infra / education / science）
- capability_tags: 从 [reasoning, generation, perception, action, memory, interaction] 中选
- problem_type: efficiency / capability_limit / reliability / safety / scaling

【soul】
- capability_delta: 🔥 最关键字段。用一句"从X → 到Y"描述AI能力被往前推进了什么。
  例如："从单步推理 → 多步可控推理"；"从静态图像理解 → 可操作空间理解"
- engineering_gap: 这篇论文能做到但市场还没产品化的具体东西
- half_life: 3m / 6m / 12m / 24m
- decay_reason: 为什么猜这个半衰期

【signals】
- team_strength: weak / moderate / strong
- has_assets: 是否提供代码/数据/benchmark
- multi_team_convergence: 是否有迹象表明多个独立团队在做同样的事

【startup_seed】
- use_cases: 可能的商业场景，至少2个
- product_form_hint: API / SDK / SaaS / 插件 / Agent / 硬件
- time_to_market: short（6个月内）/ mid（6-18个月）/ long（18个月以上）

【scoring】
每个维度 0-100：
- capability_shift: 能力推进幅度
- engineering_gap_size: 工程鸿沟大小
- startup_readiness: 创业可行性
- final_signal: 综合信号强度

要求：
1. 始终从"这个能力可以变成什么产品"的视角来看论文
2. capability_delta 必须写得具体，禁止笼统
3. 返回纯 JSON，不要额外解释
```

### Prompt 2：趋势聚类引擎

```
你是一个 AI 能力趋势分析引擎。

输入：当天所有高信号论文的 Paper Object 列表（JSON数组）
输出：5-10个聚类簇，按【能力演化方向】聚类，而非学科分类。

每个聚类输出：

{
  "cluster_name": "簇名（反映能力变化，非学科名）",
  "capability_evolution": "这个方向上的能力在怎么变化",
  "papers_count": 0,
  "arxiv_ids": [],
  "why_now": "为什么现在这个方向在加速",
  "convergence_signal": "是否多个独立团队在同时推进",
  "trend_direction": "emerging | growing | stable",
  "key_capability_delta_summary": "这个簇共同的能力推进方向"
}

重要：
- 聚类的依据是 capability_tags + problem_type + domain_tags 的交集
- 不是 "CV论文放在一起"，而是 "提升感知可靠性的论文放在一起"
- 如果一个簇里只有1篇论文，降级为离群点
```

### Prompt 3：创业映射引擎

```
你是一个 AI 创业策略引擎。

输入：一个能力趋势聚类
输出：这个聚类对应的创业机会

{
  "cluster_name": "",
  "future_capability": "12个月后，这个方向的能力会达到什么水平",
  "affected_industries": [],
  "current_bottleneck": "当前卡住这个能力的核心瓶颈",
  "engineering_gap": "论文已经能做到，但市场上没有对应产品的东西",

  "startup_opportunities": [
    {
      "idea_name": "",
      "one_liner": "",
      "wedge": "最小切入点",
      "icp": "目标客户画像",
      "product_form": "",
      "why_now": "",
      "moat_hint": "潜在护城河方向",
      "time_to_revenue": "short|mid|long"
    }
  ],

  "contrarian_take": "关于这个方向，有没有一个主流认知是错的？"
}
```

---

## 六、十二个基石问题（AXA 运维手册）

### 问题一：arXiv 类别范围确认

**问题**：arXiv 类别是否就锁定 cs.AI / cs.LG / cs.CV / cs.CL / cs.RO？还是需要增删？

**解析**：类别范围决定数据源的宽度。太窄会漏掉跨学科信号（比如软件工程方向的 Agent 工具链论文），太宽会增加噪音。核心是找到"刚好覆盖全部六个能力标签"的最小类别集合。

**推理**：
- 五个原始类别恰好覆盖 reasoning/generation/perception/action/memory/interaction 六个能力维度
- cs.SE 正在成为"AI 工程化"的主战场——Agent 编排、评估框架、MCP 生态
- cs.HC/cs.CR/cs.IR 有价值但产量低——用溢出监听代替全量追踪
- 加 cs.SE 后总量约 180-200 篇/天，L1 硬过滤后仍为 50-60 篇，认知负担不变

**答案**：锁定五个 + 增加 cs.SE + 建立溢出监听机制（cs.HC/cs.CR/cs.IR 仅收交叉至 cs.AI 的）。

---

### 问题二：capability_delta 是否为灵魂字段

**问题**：`capability_delta` 是否应该是整个 Paper Object 的核心视角？还是应该换一个（如"商业可行性"）？

**解析**：灵魂字段决定了整个系统的"眼睛看哪里"。选错了，整个 AXA 的洞察方向就会偏离。候选视角包括：能力变化（capability_delta）、商业可行性（startup_viability）、新颖性（novelty）、问题类型（problem_type）。

**推理**：
- 能力变化是所有商业机会的"上游变量"——先有能力变化，才可能有商业机会
- 但单独的 capability_delta 不直接转化为行动——需要 engineering_gap 做"商业转化器"
- startup_viability 太下游（取决于团队/时机/执行），novelty 不等于重要性，problem_type 是运营标签不是洞察视角
- capability_delta 回答"AI 变了什么"，engineering_gap 回答"这个变化打开了哪扇还没人推的门"

**答案**：capability_delta + engineering_gap 的孪生配对构成 AXA 的灵魂。左眼看能力变化，右眼看工程鸿沟。

---

### 问题三：筛选一致性问题

**问题**："每天 161 篇 → 3–5 篇"的筛选链，如何保证连续 90 天的判断不漂移？

**解析**：筛选一致性是 AXA 的根基。如果判断标准随状态波动而随机漂移，积累的时间序列就不可靠。漂移的来源有两种：好漂移（认知升级导致标准演化）和坏漂移（疲劳、分心导致随机波动）。需要机制来抑制坏漂移，同时允许好漂移有节奏地发生。

**推理**：
- L1 硬过滤应该写成布尔判断，不能依赖直觉——布尔表达式在任何状态下返回相同结果
- 认知科学中的"校准锚"机制：每天筛选前重读昨天的核心论文，用昨天的判断调今天的阈值
- 90 天后必须做一次回溯审计——看自己标注的高分论文是否仍然成立，计算错判率

**答案**：三条硬规则。

**规则一：L1 布尔锁死**
```
直接丢弃：
├── 标题含 "improved / better / enhanced / towards" + 具体数字 → 性能刷点，丢
├── 摘要第一句出现 "achieving state-of-the-art on [benchmark]" → 刷榜，丢
├── 作者 ≥ 15 人 + 机构全是 Google/OpenAI/Meta → 大厂军备竞赛，降权
└── 纯理论证明，无实验，无系统，无数据 → 丢

保留：
├── 标题定义了新问题（"Can LLMs do X?" / "Why can't models Y?"）
├── 摘要出现了新结构（framework / system / benchmark / pipeline — 不是新 loss）
├── 机构类型混合（academic+industry / hospital+university）
└── 开源了代码/数据（在摘要或末尾明确提到）
```

**规则二：每日锚定重读**——筛选前花 3 分钟重读昨天核心论文的 capability_delta。

**规则三：90 天回溯审计**——第 91 天重审过去 90 天 final_signal≥80 的论文，计算错判率。

---

### 问题四：engineering_gap 验证问题

**问题**："论文能做到但市场还没做"——你如何知道市场真的没做？

**解析**：engineering_gap 是 AXA 最具商业价值的判断，也是最容易出错的判断。你以为没人做，其实有 3 家 YC 公司已经在做了。你以为市场做了，其实那家"竞品"只是个 PPT 公司。调研竞品是无底洞——你需要的是替代机制。

**推理**：
- 竞品调研无法穷尽，但可以用三个独立信号源交叉验证来替代
- 每个信号源是独立的——它们同时出错的概率远低于单个信号源出错的概率
- 验证结果不应该是"是/否"，而应该是"确信度"——这本身就是有价值的信息

**答案**：三源交叉验证。

```
源 A — 论文 related work：
  是否引用了已经在做这件事的产品/公司？无 → gap 可能性 +1

源 B — GitHub 快速扫描：
  近 6 个月是否有新 repo 在尝试同样的事？无 → gap 可能性 +1

源 C — 产品命名信号：
  是否有一个被广泛接受的品类名？无 → gap 可能性 +1
```

| 三源结果 | 状态 | 含义 |
|----------|------|------|
| 三源全阴性 | 🟢 confirmed | 真实 gap |
| 两源阴性 | 🟡 probable | 待观察 |
| 一源或零源阴性 | 🔴 uncertain | 可能不是 gap |

**每周 15 分钟动作**：翻出本周 "probable" 的 gap，搜索品类名是否出现。出现→降级，未出现→升级。

---

### 问题五：冷启动问题

**问题**：前 30 天几乎没有趋势数据，这段时间的价值如何最大化？

**解析**：时间序列是 AXA 最终极的护城河，但第一个月只有散点没有曲线。如果前 30 天只产出日报却看不见趋势，项目容易因缺乏正反馈而中断。冷启动期需要换一个输出指标和一个反馈回路。

**推理**：
- 第 1-7 天的日报不应该写任何趋势判断——没有基线，判断就是猜测
- 但可以积累"能力维度分布"——每天六标签出现次数，7 天就能形成初步的形状
- 第 7 天出第一份周报，第 30 天出第一份月报——曲线开始有意义
- 冷启动期的正反馈不是"看到了趋势"，而是"看到了数据在积累"

**答案**：

**第 1-7 天**：只做筛选 + Paper Object，每天记三个数字（六标签出现次数、五问题类型出现次数、strong 信号论文数），不写趋势判断。

**第 7 天（周报）**：六能力标签分布图、哪个标签连续 7 天出现核心论文（早期信号）、哪个标签 7 天零出现（盲区信号）。

**第 30 天（月报）**：30×6 条标签数据形成 6 条曲线，首次可以说"X 方向在加速"。

**冷启动正反馈回路**：每周六花 10 分钟看 Obsidian 双向链接图——engineering_gap 之间的关联图每周都在变密。图变密的速度 = 正反馈。

---

### 问题六：三层不对称反馈问题

**问题**：arXiv（日 161 篇）、GitHub（日数百 repo）、自媒体（日几个热点）——信息密度和更新频率完全不同。如果 80% 的日子里三层信号根本对不齐，"对齐"会不会变成形式主义？

**解析**：三层对齐不是"每日同步"，而是"状态监控"。arXiv 上出现的能力变化，GitHub 上可能 3-6 个月后才有人跑通。自媒体热点往往是公众叙事，和研究前沿之间永远有滞后。这个滞后本身就是信息。

**推理**：
- 日报不应该强制回答对齐问题——"无"是一个合法且有价值的答案
- 80% 的日子里三层没有共振信号是正常现象，不是系统失败
- 月报才做真正的三层共振分析——当月能力主线是什么？GitHub 有没有回响？自媒体有没有开始讨论？
- 最值钱的信号是：arXiv 已密集讨论但 GitHub 和自媒体都没动静——这就是 1-3 个月的提前量窗口

**答案**：

**每日动作（3 分钟）**：日报末尾固定三个条目——arXiv→GitHub？GitHub→论文？自媒体热点？允许"无"。

**每周动作（10 分钟）**：翻本周标记"无关联"的自媒体热点，问：这个热点对应的能力在最近 30 天 arXiv 里有没有出现过？如果出现过→记录提前量天数。N 的大小 = 公众认知滞后研究前沿的时间。

**每月动作（30 分钟）**：AXA Monthly Alignment Report——共振信号有/无？如果有，是共识形成还是泡沫接近？哪个层面在"等"其他层面？这个等待期就是窗口。

---

### 问题七：工具与洞察的悖论

**问题**：如果 AXA 给了你比别人早 3-6 个月的能力信号，你用它"自己做产品"的回报远大于"把它做成产品卖给别人"。但如果它只作为内部工具，它永远无法规模化。你打算把 AXA 放在这个光谱的哪个位置？

**解析**：这是"研究型创业者"的独特生态位。纯学者完全公开，纯商人完全私有——你既不是纯学者也不是纯商人。你需要一个策略：什么公开（建立声誉）、什么私有（保持行动优势）。

**推理**：
- 原始论文 → 核心论文筛选 → capability_delta 这条线：公开发布，建立"这个人能提前看到东西"的声誉
- engineering_gap 验证结果 → 创业机会映射 → 时间序列数据 → 主观判断标注：只留给自己
- 观众看到的是"这个人总能挑出对的论文"——这是展示品味，不是送鱼
- "能提前看到东西"的声誉是极其昂贵的虚拟财富——大多数人喊破喉咙也没人听到，但一旦建立起来，价值不可逆转
- Paper Object 的 visibility 字段应该从设计层面区分 public 和 private

**答案**：AXA 的原始信号层对外开放（建立声誉），决策层留给自己（保持行动优势）。

```
这条线以上：公开发布（自媒体层）→ 建立"能提前看到东西"的声誉

这条线以下：只留给自己
├── engineering_gap 验证结果
├── 创业机会映射
├── 你自己的主观判断
└── 时间序列数据
```

---

### 问题八：解读链衰减问题

**问题**：arXiv 作者 → 论文 → DeepSeek → Paper Object → 你 → 日报 → 创业决策——六层解读链。每一层都在损失信息、引入噪音、叠加偏见。你如何确定某个"洞察"来自论文本身，而不是来自 DeepSeek 的幻觉、你的疲劳、或你在第三层时就想看到的结论？

**解析**：任何中介层都会引入信息损失——这不是对 DeepSeek 的不信任，是对基本通信原理的尊重。LLM 有一个容易被忽视的偏差：它倾向于"理解得太好"——把模糊的论文解读得过于清晰，把不确定的贡献包装成确定的。如果连续 30 天只看 Paper Object 不看原文，你的判断力就变成了 DeepSeek 判断力的代理变量。

**推理**：
- 需要在解读链上埋"回源校验点"——强制定期回到原文验证
- 校验点 A（检测 DeepSeek 系统偏差）最重要——每周随机抽一篇 Paper Object，人工对比原文摘要
- 校验点 B（检测你自己的解读偏差）——日报写完后回头读原文摘要
- 校验点 C（检测长期判断偏差）——月底回源读 introduction + related work 确认 gap 是否仍然成立

**答案**：三个回源校验点。

| 校验点 | 频率 | 动作 | 检测对象 |
|--------|------|------|----------|
| A | 每周 1 次 | 随机抽 1 篇 Paper Object，人工对比原文摘要 vs capability_delta | DeepSeek 系统偏差 |
| B | 每日 | 日报写完后读 3 篇核心论文的原文摘要 | 你自己的解读偏差 |
| C | 每月 | 对每个"仍然觉得重要"的 gap，重读原文 introduction + related work | 长期判断漂移 |

模板文件：`D:\Brain\AXA\Meta\Calibration_Check.md`

---

### 问题九：狗为什么不叫

**问题**：福尔摩斯的线索是"狗在半夜没有叫"——应该发生但没有发生的事情。arXiv 上的"狗没叫"是什么？一个能力维度连续 30 天没有核心论文？一个顶级实验室突然停止在某方向发论文？怎么区分"真的没进展"和"你没看到进展"？

**解析**：人类大脑天然对"发生了的事"敏感，对"没发生的事"迟钝。"没有论文"本身不是信号——因为没有系统能区分"没发生"和"没检测到"。但"偏离预期"是信号。你需要结构性机制来补偿这个认知盲区。

**推理**：
- 每月初定义 3 条"本月预期"，月底对照实际观测——偏差的方向告诉你：你对世界的理解哪里错了
- 同时需要一个自动的"沉默计数器"——不需要你主动定义预期，连续 N 天零论文自动触发
- 预期不需要很准——它们的作用是让你"有被惊讶的能力"

**答案**：双层机制。

**机制一：每月预期定义**（写在 `Meta\Monthly_Expectations.md`）

```
2026 年 7 月预期：

预期 1：Agent 工作流/编排方向 → 论文密度应该继续上升
  如果没上升 → 信号：方向可能遇到瓶颈，或已进入工程化阶段

预期 2：多模态+医疗 → 应该开始出现真实临床验证论文
  如果没出现 → 信号：研究→实践的裂缝比想象中大

预期 3：至少 1 篇"AI 安全 + Agent 执行"的交叉论文
  如果没出现 → 信号：安全研究没跟上 Agent 能力演进，这是即将爆发的缺口
```

**机制二：沉默计数器**（日报自动记录）

```markdown
## 🔇 沉默信号
- 连续 N 天能力标签 [reasoning] 零核心论文：N = ___
- 连续 M 天行业标签 [healthcare] 零核心论文：M = ___
- N > 14 或 M > 14 → 自动进入月报讨论
```

---

### 问题十：下注之后的确认偏误

**问题**：假设 AXA 运行 60 天后，你选了一个方向开始做产品。从下注的那一天起，AXA 不再是中立的雷达——它会变成确认偏误的放大器。你会无意识地给"支持我方向"的论文打更高的 final_signal，给"挑战我方向"的论文找理由降级。怎么确保 AXA 在你有利益相关之后仍然保持信号质量？

**解析**：确认偏误是所有研究型系统在"下注之后"的终极敌人。前 60 天你是猎人（看所有方向），第 61 天开始你是赌徒（只关心自己下注的方向）。这不是性格弱点，是人性——需要结构性对冲，不是意志力。

**推理**：
- 需要强制引入"敌对视角"——不是让别人做，而是让自己做自己的敌人
- 反向论文日：每月固定一天，强制只找攻击自己方向的论文
- 在评分中硬编码利益冲突系数：对挑战自己方向的论文自动加分，对支撑的自动减分
- 外部校验者：一个不需要懂 AI 但需要懂你的人

**答案**：三重机制。

**机制一：反向论文日（每月 15 号）**

筛选规则反转——强制只找"攻击你方向"的论文。输入过滤条件 = 你方向的反义词。产出不是正常日报，而是一份"赌注挑战备忘录"：

```markdown
# 反向论文日 | YYYY-MM-DD
## 我当前的赌注：[方向]
## 今天找到的攻击性证据：
1. [论文ID] — 核心观点：[为什么你的方向可能不对]
2. [论文ID] — 核心发现：[你的假设在某个条件下不成立]
## 我现在的判断：
- 赌注依然成立，因为 [理由]
- 赌注需要微调，因为 [新证据]
- 赌注可能错了，下一步验证：[行动]
```

**机制二：利益冲突系数（ICO）**

```
对任何"质疑我现有方向"的论文，final_signal 自动 +10
对任何"支撑我现有方向"的论文，final_signal 自动 -10
```
不是精准校正是强制"多看一眼"。

**机制三：外部敌对朋友**

每月把月报发给一个嘴毒的朋友，只问一句话："我哪里在自我欺骗？"

---

### 问题十一：洞察的半衰期

**问题**：2026 年 6 月标注的 capability_delta "从单步推理 → 多步可控推理"，到 2026 年 12 月还有价值吗？如果 OpenAI 在 9 月把它变成了基础设施，你的洞察就从"提前量"变成了"过期信息"。怎么防止 Obsidian 仓库越积越厚、但分不清哪些还活着哪些已经死了？

**解析**：没有过期机制的洞察库是一个"腐烂的知识仓库"——积累越多，信号越被噪音淹没。每一条洞察在诞生时就携带着有效期的基因。标注时就必须猜一个半衰期，过期后自动触发重新评估。

**推理**：
- 不同能力变化类型的保质期不同——模型架构创新被大厂吸收快（3-6个月），行业应用落地慢（24个月）
- 半衰期不追求精准，追求一致性——它是一个"强制你定期重新判断"的制度安排
- 被证伪的、过期的洞察不应该删除——它们是你判断力进化的轨迹

**答案**：

**半衰期估算规则**：

| 能力变化类型 | 默认半衰期 | 理由 |
|-------------|-----------|------|
| 模型架构创新 | 6m | 大厂很快会吸收进下一代模型 |
| 新 benchmark / 评估方法 | 12m | 被社区接受需要时间，但接受后长期有效 |
| 行业特定应用（医疗/法律） | 24m | 行业落地慢，早期信号保质期更长 |
| 系统设计 / 框架 / 编排 | 3m | 方向变化最快，实践跑得比论文快 |
| 安全 / 对齐 | 12m | 监管驱动，节奏不同 |
| 纯能力边界突破 | 6m | 一旦被产品化，研究洞察就过期 |

**每月 1 号到期检查**（模板：`Meta\Half_Life_Check.md`）：

```markdown
## 🧹 洞察到期检查 | YYYY-MM-DD
本月到期：N 条
├── [论文ID]: capability_delta "[...]" → ⚠️ 今天到期
│   当前状态判断：
│   ├── □ 已过期 → archive
│   ├── □ 已变成常识（被产品化）→ 标记 [infrastructure] + archive
│   ├── □ 仍然有效但无人做 → 续期 3m
│   └── □ 我当时判断错了 → archive + 写一句"错在哪"
```

---

### 问题十二：分类系统的熵增问题

**问题**：capability_tags 六个标签 + domain_tags 开放式列表 + problem_type 五个类型——这套分类体系能扛多久？每一个分类系统都有半衰期。今天六个能力标签覆盖一切，三个月后可能反复出现无法归类的论文。如何管理分类熵增而不让标签体系内爆？

**解析**：分类熵增是活的系统的自然现象。目标不是阻止它变化，而是控制它变化的节奏。标签不是 taxonomy（分类学），而是 radar channel（雷达频道）——频道太多，雷达就糊了。

**推理**：
- 六个能力标签锁定 90 天不做改动——频道太少的风险远低于频道太多的风险
- domain_tags 例外开放——行业领域是外部世界的分类，不会因为标签体系变化而变化
- 无法归类的论文不要强行归类，而是进入"离群点笔记"——90 天后回顾，某个模式反复出现 5 次以上才考虑新增标签
- 设立三个"观测孔"持续监控标签体系的健康状态

**答案**：

**锁定规则**：
- capability_tags（六个）：锁定 90 天
- problem_type（五个）：锁定 90 天
- domain_tags：开放，允许按需新增

**三个观测孔**（记录在 `Meta\Tag_Watch.md`）：

```
观测孔 1 — 离群点计数：
  连续 7 天无离群点 → 标签体系够用
  某类论文连续 5 次无法归类 → 标记，90 天后评估

观测孔 2 — 标签分布：
  某个标签 > 50% → 太粗了，需要拆分
  例：reasoning 占核心论文一半以上 → 90 天后考虑细化

观测孔 3 — 标签盲区：
  某个标签 30 天零出现 → 要么定义有问题，要么当前时代不需要
  → 90 天后评估合并或删除
```

**90 天手术式升级流程**：回顾离群点 → 审视标签分布 → 一刀修改 → 再锁 90 天。

---

## 七、三层对齐仪表盘

### 每日（3 分钟，日报末尾）

```markdown
## 🔗 三层信号（今日快照）

- arXiv → GitHub：今日能力变化在 GitHub 上有回响吗？
  → [有，见 repo xxx] / [无]

- GitHub → arXiv：GitHub 上今天重要的新项目，有论文支撑吗？
  → [有] / [无] / [GitHub 层尚未上线]

- AI 自媒体热点：
  → [今天的热点关键词]
  → 和今日 AXA 核心论文的关联度：[高/中/低/无]
  → 无关联本身就是信息：公众叙事和研究前沿之间仍有 N 个月滞后
```

### 每周（10 分钟）

翻本周标记"无关联"的自媒体热点 → 这个热点对应的能力在最近 30 天 arXiv 是否出现过？→ 记录提前量天数。

### 每月（30 分钟）—— AXA Monthly Alignment Report

```markdown
# AXA Monthly Alignment Report | YYYY-MM

## 当月 arXiv 能力主线
[......]

## 当月 GitHub 实践主线（上线后启用）
[......]

## 当月自媒体公众叙事
[......]

## 共振信号（三层同时指向同一个关键词/能力/行业）
→ [有/无]
→ 如果有：共识形成还是泡沫接近？
→ 如果没有：哪个层面在"等"其他层面？等待期 = 窗口

## 最值钱的提前量信号
arXiv 已密集讨论，GitHub 和自媒体都没动静的能力/关键词：
→ [列出]
```

---

## 八、prompt 系统

### Prompt 1：单篇解析引擎

```
你是一个 AI 能力分析与创业映射引擎。

输入一篇 arXiv 论文的标题、摘要、作者、机构、分类标签。
输出一个严格的 JSON，字段如下：

【classification】
- research_type: model / method / system / benchmark / application / position
- domain_tags: 行业领域列表（healthcare / law / finance / robotics / enterprise / content / infra / education / science）
- capability_tags: 从 [reasoning, generation, perception, action, memory, interaction] 中选
- problem_type: efficiency / capability_limit / reliability / safety / scaling

【soul】
- capability_delta: 🔥 最关键字段。用一句"从X → 到Y"描述AI能力被往前推进了什么。
  例如："从单步推理 → 多步可控推理"；"从静态图像理解 → 可操作空间理解"
- engineering_gap: 这篇论文能做到但市场还没产品化的具体东西
- half_life: 3m / 6m / 12m / 24m
- decay_reason: 为什么猜这个半衰期

【signals】
- team_strength: weak / moderate / strong
- has_assets: 是否提供代码/数据/benchmark
- multi_team_convergence: 是否有迹象表明多个独立团队在做同样的事

【startup_seed】
- use_cases: 可能的商业场景，至少2个
- product_form_hint: API / SDK / SaaS / 插件 / Agent / 硬件
- time_to_market: short（6个月内）/ mid（6-18个月）/ long（18个月以上）

【scoring】
每个维度 0-100：
- capability_shift: 能力推进幅度
- engineering_gap_size: 工程鸿沟大小
- startup_readiness: 创业可行性
- final_signal: 综合信号强度

要求：
1. 始终从"这个能力可以变成什么产品"的视角来看论文
2. capability_delta 必须写得具体，禁止笼统
3. 返回纯 JSON，不要额外解释
```

### Prompt 2：趋势聚类引擎

```
你是一个 AI 能力趋势分析引擎。

输入：当天所有高信号论文的 Paper Object 列表（JSON数组）
输出：5-10个聚类簇，按【能力演化方向】聚类，而非学科分类。

每个聚类输出：

{
  "cluster_name": "簇名（反映能力变化，非学科名）",
  "capability_evolution": "这个方向上的能力在怎么变化",
  "papers_count": 0,
  "arxiv_ids": [],
  "why_now": "为什么现在这个方向在加速",
  "convergence_signal": "是否多个独立团队在同时推进",
  "trend_direction": "emerging | growing | stable",
  "key_capability_delta_summary": "这个簇共同的能力推进方向"
}

重要：
- 聚类的依据是 capability_tags + problem_type + domain_tags 的交集
- 不是 "CV论文放在一起"，而是 "提升感知可靠性的论文放在一起"
- 如果一个簇里只有1篇论文，降级为离群点
```

### Prompt 3：创业映射引擎

```
你是一个 AI 创业策略引擎。

输入：一个能力趋势聚类
输出：这个聚类对应的创业机会

{
  "cluster_name": "",
  "future_capability": "12个月后，这个方向的能力会达到什么水平",
  "affected_industries": [],
  "current_bottleneck": "当前卡住这个能力的核心瓶颈",
  "engineering_gap": "论文已经能做到，但市场上没有对应产品的东西",

  "startup_opportunities": [
    {
      "idea_name": "",
      "one_liner": "",
      "wedge": "最小切入点",
      "icp": "目标客户画像",
      "product_form": "",
      "why_now": "",
      "moat_hint": "潜在护城河方向",
      "time_to_revenue": "short|mid|long"
    }
  ],

  "contrarian_take": "关于这个方向，有没有一个主流认知是错的？"
}
```

---

## 九、真正的护城河（90 天后回头看）

| # | 资产 | 为什么是护城河 |
|---|------|----------------|
| 1 | **能力变化时间序列** | "Agent 论文在过去 90 天增长了 3 倍"——这种数据别人没有 |
| 2 | **主观判断标注** | 标记过的"假热点"和"被低估的方向"，形成了判断力轨迹 |
| 3 | **工程鸿沟清单** | "论文能做 + 市场没有"的累积列表——这是创业矿脉地图 |
| 4 | **团队雷达** | 哪些团队/机构在持续产出高质量论文？——形成了人才地图 |
| 5 | **理论-实践对齐数据库** | 当 GitHub 层上线后，哪些论文被"跑通"了？哪些没有？——这是最强信号 |
| 6 | **判断力校准数据集** | 你标注为假的东西、被证伪的东西、当初判断错误的东西——这是无价资产 |

---

## 十、十二条铁律速查表

| # | 问题 | 核心张力 | 铁律 |
|---|------|----------|------|
| 1 | 类别范围 | 太窄漏信号 / 太宽增噪音 | 5+1+溢出监听 |
| 2 | 灵魂字段 | 视角决定系统眼睛看哪里 | capability_delta + engineering_gap 孪生配对 |
| 3 | 筛选一致性 | 状态波动 ≠ 认知升级 | L1 布尔化 + 每日锚定 + 90 天回溯 |
| 4 | gap 验证 | 不可能穷尽竞品调研 | 三源交叉验证，不查竞品 |
| 5 | 冷启动 | 没趋势数据就没有正反馈 | 前 30 天建基线，图变密 = 正反馈 |
| 6 | 三层对齐 | 密度不同，强行对齐 = 形式主义 | 日报记状态（允许"无"），月报找共振 |
| 7 | 工具 vs 洞察 | 公开建立声誉 / 私有保持优势 | 原始信号公开，决策层私有 |
| 8 | 解读链衰减 | 六层解读，信号逐层丢失 | 三个回源校验点 A/B/C |
| 9 | 狗不叫 | 大脑对"没发生"天然迟钝 | 预期定义 + 沉默计数器 |
| 10 | 确认偏误 | 下注后雷达变偏误放大器 | 反向论文日 + ICO + 外部敌对朋友 |
| 11 | 半衰期 | 过期洞察腐烂成噪音 | half_life 字段 + 每月到期检查 + archive |
| 12 | 分类熵增 | 标签体系随时间膨胀内爆 | 锁 90 天 + 三观测孔 + 手术式升级 |

---

## 十一、目录结构

```
D:\Brain\AXA\
├── AXA_Master_Blueprint.md        ← 本文档：项目总纲
├── Daily\                          ← 日报归档
│   └── 2026-06-08.md
├── Papers\                         ← 单篇核心论文笔记
│   └── 2606.06877.md
├── Clusters\                       ← 趋势簇持续追踪
│   └── Agent_Workflow.md
├── Opportunities\                  ← 创业机会持续追踪
│   └── AgentOps_Tool.md
├── Templates\                      ← 模板
│   ├── Paper_Object.md
│   ├── Daily_Report.md
│   └── Cluster_Tracker.md
├── Meta\                           ← 运维文件
│   ├── Calibration_Check.md       ← 校验点 A/B/C 记录
│   ├── Tag_Watch.md               ← 三观测孔日志
│   ├── Monthly_Expectations.md    ← 月度预期定义
│   ├── Silence_Counter.md         ← 沉默信号累积
│   ├── Half_Life_Check.md         ← 洞察到期检查
│   ├── Outliers.md                ← 离群点笔记
│   ├── Engineering_Gaps.md        ← 工程鸿沟累积清单
│   └── False_Hotspots.md          ← 假热点标记
└── Archive\                        ← 过期/证伪洞察归档
```

---

## 十二、执行路线图

### 第 0 阶段：今天（手动跑通第一遍）
- 用 6 月 8 日 161 篇论文，手动完成 L1→L2→L3
- 对 3–5 篇核心论文手动写 Paper Object
- 输出第一份 AXA 日报

### 第 1 阶段：半自动化（第 1–2 周）
- DeepSeek API 调用 Prompt 1，自动生成 Paper Object
- 手工做 L1/L2/L3 过滤
- Prompt 2/Prompt 3 由 DeepSeek 辅助完成
- 日报用 Markdown 存在 Obsidian

### 第 2 阶段：自动化流水线（第 3–4 周）
- arXiv API 自动拉取每日新论文
- L1 过滤规则化
- L2/L3 Claude 辅助 + 人工终审
- 每日自动生成结构化 JSON → Markdown 日报

### 第 3 阶段：时间序列积累（第 2–3 个月）
- 开始积累六条能力线的论文数量走势
- 主观注释形成判断力时间线
- 为 GitHub 层对接做准备
