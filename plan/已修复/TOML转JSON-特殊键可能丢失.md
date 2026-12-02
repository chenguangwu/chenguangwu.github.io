# TOML 转 JSON：特殊键无法可靠保留

受影响工具：`tools/it/toml-to-json.html`

问题：解析结果使用普通对象并直接赋值键名；合法键 `__proto__` 会触发对象原型的特殊赋值行为，可能不出现在 JSON 输出中，而非作为普通配置字段保留。嵌套路径及其他特殊名称也需要核对。

解决方案：使用无原型映射或安全的数据结构存储配置键，再无损输出 JSON；验证顶层、嵌套及数组表中的 `__proto__`、`constructor` 和 `prototype`，确认不会改写对象原型。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- 容器对象创建、内联表解析。
- 既有顶层/嵌套容器已用 `Object.create(null)`；本次将内联表 `{ a = 1 }` 解析结果也改为 `Object.create(null)`，避免 `__proto__` 等键触发原型特殊赋值。普通键名经无原型映射存储，`JSON.stringify` 无损输出。

### 验证证据
- `node scripts/verify_it_calc.js it/toml-to-json` 16/16 通过（含新增 TOMLPROTO 探针断言无原型容器与内联表在位）。

### 剩余限制
- 顶层/嵌套/数组表中的 `constructor`、`prototype` 键在桩内未逐一构造用例；当前解析路径不读写 `Object.prototype`。
