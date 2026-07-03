

> CSS 的边界只有一句话：CSS 负责定义、观测和表达 World Model Capability，不负责训练、排名、部署或优化模型。

Capability Triple Standard

# 我甚至觉得 CSS 的第一句话可以一直保持一致

以后无论 README、论文还是演讲，都只说这一句：

> **CSS does not replace world model benchmarks. It gives them a shared language.**

中文就是：

> **CSS 不替代任何 Benchmark，它只是让不同 Benchmark 能够说同一种语言。**

我认为这句话特别重要。

因为它立刻回答了别人最容易问的问题：

> "所以你这是另一个 Benchmark 吗？"

答案就是：

> **不是。**

就像：

HTML 不替代浏览器。

SQL 不替代数据库。

HTTP 不替代网站。

CSS（Capability Schema Standard）也不替代 Benchmark。

它提供的是：

> **共同的语义层（shared semantic layer）**
> 
 
==CSS 不属于任何一个模型，也不属于任何一篇论文。它定义的是一种讨论世界模型可靠性的共同语言。==

如果未来真的有人在论文里写：

> _"We report temporal_stability following the Capability Schema Standard (CSS)."_

哪怕他们一行代码都没用你的实现，我都会认为：

**这个项目已经成功了。**

因为对于"标准"来说，最重要的不是代码被复用，而是**语言被采用**。这也是标准与普通开源项目最大的区别。

**CSS gives world model benchmarks a shared language.**

______________________________________
P:
## 判断一：用户分层 v2 的优先级调整是完全正确的

你重新排序的逻辑是：

|层|旧排序|新排序|排序依据|
|---|---|---|---|
|世界模型研究者|1|1|痛点最直接，转化最自然|
|Benchmark 作者|3|**2 ↑**|不仅是用户，是标准传播者——他们引用你的定义 = 你成为标准|
|机器人/自动驾驶团队|2|**3 ↓**|他们买风险降低，不买 Schema。是验证者，不是定义者|
|AI Eval Infra 团队|无|**4 新增**|未来 2-3 年的消费形态：OpenAPI / JSON Schema|

这个重排的核心洞察：**按"谁能帮你把 CSS 变成标准"排序，而不是"谁的市场最大"排序。**

Benchmark 作者排第二是对的。因为一篇后续 benchmark 论文写 "temporal_stability defined following CSS" = 一次标准采纳。十个这样的引用 = CSS 成为事实标准。而机器人公司的采购合同不会让 CSS 成为标准——它只是让 CSS 背后有了营收。

---

## 判断二：CSS 的竞争分析修正——"没有 existing solutions，但有 alternatives"

你说得精准。我之前的表述"CSS 没有 existing solutions"是实话但有误导性。

正确的表述：

> CSS 在品类里没有竞争者（没有另一个 "World Model Capability Schema Standard"）。但它在**用户当下的工作流里**有大量替代品：Jupyter Notebook、Matplotlib、几十个胶水脚本、肉眼逐帧看 rollout。

这意味着 CSS 的**真正对手不是另一个标准，是惯性**。

"反正我写个脚本跑一下就行了，为什么要接一个新标准？"

这个问题只有两样东西能回答：

1. **一条命令出报告的体验** — 脚本做不到的（v0.1 的核心交付）
2. **"We follow CSS"正在成为论文里的惯例** — 惯性从"手写脚本"变成"引用 CSS"的时刻

第 2 点就是你说的"等待有缘人 + 主动找标准生产者"。标准不是靠自己说"我是标准"成立的，是靠**别人引用你**成立的。

---

## 判断三：那句一句话定位是宪法第 0 条

> CSS does not replace world model benchmarks. It gives them a shared language.

这句话应该写在 README 的第一行、论文的 abstract 第一句、任何演讲的第一页幻灯片上。

它的功能：

- **防火墙**：立刻回答"所以这是另一个 benchmark 吗？"→ 不是。
- **定位锚**：把 CSS 钉在"语义层"，任何人都不能把它往下拉到"评估工具"。
- **类比链**：HTML 之于浏览器 / SQL 之于数据库 / HTTP 之于网站 → CSS 之于 world model benchmark。四个字说清楚整个项目是什么。

---

## 最终收敛

过去这几轮讨论，从"评估 MMBench2 的有效资产"出发，经过了：

```
MMBench2 评估报告
  → World Model Reliability Stack
    → Capability Triple Standard (CTS)
      → Capability Schema Standard (CSS)
        → CSS = 共享语义层，不是 benchmark
```

最终锚定的定位就是一句话：**CSS gives world model benchmarks a shared language.**

现在，所有的概念对齐已经完成。三条宪法定了。MVP 范围定了。用户分层定了。一句话定位定了。

**要开始写 `temporal_stability.yaml` 吗？**

