# AXA Daily Engine · 改动日志

## 2026-06-25

**上下文**：DocTrace 论文（arXiv:2606.10921）的六层评估暴露了 AXA v3 的一个假阳性匹配——论文标题含 "Trace" 被错误关联到无关的可观测性平台 `tracewayapp/traceway`。根因是 GitHub 搜索匹配仅依赖 arXiv ID 和标题关键词的字符串匹配，无语义验证环节。

### 技术改动

| # | 改动 | 改前 | 改后 |
|---|------|------|------|
| 22 | 新增 L1.5 语义验证层 | GitHub 搜索仅凭 arXiv ID + 标题关键词匹配仓库，无内容验证 | 匹配后拉取 README，通过 LLM 计算论文摘要与仓库 README 的语义相似度（0-1），低于阈值 0.3 的匹配标记为未验证 |
| 23 | 新增 `githubMinSemanticSimilarity` 配置 | CONFIG 无此字段 | 默认值 0.3，可在 CONFIG 中调整 |
| 24 | 新增 `fetchRepoReadme()` 函数 | 无 | 从 GitHub API 拉取仓库 README（前 4000 字符），失败时回退到信任匹配 |
| 25 | 新增 `validateRepoMatch()` 函数 | 无 | 调用 DeepSeek LLM 对比论文摘要与 README，返回 0-1 相似度 + 中文理由 |
| 26 | GitHub 匹配循环增加验证步骤 | `searchGitHub()` 返回即接受 | 构建 `paperAbstractMap` 从 `kept` 数组查找摘要 → 调用 `validateRepoMatch()` → 写入 `github.validated/similarity/similarity_method` 字段 |
| 27 | 日志输出增加验证统计 | `GitHub: 10/15 matched (3 new)` | `GitHub: 10/15 matched (3 new), 8 validated, 2 rejected (sim < 0.3)` |
| 28 | `generatePaperMD()` 增加验证警告 | GitHub 区块无验证信息 | frontmatter 新增 `github_validated` 和 `github_similarity` 字段；未通过验证的仓库显示 ⚠️ 警告及相似度数值 |

### 涉及文件

| 文件 | 改动 |
|------|------|
| `axa.js` | CONFIG +65行（2个新函数 + 验证逻辑 + generatePaperMD 更新） |
| `CHANGELOG.md` | 本条目 |

### 设计决策

- **LLM 优先，静默回退**：默认使用 DeepSeek 做语义判断（最准确）；README 不可获取或 LLM 调用失败时回退到信任匹配（`similarity: 1.0, method: 'fallback'`），不阻塞管线
- **标记而非删除**：未通过验证的匹配保留数据但标记 `validated: false`，由人工复审决定，避免自动删除正确但措辞特殊的真匹配
- **成本极低**：每次验证约 1400 input + 50 output tokens ≈ ¥0.0015，按每日 15 个候选计算约 ¥0.02/天

---

## 2026-06-24

**上下文**：为微信公众号发布优化 AXA 日报的读者体验。目标读者是国内 AI 从业者，英文内容阅读门槛高，需要全面中文化。同时发现多个生成逻辑缺陷需要修正。

### 日报内容

| # | 改动 | 改前 | 改后 |
|---|------|------|------|
| 1 | 删除成本显示 | 概览区 `总成本：¥0.097`，页脚 `🤖 LLM：DeepSeek API · 成本：¥0.097` | 全部移除 |
| 2 | 修正页脚格式 | `数据来源：arXiv.org (cs.AI/cs.LG/...)` + 附带资产类型说明 | `数据来源：ArXiv.org 公开预印本（cs.AI / cs.LG / cs.CV / cs.CL / cs.RO / cs.SE），本文资产评分与创业分析为 AXA 引擎的独立解读，不代表原作者或 ArXiv 立场。` + `引擎：AXA Daily Engine v3.0` |
| 3 | 删除人类判断模块 | 日报末尾有空白的「人类判断」和「沉默信号」占位符 | 全部移除，不再生成 |
| 4 | 资产类型 A1-A6 中文化 | `A1: 15 █████` | `数据集 (A1): 15 █████` 等 |
| 5 | 分布标签中文化 | 置信度: high/medium/low；能力: reasoning/generation...；问题: efficiency/capability_limit... | 高/中/低；推理/生成/感知/行动/记忆/交互；效率/能力上限/可靠性/安全/规模化 |
| 6 | 评分维度中文化 | `Asset Score: 78/100 · confidence: high` + `N:80 \| R:75 \| T:85 \| B:72` | `资产评分: 78/100 · 置信度: high` + `新颖度:80 \| 可复用性:75 \| 时效性:85 \| 类型加分:72` |
| 7 | 核心论文中文化 | 标题和资产概要保留英文原文 | 标题翻译为中文，括号内保留英文原名；资产概要全中文撰写 |
| 8 | 创业机会品牌名中文化 | 🚀 SentinelHub / AuditFlow / ProtocolBridge | 🚀 安全哨兵 / 模型体检中心 / 技能互操作协议 等中文名 |
| 9 | 创业机会加免责标注 | 无标注 | 每个集群末尾加 `> 💡 以上创业机会均为 AXA 引擎基于论文资产的创意推演，仅供启发思路，不代表成熟产品或投资建议。` |
| 10 | 表格表头中文化 | `# \| Score \| Types \| ID \| Title` | `序号 \| 评分 \| 资产类型 \| 论文ID \| 标题` |
| 11 | 高信号论文列表挪至末尾 | 夹在核心论文和趋势簇之间 | 移至创业机会之后、页脚之前 |
| 12 | 删除零资产论文模块 | 列表型展示 70+ 篇零资产论文 | 全部移除 |
| 13 | 统一 ArXiv 大小写 | 页脚一处写了 `arXiv`（小写a） | 全部统一为 `ArXiv` |

### 技术改动

| # | 改动 | 涉及文件 |
|---|------|----------|
| A | 在 `asset-scorer.md` 增加「语言要求」段落，要求 title/asset_summary/github.description 输出中文 | `prompts/asset-scorer.md` |
| B | 在 `startup-mapper.md` 增加「命名要求」段落，要求 idea_name 使用中文命名 | `prompts/startup-mapper.md` |
| C | `axa.js` 中 `generateReport()` 函数重构：新增中文标签映射表、删除冗余模块、调整模块顺序 | `axa.js` |
| D | `generatePaperMD()` 中评分标签同步中文化 | `axa.js` |

---

## 2026-06-24（补充）

**上下文**：ABA（AI Builder OS）抓取失败 + Notes 命名不合理 + Index 无存档。WeChat Publisher 超链接丢失。

### AI Builder OS

| # | 改动 | 说明 |
|---|------|------|
| 14 | Feed 抓取加镜像回退 | `raw.githubusercontent.com` 国内不通，增加 `ghproxy.net` 和 `mirror.ghproxy.com` 两层镜像，失败后回退到本地缓存 |
| 15 | Notes 批量改名 | 43 个原子笔记从纯英文标题改为 `YYYY-MM-DD 标题.md` 格式，按日期排序 |
| 16 | Index 每日存档 | 不再覆盖 `Index/README.md`；每天生成 `Index/YYYY-MM-DD.md` 永久索引，README 自动累积每日链接 |
| 17 | Windows 定时任务 | `AXA-ABA-DailyScrape`，每天早上 8:30 自动执行 ABA + AXA |

### WeChat Publisher

| # | 改动 | 说明 |
|---|------|------|
| 18 | 修复剪贴板超链接丢失 | `copyActiveNoteHtml` 中 `text/plain` blob 错传 HTML 内容；`ClipboardItem` 不可用时回退到 `writeText` 写入 HTML 源码。修复：text/plain 先剥 HTML 标签；回退改用 `copy` 事件拦截 + `clipboardData.setData` 直接写入 |
| 19 | 建立 CHANGELOG 规范 | 创建 `CHANGELOG.md`，写入 SOP `APPENDIX-I-changelog.md`。所有 Obsidian 项目（AAA-ATA）均已建立 CHANGELOG |
| 20 | 日报移除单日分布 | 置信度/能力/问题类型分布无时间序列对比，单看无意义 | 移除日报中的三个分布区，改为写入 `distribution-trend.csv`，每日追加一行，攒够 30 天可画趋势图 |
| 21 | 创建 GitHub 开源项目页 | 带 GitHub 的论文散落在 Papers 文件夹里 | 新建 `GitHub 开源项目.md`，Dataview 自动按 Stars 降序列出全部已开源论文 |
