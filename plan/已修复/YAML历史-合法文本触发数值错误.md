# YAML 历史摘要触发数值错误

- 受影响工具路径：`tools/it/yaml-formatter.html`
- 问题：历史摘要拼入 HTML 后对整段检查 `NaN` 和 `Infinity`，格式化包含这些合法文本的 YAML 后，历史列表会被数值错误替代。
- 解决方案：修复历史文本转义并移除针对文本的数值守卫；验证普通历史及上述合法文本。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- 移除 validateYaml / yamlToJson / jsonToYaml 三个 catch 与成功分支上对整段结果 HTML 的 `NaN`/`Infinity`/`!isFinite` 数值守卫（原命中即替换为「计算结果含无效值」分支）；历史摘要本就走 `textContent` 渲染（YHXSS 探针已覆盖），合法标量文本 Infinity/NaN 原样保留。保留 `__yaml_formatterToText` 里对真正非有限数值的 `.inf/.nan` 标记（681/705 行 isFinite 为合法统计用途，未动）。

### 验证证据
- 新增 YINF 探针（引号文本 `Infinity`/`NaN` 格式化后原样保留、无无效值警告）；yaml-formatter 定向 13/13 通过。

### 剩余限制
- 历史面板的输入变更/失败保留旧结果、数值精度提示、别名引用预算、扩展历史绕过保存开关等深层问题见对应未归档卡片，本轮未处理。
