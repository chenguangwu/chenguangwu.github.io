# 2026-12-01 design 第52批（Base64 旧短数据迁移与 SVG BOM · Favicon 非法色值拦截 · 256 尺寸勾选对齐）

## 再次复核失败（2026-12-08）

- Favicon 无效颜色时已清空手动回退框，且 `showDataUrlFallback()` 会检查颜色有效性；但 `copyDataURL()` 的异步失败回调先调用 `legacyCopy(dataUrl)`，后者可能在颜色变无效后仍把旧图复制到剪贴板，只有旧式复制失败才进入受保护的回退框。源码还未对颜色变更后的旧请求做版本校验。
- 建议在异步回调的每个复制/回退出口检查当前状态和请求版本，任何会改变图像的操作都使旧请求失效；回归延迟失败后修改颜色及恢复合法颜色等路径。此次为静态推导，未进行浏览器剪贴板实测；本复合批次其他事项未全面复核。

- 分支：`fix/design-20261201d`；worktree：`/Users/cgw/project/cgw/wt-design`；基线 master `fc9f306909`，HEAD `1344cba257`（第51批收口后）。
- 本批 3 张卡（design 收尾批），取卡依据 `ls plan/design/*.md` 先打印核对，全部来自 `plan/design`。
- 未 push、未合并 master；构建产物（`json/*.json`、`sw.js`、`sitemap*.xml`、`sitemap_lastmod.json`、`zh-tw/`）留未暂存。

## 取卡清单与处置

| # | 卡片 | 工具页 | 处置 |
|---|------|--------|------|
| 1 | Base64转图片-旧短数据迁移与SVG字节序标记 | `tools/design/base64-to-image.html` | 已修复并归档 |
| 2 | Favicon生成器-无效色值仍使用旧颜色导出 | `tools/design/favicon-generator.html` | 已修复并归档 |
| 3 | Favicon生成器-默认256尺寸无勾选项 | `tools/design/favicon-generator.html` | 已修复并归档 |

无退回卡片。

## 1. Base64 转图片：旧短纯 Base64 未脱敏 + 带 BOM 的 SVG 自动识别失败

`tools/design/base64-to-image.html`

- **问题 A（旧历史短数据泄漏）**：`__b64SanitizeLegacy()` 仅当 `b64Input.length>120` 或以 `data:` 开头时才收束为摘要；短于 120 字符的纯 Base64 单像素图不满足两条件，升级后仍原样留在 `tbk_hist_` localStorage，与“历史不保留原图”的承诺不符。
- **根因 A**：脱敏门槛只按长度 / data 前缀区分，未覆盖“所有旧原文”；且已有摘要缺少幂等判据，反复加载存在二次摘要风险。
- **改法 A**：
  - 取出 `__v=d.b64Input`，非字符串 / 空值跳过；以 `/^\[摘要\]/` 前缀判定已有摘要，命中即返回，反复加载不再二次摘要。
  - 其余所有旧原文（短纯 Base64、长纯 Base64、Data URL）一律收束为 `[摘要] <mime 或 图片> · <长度> 字符 · #<指纹>`；`dataUrlOut` 字段照旧删除。
  - **顺带修复一个阻塞性时序缺陷**：`__b64Fingerprint` 原本定义在后一个 `<script>` 块，而脱敏函数在前一块同步调用；新脱敏路径对短记录也会调指纹，此时函数尚未定义，抛 `ReferenceError` 被外层 `try/catch` 吞掉，整段迁移静默不执行。已把 `__b64Fingerprint` 定义上移到 `__b64SanitizeLegacy()` 之前，保证调用时可用。
- **问题 B（SVG BOM 误判）**：`sniffMime()` 用 `atob` 返回的二进制字符串，只尝试剥 Unicode 字符 `\uFEFF`；UTF-8 BOM 的实际字节是 `EF BB BF`，在该字符串中是 `\xEF\xBB\xBF` 三个拉丁字符，并非单个 U+FEFF，剥除失败导致 `<svg` / XML 声明匹配不到开头，带 BOM 的纯 Base64 SVG 在自动模式被判为无法识别。
- **改法 B**：先按字节剥 `\xEF\xBB\xBF`，再剥 `\uFEFF`，之后才走 XML 声明 / 注释 / `<svg` 判定。
- **校验口径**：node 实跑 `sniffMime` 等价实现——纯 SVG / 带 BOM SVG / 带 XML 声明 / 声明+BOM / 带注释 SVG 均识别为 `image/svg+xml`，PNG 签名仍识别为 `image/png`；迁移四类记录（短纯、长纯、Data URL、已有摘要）脱敏正确，二次加载摘要串不变。真机探针复核 BOM SVG 出图、短纯记录脱敏且 `dataUrlOut` 删除、已有摘要保留。

## 2. Favicon 生成器：无效色值静默沿用旧颜色导出

`tools/design/favicon-generator.html`

- **问题**：`syncBg()` / `syncFg()` 仅在文本符合六位 hex 时更新内部颜色；非法或未输完的色值留在输入框，无错误提示，预览与下载仍使用上一次有效颜色，用户以为导出的是刚输入的颜色。
- **根因**：缺少“当前色值是否有效”的状态位；导出出口不校验颜色有效性。
- **改法**：
  - 新增 `FV_HEX6` 正则与 `fvApplyColor(kind, v)`：合法则更新 `state.bgColor/fgColor`、同步原生取色器并清除提示；非法则置 `state.bgValid/fgValid=false`，**状态色保留上一次有效值**，并在对应 `#bgHexErr / #fgHexErr` 内联提示（中英双写，说明已暂保留上次有效颜色）。
  - 原生取色器（`input[type=color]`）回调同步置有效并清除提示。
  - 新增 `fvColorReady()` 守卫；`downloadAll`（ZIP）、`downloadSingle`（单张 256px）、`downloadIco`（ICO）、`copyDataURL`（Data URL）四个出口在生成前先过守卫，非法时 toast 提示并中止，不再沿用旧色导出。
  - 预设条以 silent 回填、不派发 input 事件；`fvAfter()` 改为先经 `fvApplyColor` 从文本框回填并校验两色，保证预设、预览、导出三者一致。
- **校验口径**：桩内用例注入 `#123`（短 hex）⇒ `bgValid=false`、`bgColor` 仍 `#4338CA`、错误提示解除隐藏；恢复 `#ff0000` ⇒ `bgValid=true`、色值更新、提示隐藏；`#zzzzzz` 前景非法 ⇒ `fvColorReady()=false`。真机复核非法色提示文案、守卫 toast、恢复合法后清除。

## 3. Favicon 生成器：默认 256 尺寸无勾选项

`tools/design/favicon-generator.html`

- **问题**：内部初始 `state.sizes` 含 256，但尺寸复选框没有 256 项；初始预览、ZIP、ICO 都带 256px，用户无法在尺寸区取消；即使取消所有可见尺寸，256 仍留在状态中。单独的“下载 256px”按钮不能控制批量列表 / ICO 目录项。
- **改法**：
  - 在 192 与 512 之间补可见的 `256px` 复选框，默认勾选，与默认 `state.sizes=[16,32,48,64,180,192,256]` 一致。
  - 页面初始化时以勾选框为准重建 `state.sizes`（遍历 `input[name=fvSize]`，勾选才入列并排序），控件与批量导出 / ICO 目录项完全对齐，杜绝“界面未勾选但导出含 256”。
- **校验口径**：静态检查锚定 `value="256" checked`、初始化重建 `state.sizes=[]` 与勾选入列语句、默认 sizes 数组；真机复核初始 `sizes=[16,32,48,64,180,192,256]`、256 框勾选，取消勾选后批量集合移除 256。

## 验证结果

- **verify 运行时**：`node scripts/verify_design_calc.js` ⇒ **429/429**（基线 426，本批新增运行时 3 条：FAV 非法背景色保留旧色并提示 / 恢复合法色清除提示 / FAV 非法前景色导出守卫拦截）。
- **verify 静态**：共 **49** 条全绿（基线 44，本批新增 5 条：B64 旧原文脱敏与摘要幂等 / B64 字节级 BOM 剥除 / FAV 非法 hex 状态位与内联提示 / FAV 四出口守卫 / FAV 256 勾选框与初始化对齐）。
- **真机（Puppeteer + 无头 Chrome，端口 8188，非桩）**：**10/10 PASS**。
  - FAV 初始 `sizes=[16,32,48,64,180,192,256]`、256 框勾选；`#123` ⇒ `valid=false / color=#4338CA / 提示可见`；`#ff0000` ⇒ `valid=true / color=#ff0000 / 提示隐藏`；`#zzzzzz` ⇒ `fvColorReady=false`，toast「颜色无效：请先修正背景 / 前景色，导出仍使用上一次有效颜色」；取消 256 勾选后 `sizes=[16,32,48,64,180,192]`；无页面报错。
  - B64 带 BOM 纯 Base64 SVG 自动识别 `image/svg+xml`，出图 Data URL 前缀正确；注入旧历史（短纯 Base64 + `dataUrlOut`、已有摘要）重载后短记录收束为 `[摘要] 图片 · 12 字符 · #4980i0`、`dataUrlOut` 删除、已有摘要 `#abc123` 保留；二次加载摘要串不变；无页面报错。
- **英文态探针**：`--check design/favicon-generator`、`--check design/base64-to-image` 残留均 0 页；`--roundtrip design/favicon-generator` 不一致 0 页。第三层字典 `i18n/tools/en/design/favicon-generator.json` 补 256 芯片 title 译文。
- **轻量门禁**：`python3 _build.py` exit 0，构建后 grep 复查关键串存活（FAV 9 处、B64 4 处）；`_test_static.py` 0 失败 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。

## 未覆盖项

- FAV ZIP / ICO / Data URL 在非法色态下的真实下载产物：真机只断言守卫返回 `false` 与 toast，未触发被拦后的真实 Blob / 打包；合法色态下的 ZIP 条目数、ICO 目录项尺寸沿用既有逻辑，本批未逐文件下载核对二进制。
- B64 迁移在“无填充 / 非标准长度 / URL-safe（`-` `_`）变体”旧记录上的表现：本批缺陷口径是历史脱敏与 BOM 识别；解码校验正则仍只允许标准 `+ /` 与末尾 `=`，URL-safe 变体的解码兼容未在本批扩展。
- 移动端视口与触屏勾选：真机探针为桌面无头 Chrome，未在窄屏 / 触屏复核尺寸芯片换行与色值输入。

## 剩余卡片

`plan/design/` 归档本批 3 张后 **清零**。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

## 再次复核失败（静态源码）

有效颜色下复制 Data URL，若自动和旧式复制均失败，`tools/design/favicon-generator.html:791-797` 会保留可手动复制的旧图数据；随后输入无效颜色，`:512-525,483-508` 未清除此回退框，仍可复制旧颜色图像。剪贴板异步失败回调（`:807-815`）也可能在颜色变无效后迟到显示旧数据。仅作静态推导，未运行页面或测试。

## 修复记录（2026-12-09，第168批）

- `tools/design/favicon-generator.html` 新增 `fvCopySeq` 复制请求代次：`copyDataURL()` 每次发起 `const seq = ++fvCopySeq;`，成功 `done` 与失败 `fallback` 都先校验 `seq === fvCopySeq && state.bgValid && state.fgValid`，颜色变无效或任何 `render()`（文本/形状/字号/尺寸等图像变化）都会使旧请求失效。
- 迟到的剪贴板 Promise 失败回调不再先 `legacyCopy(dataUrl)` 复制旧图，也不会展示旧图 Data URL 回退框。
- `scripts/verify_design_calc.js` 新增 FVCOPY 源码守卫；并修掉该脚本 `fails` 初始化把一条待执行用例当既存失败的 bug，清理 `},,` 空洞。
- 验证：`node scripts/verify_design_calc.js` 535/535，exit 0。原卡 Base64/BOM、无效色值、256 尺寸三项沿用前批修复，本轮未再改动。
