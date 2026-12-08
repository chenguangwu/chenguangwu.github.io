# XML 格式化：历史仍只记录和恢复美化

- 受影响：`tools/it/xml-formatter.html`。
- 静态复核：约 712–714 行仅包装美化操作，压缩及校验未进入该历史；约 633–644 行回填固定执行美化，不能重现原操作。原卡所述按操作类型记录的修复已回退。
- 修复方案：明确历史覆盖范围；若涵盖三种操作，保存操作类型与必要状态并按类型回放，同时验证导出。保存 XML 原文仍应保持用户显式勾选，不能默认存储。
- 未覆盖：未做浏览器、CSV 下载或隐私交互实测。


---

## r20a 处置记录

**改动（tools/it/xml-formatter.html）**
- 新增模块级 `__xmlOp`，`doBeautify/doMinify/doValidate` 分别置为 beautify/minify/validate。
- 历史记录写入 `rec.__tbOp=__xmlOp`；回填（history.mount 回调）按记录的操作类型分发：minify→`doMinify()`、validate→`doValidate()`、默认→`doBeautify()`，不再固定重放美化。
- 补齐 `doMinify/doValidate` 的历史包装（与 beautify 一致调用 `__xml_formatterExtras()`），三种操作均进入历史。
- 保存 XML 原文仍受 `saveXmlHistory` 勾选控制（默认关闭），未改为默认留存。

**证据**：`node scripts/verify_it_calc.js xml-formatter` 9/9 通过（含源码探针 XMLHIST OK）；`check_inline_js_syntax.js` 全过。

**残留**：未做浏览器真机、CSV 下载与隐私交互实测；校验路径依赖 DOMParser，Node 桩环境不可跑。
