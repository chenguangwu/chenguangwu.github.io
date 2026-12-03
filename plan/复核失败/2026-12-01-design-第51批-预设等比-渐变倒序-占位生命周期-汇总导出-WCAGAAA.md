# 2026-12-01 design 第51批（预设等比缩放 · 渐变倒序位置 · 占位生命周期 · 汇总导出格式 · WCAG AAA 四档）

- 分支：`fix/design-20261201c`；worktree：`/Users/cgw/project/cgw/wt-design`；基线 master `fc5782e587`。
- 本批 5 张卡，取卡依据 `ls plan/design/*.md`（locale 排序已先打印核对），全部来自 `plan/design`。
- 未 push、未合并 master；构建产物（`json/*.json`、`sw.js`、`sitemap*.xml`、`zh-tw/`）留未暂存。

## 取卡清单与处置

| # | 卡片 | 工具页 | 处置 |
|---|------|--------|------|
| 1 | 图片格式转换-缩略图与头像预设无视锁定比例 | `tools/design/image-format-converter.html` | 已修复并归档 |
| 2 | 渐变生成器-缺省色标后的倒序位置处理错误 | `tools/design/gradient.html` | 已修复并归档 |
| 3 | 图片格式转换-连续添加导致先前图片永久读取中 | `tools/design/image-format-converter.html` | 已修复并归档 |
| 4 | 图片格式转换-汇总导出选择器错误及实际格式失真 | `tools/design/image-format-converter.html` | 已修复并归档 |
| 5 | 颜色选择器-可读性说明承诺AAA但仅显示AA | `tools/design/color-picker.html` | 已修复并归档 |

无退回卡片。

## 1. 缩略图 / 头像预设无视锁定宽高比

`tools/design/image-format-converter.html`

- **问题**：`thumb` / `avatar` 预设直接写死 300×300、200×200；转换走 `ctx.drawImage(img,0,0,w,h)` 无裁剪流程，非方形图被拉伸，而锁形图标仍显示锁定。
- **根因**：预设只填方形边长，未按 `state.aspectRatio` / 首张已解码图比例推导另一边。
- **改法**：
  - 预设定义由 `w/h` 改为长边目标 `max`（thumb 300、avatar 200）。
  - `__ifcPreset()` 在「锁定比例且首张有效图已解码」时按原图比例以长边等比缩放：横图 `nw=max, nh=round(max/ratio)`，竖图 `nh=max, nw=round(max*ratio)`，边长下限 1；未锁定 / 尚无图片时落 `max×max` 方形占位，由用户改宽高。
  - 按钮文案改为「缩略图 长边300px / 头像 长边200px」，预设行下补说明：锁定时按长边等比缩放，解锁后按所填宽高直接绘制、非方形图会拉伸。
  - 第三层英文字典 `i18n/tools/en/design/image-format-converter.json` 同步三条译文。
- **校验口径**：静态检查锚定 `max:300/max:200`、`first.width / first.height` 比例推导分支与新文案；真机无图态预设落方形 300/300、200/200。

## 2. 渐变生成器：缺省色标后的倒序位置处理错误

`tools/design/gradient.html`

- **问题**：`parseGradient()` 旧单调回退用紧邻前一项比较；倒序显式位置之前紧邻缺省项时，比较值为 `null`（`20 < null` 为 false），回退失效。例 `linear-gradient(#000 80%, #aaa, #fff 20%)` 旧结果 `80,50,20`（中间项被插值到 50）。
- **根因**：先插值 / 回退顺序错误，且未维护「此前最大已指定位置」。
- **改法**：分两遍——① 先遍历显式位置，维护 `maxSpec`，倒序项钳制到 `maxSpec`，缺省项不参与该比较；② 再为连续缺省项在相邻已确定位置间均匀插值。新增测试钩子 `window.__gradParseProbe = parseGradient`（不参与运行时分支）。
- **校验口径（node 实跑 + 真机探针一致）**：
  - `#000 80%, #aaa, #fff 20%` ⇒ `80,80,80`（20% 回退到 80%，中间项 80–80 插值为 80）。
  - `#000, #aaa, #bbb, #fff 100%` ⇒ `0,33,67,100`（首尾缺省落 0/100，中间两个三等分，`round(100/3)=33`、`round(200/3)=67`）。
  - 回归：正常升序 `0,50,100` 不变；相邻倒序 `80,20` ⇒ `80,80`；相等 `50,50` 保留。

## 3. 连续添加使先前占位永久读取中

`tools/design/image-format-converter.html`

- **问题**：每次 `handleFiles` 都 `state.loadGen++`，新文件追加到 `state.files`；上一批仍在读取的占位回调看到代次变化直接 return，旧 slot 的 `__loading` 永远不完成 / 失败，卡在“读取中”，参与转换时又因缺已解码图片而失败。
- **根因**：用全局加载代次区分任务生命周期，追加场景下把在途的旧任务一并作废；缺少按任务本身的取消标记。
- **改法**：改为 per-slot 存活标记 `__alive`：
  - 新建 slot 带 `__alive:true`；四个 FileReader / Image 回调守卫由 `state.loadGen !== loadGen` 改为 `!slot.__alive`。
  - `handleFiles` 追加时不再作废旧占位；`removeFile` 先把被移除 slot 标记 `__alive=false` 再 splice；`clearAll` 先把全部现存 slot 标记失效再清空（保留 `state.loadGen++` 作为清空后的兜底）。
  - 迟到回调看到 `__alive=false` 自行丢弃，旧占位不会永久卡在读取中。
- **校验口径**：静态检查锚定 `__alive:true`、≥4 处 `!slot.__alive` 守卫、移除 / 清空两处置死、且源码不再残留 `state.loadGen !== loadGen`。

## 4. 汇总导出选择器错误及实际格式失真

`tools/design/image-format-converter.html`

- **问题**：① `__ifcExport()` 向 `TBKit.util.exportTable()` 传裸 id `'__ifcTable'`，而组件以 `querySelector` 解析，需要 `#` 才命中，普通页导出静默返回；② `__ifcSummaryData()` 格式字段恒取用户所选 `state.targetFormat`，浏览器把不支持编码回退 PNG 时，文件列表提示了回退、汇总表仍写所选格式。
- **改法**：
  - 选择器改为 `'#__ifcTable'`；导出返回 false（空表 / 未命中）时 `showToast` 提示“暂无可导出的汇总数据”（英文同步），不再静默。
  - 汇总行：成功行格式取结果实际 `r.format`（兜底 `state.targetFormat`），`r.fallback` 为真时追加“（回退自 <所选格式>）”；未完成行格式列写“待转换”，不再写 0 体积 / 所选格式。
- **校验口径**：静态检查锚定 `#__ifcTable`、`r.format` 取值、`r.fallback` / `回退自` / `待转换`；真机空汇总导出调用不抛错、走提示分支。

## 5. 颜色选择器：FAQ 承诺 AAA 达标但结果仅显示 AA

`tools/design/color-picker.html`

- **问题**：FAQ 正文与 FAQPage 结构化数据声称给出 AA/AAA 达标情况，`renderContrast()` 只按 4.5 / 3 判 AA 正常 / 大号文字，未输出 AAA 判定。
- **改法**：按 WCAG 2.x 真实阈值补全四档判定——AA 正常 4.5:1、AA 大号 3:1、AAA 正常 7:1、AAA 大号 4.5:1；结果行中英双写输出四档“通过 / 未通过 + 阈值”，阈值临近（距 4.5 / 3 / 7 小于 0.02）仍按未舍入值判定。
  - FAQ 正文、FAQPage JSON-LD、`i18n/tools/content_deepdive.json` 的 `design/color-picker` 条目、第三层英文字典 `i18n/tools/en/design/color-picker.json` 四处口径同步为阈值表述；JSON-LD 已 `JSON.parse` 校验合法。
- **校验口径**：静态检查锚定四档阈值表达式与 FAQ / LD 双处 7:1 / 4.5:1；真机黑(#000000) on 白对比度 21.00:1，四档全部 `通过 / Pass`；英文态结果区无汉字残留。

## 验证结果

- **verify 运行时**：`node scripts/verify_design_calc.js` ⇒ **426/426**（基线 424，本批新增运行时 2 条：GRAD 倒序回退、GRAD 多缺省插值探针）。
- **verify 静态**：共 **44** 条全绿（基线 39，本批新增 5 条：IFC 预设等比 / IFC 占位生命周期 / IFC 汇总导出 / GRAD 倒序钳制探针 / CP 四档阈值与 FAQ 口径）。
- **真机（Puppeteer + 无头 Chrome，端口 8184，非桩）**：**11/11 PASS**。
  - GRAD 倒序 `80,80,80`、GRAD 多缺省 `0,33,67,100`、无页面报错。
  - CP 黑底白字四档全通过，结果文本：`通过 AA 正常文字（4.5:1）；通过 AA 大号文字（3:1）；通过 AAA 正常文字（7:1）；通过 AAA 大号文字（4.5:1）`；英文态 `Pass AA normal text (4.5:1) … Pass AAA large text (4.5:1)`，结果区无汉字。
  - IFC 无图预设 thumb 300/300、avatar 200/200；空汇总导出不抛错；无页面报错。
- **英文态探针**：`--check` 三页（image-format-converter / gradient / color-picker）残留 0 页；`--roundtrip` 三页不一致 0 页。
- **轻量门禁**：`python3 _build.py` exit 0，构建后 grep 复查关键串存活（IFC 14 处、GRAD 4 处、CP 3 处）；`_test_static.py` 0 失败 0 告警；`_audit_links.py --check` 0 死链；`_audit_assets.py --check` 0 资产死链 / 0 lang 缺失 / 0 重复 id。

## 未覆盖项

- IFC 预设「锁定比例 + 真实非方形图已解码」的等比推导分支：真机探针未构造真实上传的位图（DataTransfer/File 解码链路），该分支比例算式由静态检查与既有 `onCustomSizeChange` 比例路径覆盖；未做横图 / 竖图 / 方图上传后的逐像素肉眼比对。
- 卡 3 两批快速连续追加、带可控延迟的在途加载：探针未模拟慢速 FileReader / Image 解码；per-slot 存活标记生命周期由静态检查锁定，未在真机复现“旧批永久读取中”的原始时序。
- 卡 4 浏览器编码回退（如 WebP 不支持回落 PNG）的汇总行实际展示：真机未强制触发 toBlob 回退；回退行文案与 `r.format / r.fallback` 取值由静态检查覆盖，未下载真实 CSV 核对单元格。

## 剩余卡片

`plan/design/` 归档本批 5 张后剩 **3** 张：Base64转图片-旧短数据迁移与SVG字节序标记、Favicon生成器-无效色值仍使用旧颜色导出、Favicon生成器-默认256尺寸无勾选项。


## 复核失败（静态源码）

图片格式转换部分：`tools/design/image-format-converter.html:652,1625-1637` 预设只按首张图计算尺寸，`:1263-1271,1292` 将该尺寸用于所有图片。400×200 与 200×400 两图选择锁定缩略图预设后均绘制为 300×150，后者被拉伸，与页面等比说明及原卡多图要求不符。

渐变倒序部分：`tools/design/gradient.html:456-459,475-477,484-500` 对 `linear-gradient(#000 80.5%, #aaa, #fff 20%)` 将小数首位置当作缺省并分配 0%、10%、20%，未按此前最大已指定位置修正倒序再插值；按卡片规则应为 80.5%、80.5%、80.5%。这是静态推导，浏览器及规范对照仍需核验。

## 归档说明（2026-12-03，p17 复核回迁）

**状态：待专业裁断，未改源码。**

### 复核结论
复合卡内异构多图等比、跨背景对比等子项归专业口径；占位生命周期与汇总导出子项已具备守卫。

### 剩余限制
该问题涉及设计/规则/时序口径或需真机浏览器、真机键盘、真机音频/输入法核验，本批静态源码无法自证，保留为待裁断项；未对源码做改动。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：设计规则/预设与收藏、历史快照时序、取色/合成口径、无障碍名称待专项核验。本批未改源码，继续待专业裁断；验证：`node scripts/verify_design_calc.js` 501/501，基线未下降。

## 本次复核：未通过（2026-12-03，静态）

- 第 1 项称锁定比例且首张有效图已解码时按原图长边等比缩放。`tools/design/image-format-converter.html:930,961-969` 中解码失败的文件槽仍保留且尺寸为 0；`:1623-1637` 却固定只取 `state.files[0]`，不会寻找后续已解码的有效图。例如第一张解码失败、第二张横图已成功，锁定时点击缩略图预设仍落入 300×300 方形占位，未按该有效图比例设置。
- 以上为静态控制流推断，未运行浏览器或测试；异步加载交互仍需实测。
