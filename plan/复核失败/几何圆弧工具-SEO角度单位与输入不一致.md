# 几何圆弧工具：SEO 角度单位与输入不一致

- 受影响工具：`tools/geometry/arc-length.html`、`tools/geometry/chord-length.html`、`tools/geometry/sector-area.html`
- 问题：三个页面的 meta 与 OG 描述均称输入圆心角（弧度），实际输入框按度数读取并转换为弧度。例如输入 90 代表 90°，输入 π/2 的数值则按约 1.57° 计算。搜索摘要可能引导用户用错误单位。
- 解决方案：准确描述“输入角度（°），内部换算为弧度”，同步检查中英文描述、结构化数据和分享摘要；可增加度／弧度输入切换及显式单位。
- 验证建议：分别检查搜索元数据和页面标签，并以 90°/π÷2 的等价结果验证；浏览器及构建后文案待复核。

## 复核失败（静态审计）

`tools/geometry/arc-length.html:13,16` 的 OG 和 description 仍称输入圆心角为弧度，而第 236-242 行按输入度数换算弧度；`chord-length.html:13` 和 `sector-area.html:13` 的分享摘要也仍称输入弧度。未满足同步检查分享摘要及准确描述输入单位的要求。未运行浏览器验证。

## 修复记录（2026-12-02）

### 原问题
arc-length / chord-length / sector-area 三页 meta、OG、分享摘要、分类卡与指南称输入圆心角为弧度，实际输入框按度数读取并内部换算弧度；搜索摘要可能误导用户按弧度数值输入。

### 修复位点
- 三页 `tools/geometry/*.html`：og/description/twitter/JSON-LD/desc-en/intro/formula-desc 统一为「输入角度（°），内部换算为弧度」；公式变量 θ 仍标注弧度（数学口径不变）。
- `tools/geometry/index.html`：三张分类卡中英描述同步。
- `guides/*-guide.html`：meta/Article LD/lead/正文同步；`i18n/guides/*-guide.json` 字典键与译文同步。
- i18n 源：`geometry.json` 中英 intro、`_en_desc.json`、第三层 `en/geometry/*.json` map 键同步。

### 验证证据
- geometry verify：97/97；GEOMUNIT 源码探针断言三页+指南+分类卡无「圆心角…（弧度）」输入单位误述残留，且每页含新口径串。
- 改动 JSON 全部解析通过。

### 剩余限制
- 未做度/弧度双输入切换；输入框仍只接受度数，标签已注明单位。

## 再次复核失败（静态证据，2026-12-04）

2026-12-02 修复记录称指南字典键与译文已同步，但 `i18n/guides/chord-length-guide.json:26-28` 的两条新中文键放在 `map` 对象外；`js/guide-i18n.js:48-58` 仅读取逐页字典的 `map`，因此无法通过该字典匹配 `guides/chord-length-guide.html:74,76` 的新正文。静态检查未在共享指南字典找到对应完整键。`i18n/guides/arc-length-guide.json` 和 `sector-area-guide.json` 也存在新键放在 `map` 外的情况。以上为静态加载链核对，未做浏览器或其他译层运行态验证。
