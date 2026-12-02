# JSON 格式化：提取含重复键片段时静默丢失字段

- 受影响工具：`tools/it/json-formatter.html`
- 源码分析，待浏览器复核：输入 `callback({"a":1,"a":2});` 后点击提取，`extractJSON()` 直接通过 `__parseJsonPreserve` 解析候选，`applyExtractCandidate()` 序列化已覆盖的对象并替换输入；重复键在 `autoValidate()` 检查之前已消失。得到的只有 `{"a":2}`，没有格式化操作使用的重复键确认。多个候选时选中片段也经过同一路径。
- 解决方案：在替换原文之前检查候选片段的重复键并明确提示、确认或允许保留原始内容；同时验证单个、多个及嵌套重复键候选，确保取消操作不改写输入。
## 修复记录（2026-12-02）

### 原问题
- 提取含重复键的候选片段时，`applyExtractCandidate()` 直接序列化已被覆盖的对象并替换输入，重复键在重复键校验之前就静默丢失，只剩最后一个值。

### 修复位点
- `tools/it/json-formatter.html` `applyExtractCandidate()` 先用 `__jsonDuplicateKeys(c.str)` 检测；命中时保留原始片段文本（不序列化覆盖后的对象），toast 警告并交校验流程提示；取消/撤销不改写输入。

### 验证证据
- `FMT9699` 源码探针断言重复键分支与原始片段保留；`it/json-formatter` 套件 15/15 通过。

### 剩余限制
- 标准 JSON 语义下重复键最终仍取最后一个值；多候选、深层嵌套重复键待真机复核。
