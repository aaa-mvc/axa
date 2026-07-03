

立项报告已写入 [css-project-proposal.md](vscode-webview://1bo7lp84gbqf0g5ns4pod3rapnmd7e2mjttkkvt7j7it2eleumvm/index.html?id=d4a4711e-82f1-4a74-9956-be601a09d710&parentId=1&origin=93412124-6afc-4269-8e2f-5c6382e0f7e5&swVersion=5&extensionId=Anthropic.claude-code&platform=electron&vscode-resource-base-authority=vscode-resource.vscode-cdn.net&parentOrigin=vscode-file%3A%2F%2Fvscode-app&session=3342998a-71db-43c5-a390-48cbffc06681)。

---

## 报告结构概览

|章节|核心内容|
|---|---|
|**一、起源与原始资产**|MMBench2 七层评估 (77/100) → 五大可提取资产，最关键的是 `uncertainty.py` 的幻觉预测三信号|
|**二、过程关键升级节点**|8 个阶段的思维跃迁：论文复现 → 资产提取 → 抽象层优先 → 协议定义 → CTS 诞生 → CSS 定名 → 宪法确立 → 用户分层 → Scope 防御线|
|**三、项目定义**|三实体边界 (Spec / 参考实现 / 消费者) + MVP 范围 (1 Capability, 1 Adapter, 2 Observer 路径, 1 Report)|
|**四、完成步骤**|Phase 0 (已完成) → Phase 1-6 (Spec → 参考实现 → Conformance → 第二 Adapter → 外部采用 → v1.0)|
|**五、最终检验标准**|宪法检验 (L1-α/β) > 功能检验 (E2E + 数值一致性) > 社区检验 (Adapter≥2 + 引用≥1)|
|**六、GitHub 最终形态**|两个独立 repo (`css-spec` CC BY 4.0 + `wm_reliability` MIT)，完整目录结构 + README + 发布策略|

---

## 一句话总结整个过程

从 **"评估一篇论文的 GitHub 仓库"** 出发，经过四个小时的讨论，收敛为 **"定义一个世界模型社区的共同语义标准"**——整个过程不是在做加法和细化，而是在做**减法与升维**：从代码升到抽象，从抽象升到协议，从协议升到标准。

验证完毕。目录结构如下：

```
G:\github\MMBench2\capability-schema-spec/
├── README.md                          (92 行) — 项目入口，一句话定位
├── CHARTER.md                         (186 行) — 治理章程 + 三条宪法 + 十问裁决
├── GOVERNANCE.md                      (90 行) — 治理规则 + 提案流程 + 继承计划
├── PROPOSAL.md                        (508 行) — 完整立项报告
├── capabilities/
│   └── temporal_stability.yaml        ← 待创建（Phase 1）
├── conformance/
│   └── test_temporal_stability.py     ← 待创建（Phase 3）
└── rfcs/
    ├── MMBench2-evaluation.md         — 原始资产评估（77/100）
    └── rfc-0006-world-model-reliability.md — 历史 RFC（第一版架构草案）
```

所有文件已从 `G:\github\traceos` 迁移到 `G:\github\MMBench2\capability-schema-spec`。命名体系全部更新为 Capability Schema。旧 TraceOS 路径下的原始文件保持不变（作为历史记录）。

---

回答你关于中划线 vs 下划线的问题：

|用途|用|原因|
|---|---|---|
|GitHub repo 名|`capability-schema-spec`|中划线。URL 中可读、搜索引擎分词友好|
|Python 包名|`capability_schema`|下划线。`import capability_schema` 是合法 Python，中划线不是|
|文件/目录名|`temporal_stability.yaml`|下划线。Unix/Windows/Mac 通用，shell 不需要转义|
|Markdown 文件名|`CHARTER.md`|无分隔符。全大写表示核心文档，区别于普通 `.md`|

`capability-schema-reference` 是 GitHub repo 名，但其内部的 Python 包叫 `capability_schema`。两者各司其职，不冲突。


——————————————————
**==请提炼、总结、复盘本次项目创建过程。==

==项目结束，进化 SOP**==
## Capability Schema 项目复盘 — 完成

### 项目全貌

|||
|---|---|
|起点|MMBench2 论文仓库七层评估 (77/100)|
|终点|两个 GitHub repo，23 tests passing，Dreamer4 × walker-stand Score 0.492|
|周期|6月29日 → 7月2日，4天|
|演化|6 轮概念升维：论文复现 → 资产提取 → 抽象层 → 协议定义 → 标准定型 → 宪法确立|

### 两个 repo

||Spec|Reference|
|---|---|---|
|定位|标准定义|标准实现|
|链接|`aaa-mvc/capability-schema-spec`|`aaa-mvc/capability-schema-reference`|
|许可证|CC BY 4.0|MIT|
|关键文件|`temporal_stability.yaml`|`dreamer4.py`, `cosmos.py`|

### 三个宪法公理

```
1. Capability is the only stable abstraction
2. Metrics do not define Capability. They only witness it.
3. Models are replaceable. Capability is not.
```

### SOP 进化

发现了 SOP-001 v1.0 的核心假设漏洞——"项目是工具/SDK 型"。标准提案型项目需要：双 repo、宪法验证、命名竞争分析、实证先于发布。建议升级到 v2.0。

复盘完整内容：[capability-schema-retrospective.md](vscode-webview://1bo7lp84gbqf0g5ns4pod3rapnmd7e2mjttkkvt7j7it2eleumvm/index.html?id=d4a4711e-82f1-4a74-9956-be601a09d710&parentId=1&origin=93412124-6afc-4269-8e2f-5c6382e0f7e5&swVersion=5&extensionId=Anthropic.claude-code&platform=electron&vscode-resource-base-authority=vscode-resource.vscode-cdn.net&parentOrigin=vscode-file%3A%2F%2Fvscode-app&session=3342998a-71db-43c5-a390-48cbffc06681)

### 一句话

> 从"评估一篇论文的 GitHub 仓库"出发，经过 4 天，收敛为"定义一个世界模型社区的共同语义标准"——整个过程不是做加法和细化，而是在做减法与升维：从代码升到抽象，从抽象升到协议，从协议升到标准。