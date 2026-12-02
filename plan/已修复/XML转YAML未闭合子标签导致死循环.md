# XML 转 YAML 未闭合子标签导致死循环

**受影响工具路径：** `tools/it/xml-to-yaml.html`

**问题：** 输入 `<a><b` 时，子元素找不到结束的 `>` 返回空值却不推进位置；父元素循环继续处理同一位置，可能使浏览器主线程持续占用、页面无响应。

**解决方案：** 解析失败时立即终止并显示错误，保证每次循环推进或退出；覆盖未闭合起始和结束标签等异常输入。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- xmlWellFormed 的 tagEnd 找不到结束 > 时返回 -1 并立即判解析失败（end<0 return false），扫描位置不会停在同一处死循环；非法输入经 xmlToJson 收敛为 __err 提示。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）
