# 坡度角转换的铁路千分比英文预设误写 ppm

## 问题

`convert-angle-slope-1.html` 的铁路预设中文为「30‰ → 1.72°」，实际输入 3% 也对应 30‰；英文标签却写 `30 ppm`，ppm 是百万分比，30 ppm 等于 0.003%，与实际输入相差 1000 倍。用户可能误解铁路坡度示例。

## 解决方案

英文预设使用 `30‰` 或 `30 per mille`，并核对结果中的百分比、千分比和角度；分别验证中英文预设显示。

## 受影响工具路径

- `tools/surveying/convert-angle-slope-1.html`

## 修复记录（2026-12-02）

- **问题**：铁路预设中文为「30‰ → 1.72°」，英文标签却写 `30 ppm`（百万分比，与实际相差 1000 倍）。
- **位点**：`tools/surveying/convert-angle-slope-1.html` 预设 `labelEn`。
- **改动**：英文预设改为 `Railway 30 per mille (‰) = 1.72 deg`；计算式与中文标签未改。
- **验证证据**：surveying verify 该 slug 既有 2 例全绿；内联脚本语法 ok。
- **剩余限制**：无。
