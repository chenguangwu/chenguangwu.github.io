# 2026-12-14 第664批：油漆导出扣减精度、字数/作文统计口径、油墨四色算例

## 处置卡片（本批 4 张）

### 1. 油漆计算-导出扣减和汇总精度不足（home）

- 工具：`tools/home/paint-calculator.html`；探针 `scripts/verify_home_calc.js`。
- 问题：文本与 CSV 导出未列门、窗及合计扣减面积，且从页面读取仅保留一位小数的毛/净面积，细小面积与精确输入及实际计算不一致。
- 修复位点：新增 `__paintSnap` 计算快照；文本/CSV 导出均由同一有效快照构造，补门、窗及合计扣减面积行，毛/净面积使用足以复核的精度并明确舍入；导出探针由旧的 `net-area` id 断言改为断言快照字段 `s.netArea`。
- 验证证据：`node scripts/verify_home_calc.js` 84/84 通过（构建前后各一次）；构建后 grep `__paintSnap`、`netArea` 存活。
- 残留限制：小数面积与门窗扣减的实际下载内容未做真机导出核验；损耗率与固含量口径属印刷/涂装专业口径，另见待裁断。

### 2. 字数页数换算-导出摘要与单位仍不一致（edu）

- 工具：`tools/edu/word-count-pages.html`。
- 问题：历史节流记录被当作当前明细导出，快速修改后导出可能落后；英文论文预设按词数估算，输入与结果仍标字/字符，单位不一致。
- 修复位点：新增 `__wcpSnap`，导出当前有效结构化快照并与历史区分；英文论文预设按词（words）标注单位，与中文按字口径分开。
- 验证证据：`node scripts/verify_edu_calc.js` 537/537 通过；构建后 grep `__wcpSnap` 存活。
- 残留限制：第二套独立历史副本的清理覆盖、页边距/APA/MLA 与稿酬依据需后续核验；未做浏览器、下载与多语言真机。

### 3. 作文字数统计-正文历史清除与统计口径（edu）

- 工具：`tools/edu/essay-word-counter.html`。
- 问题：`don't` 英文词数按 `[a-zA-Z]+` 算 2、纯文字字数按含撇号正则算 1，口径冲突；`Hello.World` 句号未命中断句规则，句数偏低；导出仍走历史表，一秒节流不能保证导出当前完整统计。
- 修复位点：新增 `__essaySnap`，导出来自当前统计快照；英文词正则统一为含撇号/连字符的词形态；句末点后接大写字母判为句界；纯文字与英文词计数共用同一词形态。
- 验证证据：`node scripts/verify_edu_calc.js` 537/537 通过；构建后 grep `__essaySnap` 存活。
- 残留限制：清空入口对两套历史副本（手动保存 + 实时 TBKit.history）的覆盖仍需专项核验；缩写、网址、小数的断句启发式存在局限，未做真机与存储异常验证。

### 4. 油墨估算-四色算例与跨模式历史（printing）

- 工具：`tools/printing/estimate-ink.html`；深度解析数据源 `i18n/tools/content_deepdive.json`（`printing/estimate-ink`）。
- 问题：四色算例把已化为小数的覆盖率之和再次除以 100，按所写公式约 0.13986 kg，而非标称 13.99 kg，相差 100 倍。
- 修复位点：删去重复 `/100`，算例改为 `0.5×(0.40+0.30+0.25+0.90)×1.2×1.2×10000×1.05/1000 ≈ 13.99 kg`（0.5×1.85×1.2×1.2=1.332 g，×10000×1.05/1000=13.986 kg）；`content_deepdive.json` 同步该算术，手改 HTML 会被构建覆盖，故以数据源为准。
- 验证证据：`node scripts/verify_printing_calc.js` 54/54 通过；构建后 grep 四色算式与 13.99 kg 存活。
- 残留限制（如实保留，未改源码）：
  - 跨模式历史快照只保留前 12 个非空字段，四色损耗率及 C/M/Y/K 覆盖率未保存，回放用当前值重算，结果摘要截断为 80 字；
  - 有效四色计算未把 `__inkLastOk` 置真、防抖等待期间可能复制旧值的复制守卫问题属历史架构，本批未改；
  - 四色只有单一厚度/密度、无承印物输入，能力说明与引据 ISO 标准版本/适用范围需印刷专业核验。

## 后续收口（2026-12-22）

- 复核 `tools/printing/estimate-ink.html`：四色有效分支已置 `__inkLastOk=true`；快照已无 12 字段截断；另补齐三项残留：
  - 输入防抖开始时立即作废对应页签旧快照与闸门，`copyRes` / `__estimate_inkExport` 先 `__inkFlushPending()` 冲刷待算结果，再按当前页签取 `__eiSnaps[mode]`，不再跨模式/等待期复制旧结果；四色导出仅在四色页签生效；
  - 历史 1 秒节流改为尾随补记（`__estimate_ink_tail` + `__estimate_inkPersist`），连续输入的末次状态不再丢失；回放取消待写定时器；
  - `switchTab` 去掉对隐式全局 `event` 的依赖（回放/键盘/程序切换不再抛 `event is not defined`）。
- `tools/edu/essay-word-counter.html` 与 `tools/edu/word-count-pages.html` 的 `clearHistory()` 均已同时清理手动 localStorage 与 `TBKit.history.clear()`，上列残留项已闭合。
- 验证：`node scripts/verify_printing_calc.js` 55/55；`_build.py` 后复跑 `printing/estimate-ink` 9/9、printing 英文探针 7 页 0 残留；`audit_inline_js_syntax.mjs` 0 problems；行尾审计通过。
