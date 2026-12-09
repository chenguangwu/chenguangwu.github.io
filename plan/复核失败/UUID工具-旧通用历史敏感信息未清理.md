# UUID 工具：旧通用历史敏感信息未清理

- 工具：`tools/it/uuid-generator.html`、`js/tool-kit.js`。
- 复核证据：当前快照已排除名称、命名空间及完整输出，结果文本固定为空，因此不再新增此类通用历史；但未见迁移或清理既有通用历史的逻辑。页面专用 `clearHistory()` 只删除 `uuid_generator_history`；同时 `__uuid_generatorExtras()` 因空结果提前返回，不能依靠该路径挂载通用历史清理入口。先前版本写入通用历史的敏感内容可能继续保留在本地。
- 修复建议：针对本页旧通用历史提供清晰的迁移或删除机制，并明确两套历史范围与清除方式，避免影响其他工具历史。
- 验证建议：预置包含虚构名称、命名空间与输出的旧通用记录，验证升级后清理及刷新、专用历史清空和其他工具数据隔离。仅源码复核，未实测 localStorage。

## 修复侧进展（2026-12-09，第 76 批）

- 已改 `tools/it/uuid-generator.html`：新增 `purgeUuidLegacyHistory()` 只删除当前页精确键 `tbk_hist_<pathname>`，加载时清理一次；`clearHistory()` 同时清专用历史、旧通用键并调用 `TBKit.history.clear()`，不按前缀全删。
- 历史页说明明确清空范围含旧版通用历史（可能含名称/命名空间/结果），其他工具历史不受影响。
- verify 新增 `UUIDLEG OK`；`verify_it_calc.js` 3157/3157。Puppeteer 预置旧键与其他工具键：旧键清空、其他保留，专用与旧通用清空均通过。
- 记录：`plan/已修复/2026-12-09-第76批-UUID生成器清理旧通用历史.md`。
