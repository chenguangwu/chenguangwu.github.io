# ASCII 码表扩展区与 FAQ 文案冲突

- 受影响工具：`tools/it/ascii-table.html`
- 问题：页面实际列出 128–255 的 Latin-1 区间，FAQ 却以“为什么 128 之后的字符查不到”提问并只解释扩展编码差异，未说明本页实际上提供该区间，容易让用户误解搜索能力。源码已核实，待页面语言态复核。
- 解决方案：改为解释标准 ASCII 与本页 Latin-1 扩展区的关系，明确 128–159 是 C1 控制字符、不同代码页不兼容，并同步中英文及 FAQ 结构化数据。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- `i18n/tools/content_deepdive.json`（FAQ 权威源）将「为什么 128 之后的字符查不到？」改为「128 之后是什么字符？」，说明标准 ASCII 仅 0–127，本页「Latin-1 (128-255)」分类补充 ISO-8859-1 扩展区，128–159 为 C1 控制字符且各代码页映射互不兼容，160–255 为可打印拉丁字符；同步 `i18n/tools/en/it/ascii-table.json` 英文 map，构建后 FAQPage JSON-LD 与可见 FAQ 一并刷新。

### 验证证据
- `python3 _build.py` 后 `grep` 页面命中新 FAQ 文案；`node scripts/verify_it_calc.js ascii-table` 11/11 绿。

### 剩余限制
- Windows-1252 与 ISO-8859-1 在 128–159 段的具体差异未在页面展开；英文语言态 FAQ 展示未真机复核。
