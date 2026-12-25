# design 第48批修复记录

日期：2026-12-01
范围：`plan/design` 5 项（新拟态按钮导出、竞品零分、头像导出格式、Material 键盘与双语、SVG 转 PNG 动态提示与复制回退）

## 1. 新拟态按钮形状导出圆角错误

- 原因：`setShape('button')` 写入 `currentShape='button'`，导出却判断 `'btn'`，分支永不命中。
- 统一为 `'button'`；按钮预览 50px 与导出三套 CSS 均使用同一 `radiusCss`。
- 方形/圆形/按钮三形状分别输出滑块值、`50%`、`50px`，三变体齐全。

## 2. 竞品零分时误判双方胶着

- 竞品总分 `sb <= 0` 时相对差不可定义，`pct=null`，改用百分制绝对分差 ±8 分判定。
- 100 对 0 显示「我方领先（绝对分差）」，0 对 100 显示「我方落后」，0 对 0 显示「分差不足 8 分」；总分差卡片注明「基准为 0，按绝对分差」，结论说明相对差不可定义。
- 非零竞品仍沿用原来的 ±8% 相对口径。

## 3. 头像生成器导出格式与介绍不符

- 选择“明确能力边界”方案：不新增 SVG 导出，统一声明只支持 PNG 下载与 Base64 Data URL 复制。
- SEO/OG/Twitter/JSON-LD、公式说明、i18n 简介、正文首段全部删除“PNG 或 SVG”和“一键生成 CSS 代码”。
- 深读场景中“复制 CSS 代码”“快速生成 CSS 效果代码”改为复制 Base64 Data URL / 按种子稳定复现。
- 下载按钮保持 PNG，复制按钮保持 Base64，不再暗示 SVG 或 CSS 输出。

## 4. Material 色板色块和详情缺少键盘支持

- 190 个色阶由普通 `div` 改为原生 `<button type="button">`，保留背景/文字色，增加 `aria-label`（色系+色阶+HEX）、`aria-haspopup="dialog"` 与 `:focus-visible` 轮廓。
- 详情容器补 `role="dialog" aria-modal="true" aria-labelledby`；打开后聚焦关闭按钮，Escape 关闭并回焦触发色块；Tab 在详情内焦点圈闭。
- 详情色系/色阶/复制/亮度/推荐文字色/标题全部按语言动态输出；复制成功与失败提示中英双语。
- 剪贴板失败时插入只读 textarea，自动选中文本并提示 Ctrl/Cmd+C 手动复制，不再只弹失败。

## 5. SVG 转 PNG 英文动态提示和复制回退

- 新增 `__stpEn/__stpT`，语法解析失败、资源移除 toast、加载失败、转换异常、绘制尺寸、倍率无效、空数据等动态文案均按语言输出。
- 语法失败在英文态显示 `⚠ SVG syntax error`，不再混入中文。
- 复制 Base64 失败时不再提示“右键图片手动复制”，改为在预览下方插入只读 textarea 并选中 Data URL 文本，提示这是文本复制、不是复制图片。
- 正常复制成功文案改为“已复制 Base64 文本”。

## 验证

- 真机 Puppeteer `/tmp/check_batch48.js`：15/15（按钮三套 50px、竞品零分三态、头像无 SVG/CSS、Material 按钮/焦点/Escape/英文/回退、SVG 文本回退与英文提示）。
- `node scripts/verify_design_calc.js`：418/418（新拟态旧 `btn` 用例改为 `button`）。
- `node scripts/check_inline_js_syntax.js`：12020 全过。
- `python3 _test_static.py`：0 失败。
- `python3 _audit_links.py --check`：0 死链。
- `python3 _audit_assets.py --check`：PASS。
- `python3 scripts/audit_zh_data_restore.py`：PASS。
- `node scripts/audit_inline_marker_placement.js`：PASS。
- `node scripts/_en_i18n_probe.mjs --check` 5 页：0 残留。

## 变更文件

- `tools/design/neomorphism-generator.html`
- `tools/design/analysis-64.html`
- `tools/design/avatar-generator.html`
- `tools/design/material-color.html`
- `tools/design/svg-to-png.html`
- `scripts/verify_design_calc.js`
- `i18n/tools/design.json`
- `i18n/tools/en/design/avatar-generator.json`
- `i18n/tools/en/design/material-color.json`
- 构建产物

## 复核失败（静态复核）

- 头像导出格式：`tools/design/avatar-generator.html:68` 的英文 `desc-en` 仍声称可下载 PNG 或 SVG，而 `:388-399` 仅生成 PNG Data URL、下载 PNG 和复制 Base64；`js/i18n.js:1053-1067、1089-1101` 在英文状态将该描述同步到 SEO 的 `description` 及 OG、Twitter 描述，与本卡第 3 节的统一口径记录不符。
- Material 键盘：`tools/design/material-color.html:39-40、277-281、422-426` 显示关闭面板只是移出屏幕并移除 `show`，内部按钮仍可被 Tab 聚焦；`:442-450` 将复制回退 textarea 插入 `body` 并聚焦，而 `:429-439` 的 Tab 圈闭仅处理面板打开时内部首尾焦点，关闭态不处理，焦点位于面板外时也不会拉回。因此键盘焦点可能落在不可见面板或脱离打开的模态面板，与本卡第 4 节的焦点圈闭记录不完全相符。
- 本次仅针对上述两项进行静态复核，未实测；本卡其余事项未在此次复核中判定。

---

## 修复记录（2026-12-02）

### 复核失败点 1：avatar 英文 desc-en 残留 PNG/SVG 宣称（已修）

- **原问题**：`avatar-generator.html:68` 的 `meta[name=desc-en]` 仍写 “download PNG or SVG”；`js/i18n.js` 在英文态会把该描述同步进 SEO `description`、OG 与 Twitter 描述，而页面实际只生成 PNG Data URL、下载 PNG、复制 Base64，能力口径不一致。
- **核验依据**：页面 `:388-399` 导出链路仅 PNG（`canvas.toDataURL('image/png')`）+ Base64 复制；中文 meta/正文此前已改为 PNG + Base64 Data URL，残留只在英文描述层。
- **修复位点**：
  1. `tools/design/avatar-generator.html:68` `desc-en` 改为 “download PNG or copy a Base64 data URL”。
  2. 数据源 `i18n/tools/design-body.json`（`avatar-generator` 的 `intro` 与 `en.intro`）、`i18n/tools/design.json`（`en-US.intro`）同步去掉 “PNG or SVG”，改为 PNG 下载 + Base64 Data URL 复制口径。
  3. 第三层英文映射 `i18n/tools/en/design/avatar-generator.json`：旧「导出 PNG 或 SVG」键替换为新简体原文并补译文。
- **验证证据**：`python3 _build.py` 重建后 grep `PNG or SVG` / `PNG 或 SVG` 0 命中；新 Base64 口径串存活；新增源码探针 `AVTDESC OK`。

### 复核失败点 2：material-color 关闭态焦点未收、回退文本框脱出圈闭（已修）

- **原问题**：
  1. 关闭详情面板只靠 `right:-360px` 移出屏幕 + 移除 `show`，面板内部按钮仍在 Tab 序中，键盘焦点可落到不可见面板。
  2. 复制失败回退 textarea 挂在 `body` 下并聚焦；Tab 圈闭只统计面板内部首尾焦点，回退框不在圈闭内，焦点可脱出模态；关闭面板时也未清理回退框。
- **修复位点**：
  1. CSS：`.detail-box` 与 `.detail-overlay` 默认 `visibility:hidden`，`.show` 时 `visibility:visible`（visibility 隐藏会把后代移出 Tab 序，off-screen 定位不会）；过渡补 `visibility`。
  2. JS `closeDetail()`：关闭时移除 `#mcCopyFallback` 回退文本框，再回焦触发色块。
  3. JS Tab 圈闭：模态打开时若存在回退文本框，将其并入焦点列表参与首尾循环，避免焦点脱出面板。
- **验证证据**：新增源码探针 `MATKB OK`（CSS 两条 `visibility:hidden` + 关闭清回退框 + 圈闭纳入回退框三项联合断言）；`node scripts/verify_design_calc.js` 全绿。

### 本卡其余子项复核结论（当前源码核验，未改码）

- **#1 新拟态按钮圆角**：不在本次复核失败清单内，未展开改动。
- **#2 竞品零分基准**：不在本次复核失败清单内，未展开改动。
- **#5 SVG 转 PNG 动态提示/复制回退**：不在本次复核失败清单内，未展开改动。

### 剩余限制

- 探针为源码位点断言，未在真机键盘上走查 Tab/Escape 与回退框焦点循环。
- `visibility:hidden` 过渡在部分浏览器对隐藏态子元素的焦点移除即时生效，可见性过渡仅影响视觉。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

## 再次复核失败依据（静态）

- `tools/design/material-color.html:422-427` 关闭详情时只移除当时已存在的回退框；`:456-460` 的剪贴板异步拒绝回调没有检查面板是否仍打开，`:446-454` 会在 body 新建并聚焦回退框。点击复制后、Promise 拒绝前关闭详情，拒绝回调仍会重新显示回退框并夺走返回触发色块的焦点，违反关闭时清理回退框和回焦的修复说明。
- 以上为异步时序的静态推导，未运行浏览器。


<!-- 第156批复核确认（2026-12-25） -->
## 第156批复核确认（2026-12-25，主 Agent 单线）

- 静态复核当前源码：material-color.html copyText() 以 __mcDetailToken 与面板 show 状态双重校验，面板关闭或切换后迟到剪贴板失败不再挂回退框或抢焦点。
- 本批复核：`node scripts/verify_design_calc.js` 591/591 通过，`node scripts/check_inline_js_syntax.js` 通过，构建成功。
- 限制：未运行真实浏览器交互回归；本卡移入 plan/已修复/design 等待独立复核。
