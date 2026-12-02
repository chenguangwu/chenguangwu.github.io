# User-Agent 解析：爬虫及系统识别顺序

## 问题
浏览器识别先匹配 Chrome，后匹配 Googlebot，包含 Chrome 标记的 Googlebot UA 因此被识别成 Chrome；系统识别先匹配 Linux，后匹配 CrOS，若同时包含两者则会误判成 Linux。

## 解决方案
优先识别特定爬虫和更具体的操作系统标记，建立包含 Chrome 的 Googlebot UA、同时包含 Linux 与 CrOS 的 UA 等回归样例。

## 受影响的工具路径
- `tools/it/user-agent-parser.html`
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- parseBrowser 把 Googlebot/bingbot 判断前置到 Chrome/Edge 等外壳之前；parseOS 把 CrOS 判定前置到 Linux。回归样例：含 Chrome/ 的 Googlebot 智能手机 UA 判 Googlebot；CrOS UA 判 Chrome OS。verify 补 3 条定向用例通过。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）
