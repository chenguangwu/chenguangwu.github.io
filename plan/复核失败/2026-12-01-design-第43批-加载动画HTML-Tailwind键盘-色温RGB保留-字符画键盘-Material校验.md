# design 第43批修复记录

日期：2026-12-01
范围：`plan/design` 5 项（加载动画 HTML、Material 色板、Tailwind 键盘、色温 RGB、图片转字符画键盘）

## 1. 加载动画生成器缺少配套 HTML

- 生成器同时输出可直接嵌入的 HTML 与 CSS，新增 `#htmlOutput` 与「复制 HTML」`copyHtml()`。
- 组件类名统一为 `tb-spinner--border/dual/bounce/bars/dots`，动画名 `tb-spinner-spin/bounce/bars/dots`，避免与宿主页面通用 `.spinner` / `spinGen` 冲突。
- bars 输出 5 个 `<span>`、dots 输出 3 个 `<span>`；HTML 不依赖内联样式，结构与元素数量随类型正确变化。
- 预览直接使用生成的 HTML，并注入完整组件 CSS；`generate()` 失败时同步清空 HTML、CSS 与预览样式。

## 2. Material 色板部分色阶明度倒序（旧任务残留，已校验）

- 用脚本复算 19 色系 × 10 阶（`MATERIAL_COLORS` / `SHADE_LEVELS`），逐对比较相对亮度，全部严格递减（0 bad）。
- Amber / Orange 均为 Material 2014 官方色值；问题色 `#92400E` 已在历史提交 `fcfeb225cc`（框架色板官方色值校正）移除。
- 本批未改数据，只做复核归档；后续改动色板须保持 50→900 明度单调。

## 3. Tailwind 色板键盘与弹层操作缺失

- 色块由 `div` 改为原生 `<button type="button" class="shade">`，保留 `data-*`、`aria-label`、`aria-haspopup="dialog"`；新增 `:focus-visible` 焦点样式。
- `#detailBox` 增加 `role="dialog" aria-modal="true" aria-label="颜色详情"`；打开后聚焦 `#detailClose`。
- `showDetail(..., trigger)` 记录来源，`closeDetail()` 关闭后回焦来源色块。
- 全局 keydown：Escape 关闭；Tab 在弹层内循环，首尾互跳，避免焦点逃出。
- `hexToRgb` 增加空值兜底，避免默认/异常调用抛错。

## 4. 色温换算编辑 RGB 时输入被覆盖

- `fromTemp(keepRGB)` 支持保留用户 RGB；`fromRGB()` 计算拟合后走 `fromTemp(true)`，不再写回输入框。
- RGB 输入改为 320ms 防抖 `scheduleFromRGB()`，blur / Enter 立即计算。
- 新增 `#rgbCompare`：并列显示原色、拟合 HEX/RGB 与 `色差 diff/765`；非法或不可靠时隐藏并清空色温。
- 修正比较区文案占位错误为 `色差 diff/765`。

## 5. 图片转字符画上传和字符集缺少键盘入口

- `#dropArea` 改为 `<label for="fileInput" tabindex="0" role="button" aria-label="选择图片文件，或把图片拖到这里">`，Enter / Space 触发文件选择，新增 `:focus-visible` 样式。
- 字符集改为 `role="radiogroup"` + 原生 radio + label；隐藏 radio 但可聚焦，`:focus-within` 显示焦点框。
- `setCharset(el)` 兼容 radio 与旧入口，按 `closest('.charset-btn')` 取集合，同步 `checked` 与 `.active`。

## 验证

- 真机 Puppeteer `/tmp/check_batch43.js`：15/15（HTML 输出、无内联样式、CSS 完整、预览同源、非法尺寸清空、原生按钮 242/242、Enter 打开、Esc 回焦、Tab 圈闭、RGB 不被覆盖、拟合/色差、非法 RGB 清空、上传区键盘可达、Enter 触发文件选择、字符集键盘切换）。
- `node scripts/verify_design_calc.js`：412/412。
- `python3 _test_static.py`：0 失败。
- `node scripts/check_inline_js_syntax.js`：12020 全过。
- `python3 _audit_links.py --check`：0 死链。
- `python3 _audit_assets.py --check`：0 资产死链 / 0 lang 缺失 / 0 重复 id。
- `python3 scripts/audit_zh_data_restore.py`：PASS。
- `node scripts/audit_inline_marker_placement.js`：PASS。
- `node scripts/_en_i18n_probe.mjs --check design/spinner-generator design/tailwind-colors design/color-temperature-converter design/image-to-ascii`：0 残留。

## 变更文件

- `tools/design/spinner-generator.html`
- `tools/design/tailwind-colors.html`
- `tools/design/color-temperature-converter.html`
- `tools/design/image-to-ascii.html`
- `scripts/verify_design_calc.js`
- `i18n/tools/en/design/spinner-generator.json`
- `i18n/tools/en/design/tailwind-colors.json`
- `i18n/tools/en/design/image-to-ascii.json`
- 构建产物 `json/*`、`sitemap*`、`sw.js` 等

## 本次复核失败依据

- `tools/design/image-to-ascii.html:169-173,507-516,551-568`：字符集 radio 无 id，历史快照只收集有 id 的输入；回放时清理循环却清除所有未记录 radio。先选「二进制」并回放已有历史后，所有 radio 均未选中，原 `.active` 与内部字符集仍保留，违反原卡「有选中状态的单选按钮组」及本卡 `checked` 与 `.active` 同步的承诺。
- `tools/design/tailwind-colors.html:39-40,462-478`：弹层关闭只移至屏外，内部按钮未移出 Tab 顺序；Tab 圈闭只在弹层打开时运行，关闭后继续 Tab 仍可能聚焦屏外按钮，原卡要求的弹层焦点管理不完整。
- 以上仅静态推导，未进行浏览器实测。
