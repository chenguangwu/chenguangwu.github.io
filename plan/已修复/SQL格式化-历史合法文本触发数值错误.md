# SQL 历史摘要触发数值错误

- 受影响工具路径：`tools/it/sql-formatter.html`
- 问题：历史摘要拼入 HTML 后对整段检查 `NaN` 和 `Infinity`，处理含这些合法文本的 SQL 后，历史面板被数值错误替代。
- 解决方案：修复历史输出转义的同时，移除针对文本的数值守卫；验证普通历史及包含上述文本的历史。

## 复核记录（2026-12-02）

- **复核结论：当前源码未复现该缺陷。**
- 页面自身历史（`renderHistory`）通过 `document.createElement` + `textContent` 渲染时间与摘要，不拼 HTML 字符串，也没有 `NaN`/`Infinity`/`isFinite` 文本级扫描；既有 `SQLHIST` 用例已覆盖摘要 HTML 转义（`<img>` 被转义、不解析为标签）。
- 另一套 `TBKit.history`（`js/tool-kit.js` `history.mount`）展示字段时只跳过“真实非有限数值”（`typeof v==='number' && !isFinite(v)`），字符串 `"NaN"`/`"Infinity"` 作为合法文本会正常保留，不会被替换成错误提示。
- 页面内 `isFinite` 仅用于解析 `__tbScore`（数值评分）与趋势图数值，不对历史摘要文本判数值。
- **未做源码改动**：无针对文本的数值守卫需要移除。若后续在其他工具页发现同家族 `__hN=...isFinite.../Infinity//NaN/` 整段守卫作用于用户文本，应按该家族统一清理。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->
