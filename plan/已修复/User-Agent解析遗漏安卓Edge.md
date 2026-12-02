# User-Agent 解析遗漏安卓 Edge

## 问题

浏览器识别包含桌面 `Edg/` 和 iOS `EdgiOS/`，缺少 Android Edge 的 `EdgA/`。其 UA 通常同时包含 `Chrome/`，因此会被识别成 Chrome。

## 解决方案

在 Chrome 判断前识别 `EdgA/` 并提取版本；使用 Android、iOS、桌面 Edge 和普通 Chrome 样本验证浏览器名称与版本。

## 受影响工具路径

- `tools/it/user-agent-parser.html`
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- parseBrowser 在 Chrome 之前新增 EdgA/（Android Edge）识别并取版本，与桌面 Edg/、iOS EdgiOS/ 并列。verify 补 EdgA 定向用例通过。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）
