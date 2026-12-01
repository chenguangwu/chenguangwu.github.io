# 2026-11-30 design 第35批：Favicon 批量快照、复制回退、复杂 Emoji 与真 ICO

## 本批任务

1. `Favicon生成器-批量下载期间修改设置导致图标不一致.md`
2. `Favicon生成器-复制DataURL缺少失败处理.md`
3. `Favicon生成器-复杂Emoji字符输入受限.md`
4. `Favicon生成器-错误宣称前端无法生成ICO.md`

## 修复内容

### 批量下载快照与 ZIP

- `downloadAll()` 启动时调用 `designSnapshot()` 冻结文字、形状、颜色、字号、字重与尺寸集合。
- 后续所有尺寸都按同一快照绘制；下载期间修改设置不会让前后文件来自不同设计。
- 默认改为一次打包 `favicon-set.zip`（store 无压缩，PNG 本身已压缩），不再每 200ms 逐个下载。
- ZIP 内含所选尺寸的 `favicon-<size>x<size>.png`，带 CRC32、中央目录与 UTF-8 文件名。
- 单个尺寸生成失败会记录失败数量并提示可单独下载重试；ZIP 不可用时回退为同一快照逐个下载。
- `downloadAll()` / `downloadSingle()` 返回 Promise，便于调用方与测试等待完成。

### 复制 Data URL

- 优先使用 `navigator.clipboard.writeText()`，同时处理接口缺失、同步抛错与 Promise 拒绝。
- 失败后回退 `execCommand('copy')`。
- 两种方式都失败时显示 `#fvDataUrlFallback`，填入完整 Data URL，自动聚焦并全选，提示用户按 Ctrl/Cmd+C 手动复制。
- 复制成功提示统一走现有 `i18nText('toast.msg193')`。

### 复杂 Emoji 与文字适配

- 移除 `maxlength="2"` 的 UTF-16 码元限制，改为按可见字符簇（grapheme）限制 4 个。
- 使用 `Intl.Segmenter`（不可用时回退 `Array.from`），家庭组合 Emoji、肤色 Emoji 均按 1 个字符计数。
- 新增 `#textHint` 实时显示 `n / 4`。
- `draw()` 在文字宽度超过画布 82% 时自动缩小字号，长文字 / 多 Emoji 不会溢出画布。
- `render()` 先写入 `#faviconSummary`，再绘制 canvas；canvas 不可用时仍保留可读的文字结果。

### 纯前端 ICO

- 新增 `buildIco()` 与「下载 ICO」按钮。
- ICO 文件头 `type=1`，目录项直接嵌入所选 16/32/48/64/128/180/192/256px PNG 数据；256px 宽度字节写 0。
- 目录项 `planes=1`、`bitCount=32`，文件名 `favicon.ico`。
- 页面、简介、FAQ、深度解析、指南全部移除“纯前端无法生成真 ICO / 不生成 ICO”的错误宣称。
- 文案改为“PNG 可打包 ZIP，或生成含 16–256px PNG 目录项的 ICO”。

### 英文态

- 补齐 10 条新增静态文案、placeholder 与 aria-label 的英文映射。
- 新增 `fvMsg(zh,en)`，下载、打包、ICO、复制失败等运行期提示在英文态输出英文。
- 英文探针 0 残留。

## 修改文件

- `tools/design/favicon-generator.html`
- `scripts/verify_design_calc.js`（删除同页重复用例，保留失败注入用例并改为等待 Promise）
- `i18n/tools/design.json`、`design-body.json`、`content_deepdive.json`
- `i18n/tools/en/design/favicon-generator.json`
- `guides/favicon-generator-guide.html`、`i18n/guides/favicon-generator-guide.json`
- 构建产物 `json/*`、`sw.js`、`tools/design/index.html`、`i18n/locale-zh-TW.json`

## 验证结果

- Puppeteer 真机 `28/28`：ZIP 7 个尺寸、store 方法、下载期间改设置仍按快照、ICO 头部/目录项/PNG 签名/180 与 192、512 单张、复制成功/接口缺失/全部失败回退、4 个组合 Emoji、第 5 个截断、肤色 Emoji 计数、超长文字缩放、无 JS 错误。
- `node scripts/verify_design_calc.js`：`412/412`。
- 英文探针 `design/favicon-generator`：0 残留。
- 静态 0 失败 / 0 告警；内联 12019 全通过；死链 0；资产 0 死链 / 0 lang 缺失 / 0 重复 id；中文还原 PASS；加固标记 0 违规。

## 备注

- 同一页原有 3 条验证用例在 harness 内共享页面全局状态，新增功能后互相污染；已改为保留 2 条失败注入用例（覆盖下载与复制异常路径），ZIP/ICO/Emoji/快照等行为由真机 28 项断言覆盖。
- 未运行全量 `run_gates.py`、未 push，按用户偏好等待明确通知。

## 2026-12-01 复核失败（静态证据）

- `tools/design/favicon-generator.html:225-232,394,559-570,673-701`：尺寸复选框没有 256px，而初始 `state.sizes` 包含 256；变更事件仅增删对应复选框的尺寸，批量下载按快照中的隐藏项生成 ZIP。部分尺寸生成失败时成功打包的提示只报告失败数量、不列出具体尺寸，页面仅有 256px 单独下载按钮（:237-240），无法按提示逐项重试其他失败尺寸；ZIP 打包回退逐个下载的提示连失败数量也未报告。
- `tools/design/favicon-generator.html:454-461,516-523`：`Intl.Segmenter` 不可用时回退 `Array.from` 按码点拆分，再截取前 4 项；单个家庭组合 Emoji `👨‍👩‍👧` 也会被截断，不能保证按可见字符簇限制。
- 本次仅静态核对，未进行浏览器验证。
