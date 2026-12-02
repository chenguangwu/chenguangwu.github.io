# JSON 格式化：输入失效后结构统计残留

- 受影响工具：`tools/it/json-formatter.html`
- 源码分析，待浏览器复核：输入有效 JSON 后，`__jsonExtras()` 绘制图表并显示统计表；清空输入或改成无效 JSON 时，`renderEmpty()` 和 `renderInvalid()` 只清理树与结果字数，没有清除 `jsonChart` 或隐藏 `jsonTable`。因此页面可能同时显示无结果提示和上一份 JSON 的结构统计。清空按钮也走同一路径。
- 解决方案：输入空或无效时同步清理图表与隐藏统计表，重新有效时再生成；覆盖清空按钮、删除输入、无效输入及恢复有效输入，并核实导出状态。
## 修复记录（2026-12-02）

### 原问题
- 清空输入或改成无效 JSON 时，`renderEmpty()`/`renderInvalid()` 只清树与字数，未清 `#jsonChart`、未隐藏 `#jsonTable`，页面同时出现无结果提示和上一份 JSON 的结构统计。

### 修复位点
- `tools/it/json-formatter.html` 新增 `__jsonClearStats()`（清空图表、隐藏并清空统计表），`renderEmpty()`/`renderInvalid()` 均调用；恢复有效输入时再由 `__jsonExtras()` 重建。

### 验证证据
- `FMT9699` 探针断言清理函数存在且被两处调用；`it/json-formatter` 套件 15/15 通过。

### 剩余限制
- 导出 CSV 前的空态拦截一致性待真机复核。
