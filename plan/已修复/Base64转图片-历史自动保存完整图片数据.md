# Base64 转图片：历史默认保存完整图片内容

受影响工具：`tools/design/base64-to-image.html`

## 问题描述
图片成功转换后自动调用历史记录，快照包含 `b64Input` 的完整内容并交给 `TBKit.history.record()`；Base64 本身就是可还原图片的数据。用户可能未预期敏感图片会在本机浏览器存储，较大图片也可能耗尽 localStorage 配额。

## 解决方案
默认不持久化图片数据；如提供历史，使用明确的用户开关、容量限制和一键清除，并说明共享设备风险及存储失败。可默认仅记录格式、尺寸等不含原图的摘要，验证大图与隐私清理。

## 复核失败（静态审查）

原数据已改为摘要；`base64-to-image.html` 589–623 行调用 `history.record`，而 `js/tool-kit.js` 1224–1238 行吞掉 localStorage 写入异常，用户未获存储失败反馈。以上仅为静态推导，浏览器未验证。

---

## 修复记录（2026-12-02）

### 核验结论：原图数据不入库（已闭环，未改码）

- **核验依据**：`__base64_to_imageSnap()` 已排除结果 Data URL（`dataUrlOut`）；`__base64_to_imageExtras()` 入库前把 `b64Input` 收束为「[摘要] MIME · 字符数 · #短指纹」，不写 Base64 原图；`__b64SanitizeLegacy()` 加载时迁移旧记录，删除完整 Data URL 字段并把旧原文二次摘要，同时清理 UX 草稿键。页面 FAQ / 介绍 / 公式说明均已注明历史只存摘要、可一键清空、不上传服务器。

### 复核失败点：localStorage 写入异常被静默吞掉，无存储失败反馈（已修）

- **原问题**：共享 `history.record()` 在 `localStorage.setItem` 抛错（如配额超限）时 `catch(e){}` 空吞，页面无从感知历史未持久化，用户得不到任何反馈。
- **修复位点**：
  1. `js/tool-kit.js` `history.record()`：写入成功时清 `history._lastWriteError = null`；写入异常时把错误名/消息挂到 `history._lastWriteError`（非破坏字段，不改既有控制流，不影响其他页面）。
  2. `tools/design/base64-to-image.html` `__base64_to_imageExtras()`：`record(rec)` 后检查 `TBKit.history._lastWriteError`，若非空则在提示区给出「本地历史因存储空间不足未能保存；本次转换结果不受影响」的非阻塞提示，不打断转换主流程。
- **验证证据**：新增源码探针 `B64HIST OK`（kit 含 `history._lastWriteError` 捕获、页面据该字段提示联合断言）；`node scripts/verify_design_calc.js` 全量 488/488 绿。

### 剩余限制

- 探针为源码位点断言；未在真机模拟 localStorage 配额超限验证提示出现。
- 共享 kit 仅新增只读错误字段，未改 record 的去重 / 上限（20 条）等既有行为。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
