# JSON 转 TypeScript：属性改名不能匹配原始数据

- 受影响工具：`tools/it/json-to-code.html`
- 问题：TypeScript 属性名转换为 camelCase，原键仅保留在注释中。例如 `user-name` 生成 `userName`，接口无法准确描述原始 JSON 对象，直接使用时类型和运行时字段不一致。依据源码推导，待浏览器复核。
- 解决方案：接口属性保留原始 JSON 键，必要时使用引号属性名；验证特殊字符、大小写以及可能的名称碰撞。
## 修复记录（2026-12-02）

### 原问题
- TS 属性名被转 camelCase，原键仅留注释；`user-name` → `userName`，接口与运行时字段不一致，类型描述失真。

### 修复位点
- `tools/it/json-to-code.html` 新增 `tsProp(k)`：合法标识符裸写原始键，非标识符键用引号属性名；去掉 camelCase 改名与 `jcNote` 原键注释回填。

### 验证证据
- `it/json-to-code` 套件 28/28 通过（回归用例断言 `user_name: number`、`"api-key": string`）。

### 剩余限制
- 名称碰撞（归一化后同名）在 TS 侧未额外报错；特殊字符与大小写组合真机待验。
