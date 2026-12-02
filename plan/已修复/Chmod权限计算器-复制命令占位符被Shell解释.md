# Chmod 权限计算器：复制命令占位符被 Shell 解释

## 问题描述
页面示例显示 `chmod 755 file`，但复制按钮输出 `chmod 755 <file>`。尖括号在常见 Shell 中表示输入重定向，粘贴执行时不会被当作文件名占位符，导致命令与用户预期不符。

## 解决方案
复制与页面一致、明确需替换的安全示例，或提供文件路径输入并正确处理 Shell 引号；说明复制内容的使用方式，验证特殊权限位及带空格的路径。

## 受影响工具路径
- `tools/it/chmod-calculator.html`
## 修复记录（2026-12-02）

### 原问题
- 复制按钮输出 `chmod 755 <file>`，尖括号在常见 Shell 中被当作输入重定向，粘贴执行与预期不符。

### 修复位点
- `tools/it/chmod-calculator.html` `copyPerm()`：复制文本改为 `chmod <模式> file`（无尖括号），toast 提示把 `file` 替换为实际路径；与结果框展示的 `chmod … file` 一致。

### 验证证据
- `verify_it_calc.js` 新增 `CHMCOPY` 用例：桩接 `ToolBox.copyText` 采集到 `chmod 644 file`，且不含 `<`/`>`；通过。

### 剩余限制
- 未提供文件路径输入与 Shell 引号转义（含空格路径需用户自行加引号）。
