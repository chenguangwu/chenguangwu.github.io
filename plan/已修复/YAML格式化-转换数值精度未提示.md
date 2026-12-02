# YAML 格式化：转换数值精度未提示

## 问题

`tools/it/yaml-formatter.html` 的 JSON→YAML 使用 `JSON.parse` 将输入数字转为 JavaScript Number，再通过 `jsyaml.dump` 输出。合法大整数如 `9007199254740993` 会舍入，极小数如 `1e-400` 会下溢为 0，而 `1e400` 会变为 Infinity；页面未提示精度或范围损失。格式化和 YAML→JSON 同样通过 js-yaml 的数值解析后再序列化，需核验大整数是否发生同类损失；YAML→JSON 的非有限数检查不能检测已经舍入或下溢的数值。依据源码和 JavaScript 数值行为静态分析，浏览器及 YAML 样例待核验。独立的 `json-to-yaml.html` 问题已有任务，此处为另一工具。

## 解决方案及验证

在解析与序列化时保留数字词法，或在无法无损处理时明确阻止并提示；分别用大整数、上下溢和科学计数法测试三个入口及往返结果，避免静默改变配置。

---

## 归档说明（2026-12-03，p14 常规桶）

**状态：待专业裁断，未改源码**

- 受影响工具：`tools/it/yaml-formatter.html`
- 待裁断事项：JSON.parse 转 Number 再 dump，大整数舍入/极小数下溢/超大数 Infinity 无提示。应保留数字词法或无损失败提示；精度损失需三入口往返测试。
- 处置说明：本批未改源码；`node scripts/verify_it_calc.js` 基线 2884/2922 保持。
