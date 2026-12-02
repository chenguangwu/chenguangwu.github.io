# CSV 转 YAML：特殊表头重复检测失效
## 修复记录（2026-12-02）

### 原问题
- 重复表头检测用普通对象 `used={}` / `usedNames={}` 存字段名。对 `__proto__` 这类键，赋数值不建立普通自有属性，`hasOwnProperty` 判重失效；表头 `__proto__,__proto__` 漏检重复，自动后缀也无法可靠生效，生成重复 YAML 键，解析器可能拒绝或覆盖数据。

### 修复位点
- `tools/it/csv-to-yaml.html`：`used` 与 `usedNames` 均改为 `Object.create(null)`，特殊键也作为无原型字典的自有属性参与判重与后缀避让。

### 验证证据
- `scripts/verify_it_calc.js` 源码形态用例 `YAMLDUP` 断言两处 `Object.create(null)`；既有连续后缀（`a/a_2/a_3`）与额外字段避让（`extra1` 碰撞改 `extra1_2`）用例保持通过，csv-to-yaml 套件 15/15 通过。

### 剩余限制
- 标准 YAML 解析器回读 `__proto__` 等特殊键的无损性未在桩内实测；浏览器真机转换待复核。
