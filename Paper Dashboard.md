# 📊 Paper Dashboard

## 🐙 双源验证（论文 + GitHub 仓库）

```dataview
TABLE 创业可行性, 综合信号, github, github_stars, 日期
FROM "AXA-ArXiv/Papers"
WHERE github != null
SORT 创业可行性 DESC
```

## 🔥 高分论文（创业可行性 ≥ 70）

```dataview
TABLE 创业可行性, 能力变化, 综合信号, 分类, 日期
FROM "AXA-ArXiv/Papers"
WHERE 创业可行性 >= 70
SORT 创业可行性 DESC
```

## 📚 全部论文

```dataview
TABLE 创业可行性, 能力变化, 工程鸿沟, 综合信号, 分类, 日期
FROM "AXA-ArXiv/Papers"
SORT 创业可行性 DESC
```

