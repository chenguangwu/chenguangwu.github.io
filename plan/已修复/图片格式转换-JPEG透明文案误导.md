# 复核未通过：动画输入提示未覆盖 WebP

- 原记录：`plan/已修复/图片格式转换-JPEG透明文案误导.md`
- 工具：`tools/design/image-format-converter.html`
- 复核方式：静态审查，未经浏览器实测。

第 555–556 行允许 WebP 输入，第 1267–1303 行通过单张 Canvas 绘制和编码；但第 547、555 行的单帧导出提示仅提及 GIF。上传动画 WebP 并转换时，页面没有对该动画输入提示只导出当前解码帧，未完整满足原记录的动画输入提示要求。JPEG 和 BMP 的透明背景处理已有说明。

## 修复记录（2026-12-02，p1 第 61–100 行）

- 结论：本批已修复
- 证据/位点：上传提示与公式说明补「动画 WebP 仅导出当前解码帧」；en/design/image-format-converter.json 两条对应译文同步，避免动画输入只提示 GIF。
- 验证：`node scripts/verify_design_calc.js` 全绿（含本批新增静态守卫）。
- 剩余限制：无。
