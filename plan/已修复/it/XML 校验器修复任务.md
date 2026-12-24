# XML 校验器修复任务

- 工具页：`tools/it/xml-validator.html`
- 行业目录：`it`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：XML校验-合法同名节点被误判解析错误

# XML 校验：合法同名节点被误判解析错误

## 问题
错误检测遍历所有 `parsererror` 节点，只要其命名空间命中 Firefox 的错误命名空间，就判定整个文档解析失败；XHTML 根节点下的同命名空间普通同名子节点也会被判错。例如合法 XML `<root><parsererror xmlns="http://www.mozilla.org/newlayout/xml/parsererror.xml">ok</parsererror></root>` 会触发该分支，与代码注释允许用户自定义同名子元素的意图不一致。

## 解决方案
结合各浏览器实际生成的错误文档结构识别解析失败，不因普通子节点的名称及命名空间单独判错；用 Chrome、Firefox、Safari 验证合法同名节点和真实语法错误。

## 受影响的工具路径
- `tools/it/xml-validator.html`
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- Firefox 错误文档判定收紧为「<parsererror> 即文档根元素且命名空间命中 newlayout/parsererror.xml」；作为普通子节点出现的同名元素（即便同命名空间）不再判错。既有孤立节点/Chromium XHTML 错误结构仍判错。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）

---

## 来源卡片 2：XML校验器-输入上限说明及英文结果不符

# XML 校验器：输入上限说明和英文动态结果不符

- 工具：`tools/it/xml-validator.html`
- 状态：上限为源码确认；Chrome 375px 英文态动态结果实测。

说明区声称输入上限「不设上限」，而 `calcTool` 对长度大于 `5 * 1024 * 1024` 的输入直接停止解析；实际判断依据是 JavaScript 字符串长度，提示却写 5 MB，和 UTF-8 字节数并非同一口径。英文态有效和无效样例的结果标题、结论及根元素说明仍显示中文。

建议说明按字符码元或改为实际字节计量，并与真实限制和边界一致；动态成功、错误、位置、空输入及超限提示接入三语言，保留浏览器原始错误详情和明确语言。验证阈值前后、ASCII 与非 ASCII 字符、有效/无效/空输入，以及简体、繁体和英文界面的说明与提示。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/xml-validator` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
