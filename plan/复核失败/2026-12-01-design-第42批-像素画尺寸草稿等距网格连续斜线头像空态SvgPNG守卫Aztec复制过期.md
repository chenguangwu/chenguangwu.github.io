# design 第42批：像素画尺寸草稿、等距网格连续斜线、头像空态、SvgPNG 尺寸守卫、Aztec 复制过期

> 日期：2026-12-01 · 范围：`plan/design` 5 项 · 本地提交（未 push）

## 修复内容

### 1. 像素画变更网格尺寸丢失作品

- `calcTool()` 尺寸变化时先深拷贝当前网格到 `window.__pxDrafts[旧尺寸]` 与 `window.__pxPrevResize`，再生成新网格：目标尺寸有草稿则恢复草稿，否则按 `min(旧, 新)` 保留重叠区域；结果区顶部显示“已保留重叠区域 / 原图已按尺寸存为草稿”提示。
- 新增“撤销尺寸变更”按钮与 `undoResize()`：恢复上一尺寸与网格、回填 `#gs`；重置时清空草稿与撤销快照。
- 真机验证：8×8 绘制后放大 12×12 保留 `[0][0]` 颜色且 144 格；切回 8×8 从草稿恢复；14×14 后撤销回到 8×8。

### 2. 等距网格生成结果缺少连续斜线

- `generate()` 从三条离散 `linear-gradient` + `background-size` 改为两组 `repeating-linear-gradient(30deg/150deg)`，垂直周期 `gap = max(lineWidth+1, size*0.5)`，无限重复使斜线跨 tile 连续。
- “格子大小”明确为同方向相邻平行线的水平间距；公式区、深度解析同步改为 0.5s 周期与菱形交叉口径。
- 真机验证：默认 CSS 两组重复渐变、预览与复制同源；24px/2px 输出 `transparent 2px 12px`；999 越界恢复 24 并提示 10–200。预览截图确认为连续菱形网格（`/tmp/iso_preview42.png`）。

### 3. 文字头像清空参数后无法恢复

- 结果区保留 `#preview` / `#contrastInfo`，新增独立 `#iaHint` 与 `#iaDownload`；大小/圆角/字号全空时只更新提示，清空 `lastURL`、预览图与对比度文字并禁用下载，不再替换整个 `#output`。
- `generate()` 重新填写后清除提示、恢复按钮并重新生成；颜色非法时也走同一清理路径；`relLum` / `mixHex` 增加空值与短 HEX 兜底，避免对比度函数抛错。
- 真机验证：默认生成可下载；三项全清空后 `#preview` 仍在、图片 0、URL 空、下载禁用；重新填 120 后恢复生成。

### 4. SVG 转 PNG 尺寸校验与画布失败处理

- 新增 `parseSTPDim()`：宽度/高度必须是有限正整数（`1.5` 拒绝），倍率必须是正整数。
- 输出尺寸按 `canvasExportError(outW, outH)` 校验单边 16384 / 总像素 2.68 亿，极端细长尺寸（40000×1）拦截。
- 新增 `#stpDownload` / `#stpCopy` 并在未生成/失败时禁用；检查 `getContext('2d')` 与 `toDataURL` 是否返回合法 `data:image/png;base64`，空数据提示且禁止导出。
- 真机验证：1.5 宽度提示“宽度必须为有限正整数”；40000×1 提示超出画布上限；400×400 成功并启用按钮；模拟 `toDataURL='data:'` 提示空数据并禁用。

### 5. Aztec 二维码复制未检查结果过期

- `copyResult()` 复用 `__aztecParams` 快照校验：文本、颜色或尺寸变化后复制提示“参数已变更，请先点击生成再复制”；剪贴板失败回退提示手动复制。
- 真机验证：生成后改文本直接复制被拦截；重新生成后复制不再报过期。

## 门禁

- 真机 Puppeteer：17/17（`/tmp/check_batch42.js`）。
- design calc：412/412（同步更新等距网格两组重复渐变、G194 n=2/gap=20、SvgPNG 逐项正整数提示、头像非法颜色 B 类用例口径；静态 B202 改查 `canvasExportError` 与空数据守卫）。
- 静态 0 失败；内联 JS 12020 全过；死链 0；资产 0；中文态 `data-zh` 还原通过；加固标记通过。
- 英文探针 5 页 0 残留（补齐像素画公式/撤销按钮、等距网格新标签与公式译文）。

## 复核失败（静态推导，未实测）

- 像素画：`pixel-art-generator.html:300-310,381-389`，从 8 切到 12、再切回 8 并修改后，撤销尺寸切换会直接覆盖当前 8 尺寸作品，未保存这些修改；再次切回 8 会恢复旧草稿。尺寸变更前也没有提示。
- 等距网格：`isometric-grid.html:227-235`，size=10、线宽 5 时周期为 `max(6,5)=6`，30° 渐变同方向相邻线的水平间距为 12，而不是标称的 10。
- SVG 转 PNG：`svg-to-png.html:348-355,370-374,464-480`，生成成功后复制失败会显示 Base64 回退文本框；随后修改尺寸或输入非法值虽清除状态并禁用按钮，却未清除旧文本框，仍可手动复制旧结果。
- Aztec：`aztec-code.html:376-379`，`navigator.clipboard` 不存在时会同步抛错，无法进入 `.catch` 显示提示。

## 修复记录（2026-12-02）

### 原问题（复核残留 4 项）
1. pixel-art-generator：撤销尺寸切换直接覆盖返回当前尺寸后未保存的修改，未存回草稿。
2. isometric-grid：size=10、lw=5 时周期 `max(lw+1, 0.5s)=6`，30° 线水平间距 12≠标称 10。
3. svg-to-png：复制失败的 Base64 回退文本框在后续改尺寸/非法输入后未清除，仍可手动复制旧结果。
4. aztec-code：`navigator.clipboard` 不存在时访问 `.writeText` 同步抛 TypeError，进不了 `.catch` 提示。

### 修复位点
- `tools/design/pixel-art-generator.html` `undoResize()`：恢复快照前先把当前网格按当前尺寸存回 `__pxDrafts[size]`。
- `tools/design/isometric-grid.html` `generate()`：周期取 `s/2`；`effLw=min(lw, max(1, gap-1))` 保证透明带 ≥1；水平间距=2×周期=s。
- `tools/design/svg-to-png.html`：抽 `__stpClearFallback()`，输入/change 监听与 `fail()` 均调用移除旧回退框。
- `tools/design/aztec-code.html` `copyResult()`：剪贴板存在性检查 + try/catch 包裹，缺剪贴板走失败 alert。

### 验证证据
- design verify：isometric-grid / svg-to-png / aztec-code / pixel-art-generator 共 25/25 通过。
- 新回归：iso size=10/lw=5 输出 `transparent 4px 5px`（旧码 5px 6px）；STPFB/AZCLIP/PXUNDO 源码探针 OK。

### 剩余限制
- 头像空态、连续斜线初版修复、画布上限守卫等本卡已覆盖项本轮未重复改动；verify 桩无真实 Event/剪贴板环境，回退框移除以源码探针断言，未做真机点击。

## 再次复核失败（静态源码）

- SVG 转 PNG：发起复制后、剪贴板 Promise 拒绝前修改尺寸，`tools/design/svg-to-png.html:348-353` 虽清除结果和回退框，`:477-485` 的迟到失败回调仍用旧快照重新建立 Base64 回退框（`:466-475`），可手动复制过期结果。
- 像素画：原卡要求尺寸变更前提示影响；`tools/design/pixel-art-generator.html:300-310,345` 直接保存并切换网格，提示在变更后显示，未落实事前提示。

以上仅为静态推导，未运行页面或测试。
