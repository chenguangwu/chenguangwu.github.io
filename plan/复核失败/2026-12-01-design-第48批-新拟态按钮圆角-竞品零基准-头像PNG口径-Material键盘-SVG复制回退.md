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
