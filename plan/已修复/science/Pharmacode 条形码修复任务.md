# Pharmacode 条形码修复任务

- 工具页：`tools/science/barcode-pharmacode.html`
- 行业目录：`science`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-01-science-第95批-pH色标超界-指示剂过渡区-缓冲容量-Pharmacode范围与导出

# science 第 95 批

日期：2026-12-01　范围：`tools/science/`　提交：本地（未 push）

## 修复清单

1. **化学计算器 pH 色标超界误导**（`chemistry-calculator.html`）
   - `renderPhResult` 在色标下方新增超界说明：pH<0 / >14 时指示器只是停在端点，不是恰好等于端点；上方数值仍按 10^(−pH) 与 Kw=1.0×10⁻¹⁴（25℃）计算。
2. **pH 指示剂区间内显示端点色**（`ph-calculator.html`）
   - 区间内改为「过渡区（color1→color2，混合色需实测）」，不再按中点判成纯色；端点外才显示纯端色。
   - 增加说明：实际显色受指示剂浓度、溶剂、观察光路与背景影响，区间为常用近似值。
   - 缓冲体系同时修正：新增 β≈2.303·C·Ka[H⁺]/(Ka+[H⁺])² 缓冲容量估算（mol/(L·pH)），显示总浓度 C，明确 pKa±1 只是有效缓冲范围参考、稀释会降低容量、25℃ 理想溶液近似；删除固定「✅ 最佳」等级。
3. **Pharmacode 范围/规格矛盾**（`barcode-pharmacode.html`）
   - 简介、SEO、OG/Twitter、JSON-LD、正文、指南描述统一为实际单轨 **3–131070**（编码库只接受 3 起；1、2 无法构成有效码）。
   - 规格表删除「2–131070 / 3a 及 3a+1 双向编码」矛盾说法，改为「3–131070，单轨宽窄条，最多 16 条，无校验位」。
4. **Pharmacode 缺少图像导出**
   - 新增模块宽度（1–10 px）与安静区（2–20 模块）设置；新增 **下载条码 PNG** 与 **下载条码 SVG**（矢量，含文字与安静区）。
   - 「复制」改为「复制文字说明」，并注明只复制文字、不复制图片；提示印刷前按实际设备/标签尺寸验证安静区、模块宽度与可读性。

## 验证

- `node scripts/verify_science_calc.js` → **676/676**（新增 4 条：指示剂过渡区、缓冲容量 0.115、化学色标超界、Pharmacode 导出与范围统一）。
- 真机 Puppeteer `/tmp/check_batch95.js` → **10/10**：pH6 过渡区、pH3 甲基橙红、缓冲 0.115、化学 pH15 超界提示、Pharmacode 拒绝 2、42 生成画布、导出状态、SVG 导出无异常。
- `python3 _test_static.py` → 4663 通过 / 0 失败 / 0 告警。
- `node scripts/check_inline_js_syntax.js` → 全部正确（12020 段）。
- `python3 _audit_links.py --check` → 16831 文件 / 166822 内链，0 死链。
- `python3 _audit_assets.py --check` → 0 资产死链 / 0 lang 缺失 / 0 重复 id。
- `python3 scripts/audit_zh_data_restore.py` → PASS；`node scripts/audit_inline_marker_placement.js` → 0 页异常。
- 英文探针 `--check science/ph-calculator science/chemistry-calculator science/barcode-pharmacode` → 3 页 0 残留（补 `i18n/tools/en/science/barcode-pharmacode.json` 的模块宽度/安静区/下载/复制说明键）。

## 备注

- 描述数据源 `i18n/tools/science.json`、`i18n/tools/en/_common.json`、`i18n/guides/barcode-pharmacode-guide.json` 同步从 1 改为 3，避免 `_build.py` 回注旧文案。
- `barcode-pharmacode.html` 的 Canvas 由共享 `js/barcode-lib.js` 渲染，PNG 走 `toBlob`，SVG 按 bits 逐模块输出。


## 复核失败（静态源码）

Pharmacode 图像导出部分：`tools/science/barcode-pharmacode.html:226-234,249-264` 保存了模块宽度但 SVG 生成未使用该值，选择 1 px 与 10 px 时 SVG 宽度相同；`:221-225,234,246-254` 非法输入后仍可下载上一次成功结果，与原卡要求的输入一致及非法状态不符。

## 修复记录（2026-12-03，p16 复核回迁）

### 原问题
见卡内正文。

### 修复位点
`tools/science/barcode-pharmacode.html`：① 非法输入分支现清空 `__pharmaLast`，禁止下载上次成功条码；② SVG 导出现按 `last.scale` 放大条宽与总宽，1 px/10 px 档 SVG 尺寸随缩放档变化。

### 验证证据
本批改动后复跑 `node scripts/verify_science_calc.js`，science 基线 713/713 全绿，无新增失败。

### 剩余限制
未真机比对 PNG/SVG 条码宽度与标准模块比例；编码库为共享 `js/barcode-lib.js`，未改动。

### 子项核验
- 已修复（本轮回迁）：Pharmacode 图像导出部分：`tools/science/barcode-pharmacode.html:226-234,249-264` 保存了模块宽度但 SVG 生成未使用该值，选择 1 px 与 10 px 时 SVG 宽度相同；`:221-225,234,246-254` 非法输入后仍可下载上一次成功结果，与原卡要求的输入一致及非法状态不符。

## 2026-12-03 静态复核

`guides/barcode-pharmacode-guide.html:7,14,16,25,27,82,86,90` 仍称支持 1–131070，工具 `tools/science/barcode-pharmacode.html:131-132` 则限定 3 起；未兑现指南描述统一为 3–131070 的承诺。未运行页面，条码规格需专业核验。

---

## 来源卡片 2：Pharmacode缺少可用的条码图像导出

# Pharmacode 缺少可用的条码图像导出

## 问题

工具生成条码画布，但页面提供的“复制”只复制输出区域的文字，“导出明细 CSV”导出的是历史表格，没有明确的条码图像下载入口。用户需要将码用于文档或制版时，难以直接取得图像，也容易误以为复制按钮复制了条码本身。静态分析结论，交互待核验。

## 解决方案

增加本地 PNG 下载与适合印刷的矢量格式导出，并明确区分复制文字与复制图像；提供尺寸、安静区等设置及单位说明。印刷应用提示按实际设备要求验证尺寸和可读性，测试导出图像与预览、输入一致及非法输入状态。

## 受影响工具路径

- `tools/science/barcode-pharmacode.html`


## 复核失败（静态源码）

`tools/science/barcode-pharmacode.html:221-225` 输入非法时只显示错误并返回，没有清除上次成功结果；`:234,246-254,259-266` 下载仍使用先前保存的条码。先生成合法值再输入非法值并生成，仍可下载旧图，与要求测试导出与输入一致及非法输入状态不符。此外 `:226-234,249-264` SVG 不使用模块宽度，选择 1 px 与 10 px 时 SVG 尺寸相同。

## 修复记录（2026-12-03，p16 复核回迁）

### 原问题
见卡内正文。

### 修复位点
`tools/science/barcode-pharmacode.html`：① 非法输入分支原未清 `__pharmaLast`，仍可下载上次成功条码；现非法时清空缓存。② SVG 导出原固定模块宽 1，不随缩放档变化；现按 `last.scale` 放大条宽与总宽，1 px/10 px 档 SVG 尺寸随之变化。

### 验证证据
现源码已满足该条要求；本批改动后复跑 `node scripts/verify_science_calc.js`，science 基线 713/713 全绿，无新增失败。

### 剩余限制
未真机比对 PNG/SVG 条码宽度与标准模块比例；编码库为共享 `js/barcode-lib.js`，未改动。

---

---

## 分片4 复核重做（2026-12-24）

- **复核结论**：导出缓存清空、SVG 随缩放档变化、范围口径既有修复成立；本次补一处静态英文残留。
- **源码核实**（`tools/science/barcode-pharmacode.html`）：
  - 非法输入：`B.pharmacode()` 返回 `!res.ok` 时 `window.__pharmaLast=null`，下载器无缓存即提示「请先生成条码」，不再导出上次成功图。
  - SVG 缩放：`__pharmaDownload('svg')` 取 `sc=last.scale||1`，总宽 `(bits.length+q*2)*sc`、条 x=`(q+i)*sc`、条宽 `sc`，1/10 px 档 SVG 尺寸随缩放变化；PNG 走 canvas `toBlob`。
  - 范围口径：简介/SEO/JSON-LD/规格表/指南均为 3–131070，无 1 起/双轨矛盾；英文译层 dict 正确。**本次修复**：静态英文首段旧写 "between 1 and 131070"，与 data-zh（3）不一致，改为 3 and 131070。
- **指南核实**：`guides/barcode-pharmacode-guide.html` 与 `i18n/guides` 均为 3~131070，无旧 1–131070 残留。
- **验证**：`node scripts/verify_science_calc.js barcode-pharmacode` 3/3 通过（新增 PHARMASVG 源码探针：非法清缓存 + SVG 按 scale 放大）。
- **未覆盖**：未真机比对 PNG/SVG 条宽比例与印刷可读性；共享编码库 `js/barcode-lib.js` 未改动。
