# Emoji 记忆游戏修复任务

- 工具页：`tools/fun/emoji-memory.html`
- 行业目录：`fun`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：Emoji记忆高关卡序列长度与节奏仍封顶

# Emoji 记忆高关卡序列长度与节奏仍封顶

补充复核（2026-12-08，第594批）：工具页与指南已由配对玩法改为顺序复现，但仍声称「关卡越高序列越长」「序列随关卡变长」，与 15 个封顶的实现不符。修复时应同步页面、指南及对应数据源。Favicon 同批空格回退正则已核对，`node scripts/verify_design_calc.js favicon-generator` 8/8；`node scripts/verify_fun_calc.js emoji-memory` 0/0，未覆盖该页；未做浏览器验证。

## 复核发现

`tools/fun/emoji-memory.html` 的 `nextLevel()` 使用 `Math.min(level+2, emojis.length)`，词库有 15 项，13 关后序列长度不再增长；展示间隔也由 `Math.max(500,1000-level*50)` 限制，达到下限后不再缩短。页面没有明确最高关卡或通关目标，原卡标为待裁断的问题仍存在。

## 建议修复方案

确定并说明可持续难度或明确封顶/通关规则，例如允许重复扩展序列并设合理上限，或提供有说明的有限关卡目标；同步公式说明并测试高关卡操作与边界。具体难度属于产品选择，本次不修改工具。

## 复核范围

源码对照词库、`nextLevel` 和展示间隔；`node scripts/verify_fun_calc.js memory-game pattern-memory emoji-memory` 6/6。未运行浏览器或高关卡实测。

---

## 分片5复核重做（2026-12-24，留阻塞）

- **静态复核**：`nextLevel()` 序列长度 `Math.min(level+2, emojis.length)`（:264），展示间隔下限 `Math.max(500,1000-level*50)`（:288），13 关后长度不再增长、间隔不再缩短；页面无明确最高关卡/通关目标。
- **阻塞原因**：可持续难度曲线、封顶或通关规则属产品选择，需产品口径裁断；本轮未改源码。
- **验证**：`node scripts/verify_fun_calc.js` 204/204（基线未下降）。

## 主Agent复核修正（2026-12-25）

实修残留：`desc-en` 仍写“Match pairs of Emoji”配对玩法，与当前顺序复现不符；改为“Watch a sequence of Emoji flash and tap them back in order…”；同时把公式简介的“依据对应领域标准与规范”占位套话改为真实玩法与长度口径（min(关卡+2, 表情总数)），同步英文第三层词典。新增 `EMSEQMETA` 回归探针；`verify_fun_calc.js` 205/205，英文探针 0 残留，重建通过。
