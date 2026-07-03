---
created: 2026-06-25
type: index
---

# 🐙 GitHub 开源项目

> 收录 AXA 资产发现引擎识别到的所有附带 GitHub 仓库的论文。按 Stars 降序排列。

## 🔥 高星项目（Stars ≥ 100）

```dataview
TABLE github_stars AS "⭐ Stars", github_active AS "活跃", date AS "日期", asset_score AS "评分"
FROM "AXA-ArXiv/Papers"
WHERE github AND github_stars >= 100
SORT github_stars DESC
```

## 📦 全部已开源论文

```dataview
TABLE github_stars AS "⭐ Stars", github_active AS "活跃", asset_types AS "资产类型", asset_score AS "评分", date AS "日期"
FROM "AXA-ArXiv/Papers"
WHERE github
SORT github_stars DESC
```
