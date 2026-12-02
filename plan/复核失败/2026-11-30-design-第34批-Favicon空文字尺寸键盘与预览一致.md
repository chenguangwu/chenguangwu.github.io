# 2026-11-30 design 第34批：Favicon 空文字、尺寸选项、键盘操作与预览一致

## 本批任务

1. `Favicon生成器-清空文字仍导出默认字母.md`
2. `Favicon生成器-参考尺寸缺少导出选项.md`
3. `Favicon生成器-宣传上传图片但没有入口.md`
4. `Favicon生成器-形状与尺寸无法键盘选择.md`
5. `Favicon生成器-模拟标签页预览与导出不一致.md`

## 修复内容

### 清空文字

- 文字输入监听不再用 `|| 'F'` 兜底；`state.text` 保留空串。
- `draw()` 仅在文字非空时调用 `fillText`，清空后输出纯背景图标。
- 导出说明、简介与示例明确写出“留空生成纯色”。

### 参考尺寸

- 尺寸选项补齐 180、192、512px；512px 默认不勾选，避免无意多下载。
- 默认导出集合为 `16 / 32 / 48 / 64 / 180 / 192 / 256`，共 7 个尺寸。
- 勾选 512px 后尺寸预览与导出集合同步变为 8 个。

### 上传图片宣称

- 页面标题、meta、og/twitter、JSON-LD、正文、公式说明和指南全部移除“上传图片 / 由 logo 生成”的表述。
- 统一为“输入文字或 Emoji，留空生成纯色；16–512px PNG；不生成 ICO，也不处理图片上传”。
- 部署参考表下新增 `<link rel="icon">`、`apple-touch-icon` 与 manifest 示例。

### 键盘操作

- 形状由自定义 div 改为原生单选：`input[type=radio][name=fvShape]`。
- 尺寸由自定义 div 改为原生复选框：`input[type=checkbox][name=fvSize]`。
- 外层使用 `label`，加 `:focus-within` 焦点框；事件统一走 `change`，同步 active 状态与 `state`。
- Tab 可依次聚焦形状与尺寸，空格可选中圆形、勾选 512px。

### 标签页预览一致

- 标签页预览由独立 canvas 改为 `<img>`，内容来自同一 `draw()` 生成的 16×16 画布 `toDataURL()`。
- 预览、导出共用同一绘制函数，标签页图像与 16px 导出字节级一致。
- CSS 仍按 16px 显示；高密度屏由系统放大。
- 新增 `#faviconSummary`，实时显示当前文字/形状/背景/尺寸范围，作为可访问的文本结果。

### 附带修正

- `i18n/tools/design.json` 中 `favicon-generator` 的 `h1` 由错误的“生成器”改为“Favicon 生成器”。
- 重写中文 `intro`，避免构建器从“输入文字/emoji（留空生成纯色背景）生成…”截出残句标题；现标题为“Favicon 生成器 - 16–512px 多尺寸网站图标”。
- 部署示例中的站内绝对路径改为 `https://example.com/...`，避免死链门禁把示例资源当真实内链。

## 修改文件

- `tools/design/favicon-generator.html`
- `i18n/tools/design.json`
- `i18n/tools/design-body.json`
- `i18n/tools/content_deepdive.json`
- `i18n/tools/en/design/favicon-generator.json`
- `guides/favicon-generator-guide.html`
- 构建产物：`json/*`、`sitemap*`、`sw.js`、`tools/design/index.html`、`i18n/locale-zh-TW.json`

## 验证结果

- Puppeteer 真机：`16/16` 通过。覆盖尺寸集合、原生单选/复选框、键盘空格选择、清空文字纯背景、重新输入变化、标签页 16px 图像与导出一致、512px 下载文件名 `favicon-512x512.png`、页面与 meta 无“上传图片”、部署示例、无 JS 错误。
- `node scripts/verify_design_calc.js`：`415/415`。
- 英文探针 `design/favicon-generator`：残留 0 页。
- `python3 _test_static.py`：0 失败 / 0 告警。
- `node scripts/check_inline_js_syntax.js`：12019 个内联脚本全部通过。
- `python3 _audit_links.py --check`：0 死链。
- `python3 _audit_assets.py --check`：0 资产死链 / 0 lang 缺失 / 0 重复 id。
- `python3 scripts/audit_zh_data_restore.py`：PASS。
- `node scripts/audit_inline_marker_placement.js`：违规 0 处。

## 备注

- 未运行全量 `run_gates.py`、未 push，按用户偏好等待明确通知。
- `plan/design` 剩余 4 个 Favicon 任务：批量下载一致性、复制 Data URL 失败处理、复杂 Emoji 输入、ICO 宣称，留待后续批次。

## 复核失败（静态证据）

- 尺寸选项：`tools/design/favicon-generator.html` 225–232、394、559–570 行的默认尺寸包含 256，但页面没有对应复选框，无法通过尺寸选择取消该项；可见勾选项与实际导出集合不一致。
- 标签页预览：该文件第 30、410–425、481–485 行虽使用同一 16px 绘图结果，但预览图片固定应用 `border-radius:3px`，方形图标显示时四角被裁剪，视觉效果与导出的方形图标不一致。

- 上传宣称：`tools/design/favicon-generator.html:263,410-439,862-866` 的正文使用场景仍称“从现有 logo 派生图标”，但无图片上传和绘制逻辑，未兑现正文移除由 logo 生成表述的承诺。

以上为静态推导，未进行实测。
