# Numeronym 数字缩写修复任务

- 工具页：`tools/it/numeronym-generator.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：数字缩写生成-换行和连续空白被改写

# 数字缩写生成：换行和连续空白被改写

- 路径：`tools/it/numeronym-generator.html` 的 `generate()`。
- 问题：标点相连的英文词已分段处理，但 `text.split(/\s+/)` 后以单空格拼接，输入 `internationalization\nlocalization` 输出 `i18n l10n`，换行和连续空白丢失，未满足原卡保留分隔符要求。
- 修复建议：按英文单词片段进行替换，原样保留其余字符和空白；明确网址、邮箱、数字等输入的缩写策略。覆盖换行、连续空格、标点和混合文本的展示及复制。
- 验证：静态检查分割与拼接逻辑；相关 IT 分类 verify 86/86 未覆盖原始空白保留，本次未进行浏览器验证。


### 本轮处置（r20a 第26批）
- 改动：`generate()` 改用带捕获组的空白正则 `text.split(/(\s+)/)`，空白作为独立片段保留，逐词缩写后原样拼回；换行与连续空白不再被压成单个空格。node 实跑 `internationalization\nlocalization` → `i18n\nl10n`。
- 证据：`node scripts/verify_it_calc.js numeronym-generator` 7/7；探针 NUMWS 断言分段保留逻辑在位。
- 残留：网址/邮箱/数字等输入的缩写策略未单独界定。

---

## 本轮静态复核失败

- 修复要求保留换行和连续空白并覆盖展示；`tools/it/numeronym-generator.html:321-333` 虽保留空白并赋给文本节点，但 `:154` 的结果是普通 div，未设置保留空白的样式，浏览器默认会折叠空格与换行。输入 `internationalization` 换行 `localization` 时视觉结果仍显示为一行；`:296-300` 复制读取文本的路径与此不同。静态推导，未运行页面。

## 复核重做记录（2026-12-24，分片1 独立核实）

根因：结果 `div` 未设置保留空白样式，保留的换行与连续空格被浏览器折叠成一行。
修复：`tools/it/numeronym-generator.html` 给 `#outBig` 加 `white-space:pre-wrap;`。
验证：verify it/numeronym-generator 通过。
