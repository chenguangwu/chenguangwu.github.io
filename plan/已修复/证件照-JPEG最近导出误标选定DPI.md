# 证件照：JPEG 最近导出误标选定 DPI

- **路径**：`tools/image/id-photo-crop.html`
- **实际运行复现**：Chrome，375×812 视口，上传图片，选择 JPEG、DPI 300，下载当前规格。页面一处说明“JPEG 不写 DPI”，但“最近导出”显示 `id-photo.jpg · … · JPEG · 300 DPI`；实际下载文件为 295×413，JFIF 的密度单位为 0（无物理单位），macOS `sips` 按 72 DPI 读取。不同软件对无单位密度的处理可能不同，不能据此称文件带有 300 DPI。
- **源码原因**：JPEG 直接通过 Canvas 编码，不按选择值写入 DPI；成功后 `lastExport.dpi` 无条件保存选定值，`render()` 又将其作为导出文件的 DPI 展示。多规格 ZIP 清单已有 `dpiWritten` 字段，其他展示仍需核查。
- **建议方案**：如果维持 JPEG 不写密度，最近导出明确标注“选定参考 DPI 300；JPEG 文件未写入 DPI”，打印尺寸标为按参考 DPI 推算；若实现 JPEG 元数据写入，则需在实际字节中正确写入并重新验证，不能只改显示。PNG 信息保持按实际写入密度报告，ZIP 清单和三语言同步。
- **建议验证**：分别以 72、300、600 DPI 导出 PNG 和 JPEG，使用独立解析器检查单位和密度、页面文案以及 ZIP 清单；在常见查看／打印软件核验显示差异，并验证语言切换。

## 修复记录（2026-12-03，p17 常规桶）

### 原问题
JPEG 经 Canvas 编码不写 DPI 元数据：lastExport.dpi 对 jpeg 记 null，最近导出行不再显示 300 DPI；PNG 仍按选定值记录展示。

### 修复位点
本批已在对应工具源码位点修复（详见提交 diff）。

### 验证证据
`node scripts/verify_image_calc.js` 全绿：fire-rescue 58/58、image 52/52，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖边界以真机复测为准。
