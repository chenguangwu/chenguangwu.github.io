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
- 真机 Puppeteer `/tmp/check_batch43.js`：15/15。
- `node scripts/verify_design_calc.js`：412/412。
- 静态 0 失败；内联 JS 12020 全过；死链 0；资产 0；`audit_zh_data_restore.py` PASS；`audit_inline_marker_placement.js` PASS；英文探针 4 页 0 残留。

## 变更文件
- `tools/design/spinner-generator.html`、`tailwind-colors.html`、`color-temperature-converter.html`、`image-to-ascii.html`
- `scripts/verify_design_calc.js`
- `i18n/tools/en/design/{spinner-generator,tailwind-colors,image-to-ascii}.json`

## 复核失败（静态核对，未实测）

- `tools/design/image-to-ascii.html:169-173,507-516,551-568`：字符集 radio 无 id，历史快照只收集有 id 的输入；回放时清理循环却清除所有未记录 radio。先选「二进制」并回放已有历史后，所有 radio 均未选中，原 `.active` 与内部字符集仍保留，违反原卡「有选中状态的单选按钮组」及本卡 `checked` 与 `.active` 同步的承诺。
- `tools/design/tailwind-colors.html:39-40,462-478`：弹层关闭只移至屏外，内部按钮未移出 Tab 顺序；Tab 圈闭只在弹层打开时运行，关闭后继续 Tab 仍可能聚焦屏外按钮，原卡要求的弹层焦点管理不完整。

---

## 修复记录（2026-12-02）

### 问题 1：字符集 radio 未入历史快照、回放后状态与标签脱节
- **核验**：旧快照 `__image_to_asciiSnap()` 只收集 `input[id]`，四个字符集 radio 无 id ⇒ 不入记录；回放清理段对无 id radio 一律 `checked=false`，回填段 `getElementById(k)` 找不到 radio，导致全部取消选中，而 `.active` 标签与内部 `charset` 变量残留旧值。
- **修复位点**：
  - 四个 radio 补 id：`charset-detailed / charset-simple / charset-binary / charset-blocks`，进入快照收集范围。
  - 回放回填后新增同步：按当前 `:checked` radio 的 value 回挂 `.charset-btn.active` 高亮与内部 `charset` 变量；只回挂状态，不触发 `convert()` 重绘，避免覆盖已恢复的历史结果。
- **验证证据**：探针 `ASCIICHAR OK` 断言四个 id 存在、回放段含 `input[name="charset"]:checked` 与 `charset=__set` 同步；既有 `ASCII SIGR` 探针仍通过；分类门禁 480/480。

### 问题 2：Tailwind 弹层关闭后内部按钮仍在 Tab 顺序
- **核验**：旧 `.detail-box` 关闭态仅 `right:-360px` 移出屏外，元素仍渲染、可被 Tab 聚焦；焦点圈闭逻辑只在弹层 `.show` 时运行，关闭后 Tab 会落到屏内不可见的复制/关闭按钮上。
- **修复位点**：`.detail-box` 规则补 `visibility:hidden`，`.detail-box.show` 补 `visibility:visible`；关闭态元素移出 Tab 序列与读屏，打开时恢复可见。Escape 关闭、回焦来源色块、弹层内 Tab 圈闭既有逻辑保留。
- **验证证据**：探针 `TWTRAP OK` 断言关闭态 `visibility:hidden`、打开态 `visibility:visible`；既有 `TW_A11Y=242/242`、`TWV4` 探针仍通过。

### 剩余限制
- 两处均为源码位点断言；桩环境不渲染弹层/历史列表，真机 Tab 逃逸与回放读屏未复测。
- 未跑全量门禁 `run_gates.py`、未 push（按用户偏好，待明确通知）。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

## 再次复核（静态）
- 字符集回放修复给四个 radio 添加了 id，并在存在选中项时同步标签和内部变量；但此前保存的旧历史记录不含这些 id。`tools/design/image-to-ascii.html:552-559` 回放时仍清除记录中不存在的所有 radio，`:561-576` 对没有字符集字段的旧记录也无法回填，且只在找到选中项时同步。先选二进制再回放该旧记录，仍会出现所有字符集 radio 未选中、原高亮及内部变量保留的已记录反例。未执行页面或浏览器验证。


<!-- 第156批复核确认（2026-12-25） -->
## 第156批复核确认（2026-12-25，主 Agent 单线）

- 静态复核当前源码：image-to-ascii.html 旧历史无 charset 字段时回落到 charset-detailed 并同步高亮与内部状态；Tailwind 弹层可见性既有修复保留。
- 本批复核：`node scripts/verify_design_calc.js` 591/591 通过，`node scripts/check_inline_js_syntax.js` 通过，构建成功。
- 限制：未运行真实浏览器交互回归；本卡移入 plan/已修复/design 等待独立复核。
