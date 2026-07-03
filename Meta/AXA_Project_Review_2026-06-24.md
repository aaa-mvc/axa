# AXA 项目全景回顾

> 整理时间：2026-06-24 ｜ 引擎版本：v3.0 Asset-first

---

## 一、立项原点

### 核心信念

> "arXiv 是人类公开记录『什么问题正在被定义、用什么方法去证明』的地方。GitHub 是人类公开记录『人们如何解决问题』的地方。在同一个关键词/产业/能力线上叠加两个 radar，你就能比大多数人提前 6 个月看到未来。"

### 定位

**信息差生意。** 用 AI pipeline 每日扫描 arXiv 论文，识别 AI 能力变化信号，翻译成可操作的资产判断和创业机会。产出形式为订阅级付费日报。

### 为什么是现在

- arXiv 每天发布 200-300 篇 AI 相关论文，人类不可能逐篇阅读
- LLM（DeepSeek）使批量语义分析成本降至可忽略（日均 ¥0.1）
- 市场缺乏"从论文到资产到机会"的翻译层——多数人停在"这篇论文好厉害"，少数人能说"这里有什么能用的"

---

## 二、架构共识（已确定）

### 三层递进

| 层级 | 名称 | 当前状态 |
|------|------|---------|
| Layer 1 | 自媒体层 | ✅ 完成 — 基于日报内容输出公开文章 |
| Layer 2 | 理论层（当前重心） | ⚙️ 运转中 — Paper Objects + Clusters + Startup Maps |
| Layer 3 | 实践层（GitHub Radar） | 📋 待启动 |

### 五级处理流水线

```
L1 Hard Filter（布尔规则，≥3 分通过）→ 砍掉约 65%
L2 Signal Filter（LLM：能力变化？多团队收敛？现实相关性？）
L3 Startup Filter（LLM：能否产品化？工程缺口？支付方？）
L4 Capability Clustering（按资产类型+能力标签+问题类型聚类）
L5 Startup Mapping（集群→缺失资产→具体产品idea）
```

### 资产分类法 A1-A6（v3 核心创新）

| 类型 | 名称 | 含义 |
|------|------|------|
| A1 | Dataset | 新数据集、语料库、标注数据 |
| A2 | Benchmark | 标准化评估协议、排行榜 |
| A3 | Environment | 模拟器、沙盒、训练平台 |
| A4 | Taxonomy | 概念框架、分类体系 |
| A5 | Protocol | 标准化工作流、API 约定 |
| A6 | Codebase | 开源库、工具、框架 |

### 产品形态共识

- **不开源** — 核心 pipeline 和 prompt 均为闭源 IP
- **订阅制** — 低价订阅（建议 ¥9.9-29.9/月），信息时差分层
- **公开橱窗层**：RedAct Skills + 方法论框架 + 延迟两周的精选信号
- **付费层**：每日实时报告 + 聚类 + 创业机会 + 历史查询
- **Footer 规范**：不暴露成本、不暴露模型供应商、引擎版本极简、ArXiv 大写

---

## 三、当前进展

### 引擎

- **axa.js**（v3.0）：1329 行，零 npm 依赖，DeepSeek API 驱动
- **axa-classic.js**（v0.1）：保留作参考，Capability-delta 范式
- **4 个核心 prompt**：`asset-scorer.md`、`trend-cluster.md`、`startup-mapper.md`、`paper-scorer.md`

### 数据积累

- **14 天连续日报**（2026-06-08 → 2026-06-23，缺 06-16/06-19/06-22 三天）
- **258 篇 paper 文件**（RESCAN 全量回扫产出）
- **每日平均产出**：236 篇论文 → 105 篇 L1 → 77 篇 Asset Discovery → 25 篇核心资产 → 5-7 个趋势簇 → 每个簇 2-3 个创业 idea

### 产出清理状态

- ✅ 所有日报已删除成本/DeepSeek 信息
- ✅ 所有日报已更新数据来源声明
- ✅ 引擎行极简化
- ✅ arXiv → ArXiv 全局统一
- ✅ `config.json` 和 `debug/` 已在 `.gitignore` 中隐蔽

---

## 四、已知缺口

### 结构性

1. **Clusters/ Opportunities/ Meta/ Archive/ 四个目录为空** — 聚类和机会产出仍嵌在日报里，未拆分为独立可链接笔记
2. **时间序列查询能力缺失** — 无法回答"过去 30 天 A6 占比变化"这类跨天问题
3. **Paper 文件命名未严格执行** — 部分文件命名与规范不一致

### 流程性

4. **日报覆盖有断档**（06-16、06-19、06-22）— 需补回或确认 pipeline 稳定性
5. **人工判断层空白** — 每篇日报底部的"人类判断"section 从未填写
6. **Layer 3 GitHub Radar 完全未启动**

### 产品化

7. **尚无付费墙/分发机制** — pipeline 在跑，但无订阅产品形态
8. **公开橱窗未建立** — RedAct Skills 和框架文档在本地，未发布

---

## 五、最终目标（What Good Looks Like）

### Phase 1：半自动化（当前 → 1 个月）

- [x] L1 硬过滤全自动
- [x] L2/L3 LLM 筛选 + 人类复核
- [ ] 每日日报稳定产出（无断档）
- [ ] 人类判断 section 每日填写

### Phase 2：产品化（1 → 3 个月）

- [ ] 订阅产品上线（日报邮件 / Web 查看）
- [ ] 公开橱窗建立（GitHub Repo：RedAct Skills + 框架文档）
- [ ] 付费墙：实时日报 + 历史查询 + 聚类深度报告
- [ ] 信息时差：免费版延迟两周

### Phase 3：时间序列 + GitHub Radar（3 → 6 个月）

- [ ] 跨天时间序列查询引擎（`axa-query`）
- [ ] Layer 3 GitHub Radar 启动 — 追踪 A6 资产的 star/fork/commit 信号
- [ ] Clusters 和 Opportunities 独立笔记化 + Dataview 聚合
- [ ] 累积 3-6 个月数据后，产出第一篇"AI 能力变化趋势"深度报告

---

## 六、下一步行动（优先级排序）

### 🔴 立即

1. **修复日报断档** — 确认 06-16/06-19/06-22 能否回填，或改为"周一至周五"节奏
2. **稳定每日产出** — 确保 axa.js 每日自动运行，cache 机制正常

### 🟡 本周

3. **设计订阅产品 MVP** — 日报邮件 vs Web 页面？定价？最小交付物？
4. **建立公开橱窗** — 将 RedAct Skills + `docs/skill-to-business-framework.md` 发布到独立 GitHub Repo
5. **开始填写每日人类判断** — 哪怕是 2 句话，积累 taste 数据

### 🟢 本月

6. **实现基本的跨天查询** — 从 cache JSON 做聚合统计
7. **Clusters 独立笔记化** — 每个趋势簇一个 note 文件，带 Dataview frontmatter
8. **商业模型验证** — 发 4 篇公开"本周 AI 信号"，测试获客效果

---

## 七、记忆文件索引

- `AXA_Master_Blueprint.md` — 项目宪章（架构、哲学、L1-L5 详细说明）
- `prompts/asset-scorer.md` — v3 Asset Discovery 核心 prompt（闭源 IP）
- `prompts/startup-mapper.md` — 创业机会映射 prompt（闭源 IP）
- `axa.js` — v3 主引擎
- `.gitignore` — 排除 config/debug/cache/Daily/Papers

---

*本文档保持更新。下次回顾：当日报累积到 30 天时。*
