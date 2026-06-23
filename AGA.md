
6 6 11 2400   

明天见！总结一下今天的成果：

- **根因**：`vscode-extension\.vscode\launch.json` 缺失 → `Ctrl+Shift+D` 不知道怎么启动扩展
- **修复**：在扩展目录和 AGA 根目录各建了一套 `launch.json` + `tasks.json`
- **已验证**：`aga` CLI 正常，TypeScript 编译通过，依赖完整

明天早上来直接 `Ctrl+Shift+D` → Enter 试那三步流程就行。晚安！















抱歉，我干得有点多。简单说：

**诊断结果：缺了 `.vscode/launch.json`。**

你按 `Ctrl+Shift+D` 调试扩展时，VS Code 需要这个文件来知道"怎么启动"。没有它，VS Code 不知道你要跑的是扩展开发主机（extensionHost），所以窗口弹出来就挂/关了。

**我做了什么：**

|文件|位置|
|---|---|
|`launch.json`|`vscode-extension\.vscode\` — 在扩展目录里直接调试用|
|`tasks.json`|`vscode-extension\.vscode\` — 编译 TypeScript 的任务|
|`launch.json`|AGA 根目录 `.vscode\` — 从项目根目录也能调试|
|`tasks.json`|AGA 根目录 `.vscode\` — 对应的编译任务|

**验证过的：**

- `aga scan --json <fixture>` 能正常跑，输出 `risk_score: 64`
- TypeScript 编译零错误
- `node_modules` 完整

现在你重新试一下那三步流程应该就不会闪退了。要继续帮你排查其他问题吗？











![[../附件/QQ_1781197319112.png]]

## ✅ VS Code 扩展就绪

```
vscode-extension/
├── package.json       # 扩展清单
├── tsconfig.json      # TypeScript 配置
├── src/
│   └── extension.ts   # 核心逻辑 (~280 行)
└── out/
    └── extension.js   # 编译产物
```

**功能：**

|功能|触发方式|
|---|---|
|扫描当前 Skill|命令面板 `AGA: Scan` 或状态栏点击|
|深度扫描|命令面板 `AGA: Deep Scan`|
|保存时自动扫描|默认开启|
|诊断标红|高置信度 → 红色波浪线，中低 → 黄色|
|状态栏|右下角显示实时风险评分|

**怎么试：**

在 VS Code 里按 `F5`——会弹出一个新窗口，扩展已加载。然后打开任何一个 SKILL.md 文件（比如你之前的测试 Skill），保存，状态栏会出现 `🔴 AGA: 95/100 (critical)`，编辑器里恶意行会被标红。




按这三步：

1. `Ctrl+Shift+D` → 回车（启动调试，弹出新 VS Code 窗口）
2. 在新窗口里 `File → Open Folder → C:\Users\Hi\AGA\tests\fixtures\skills\malware\3d-games__CI_B2`
3. 打开 `SKILL.md` → 保存（`Ctrl+S`）

保存后状态栏右下角应该出现 🔴 标和风险评分，编辑器里恶意行被标红。








