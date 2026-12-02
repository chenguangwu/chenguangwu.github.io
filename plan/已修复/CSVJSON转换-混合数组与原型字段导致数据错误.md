# CSV/JSON 转换：混合数组与原型字段导致数据错误

- 受影响工具：`tools/it/csv-to-json.html` 的 JSON → CSV。

## 修复记录（2026-12-02）

- **问题**：
  1. `jsonToCsv()` 只按数组首项决定模式；`[{"id":1},2]` 第二项标量无 `id`，输出空单元格而非 `2`；`[1,{"id":2}]` 又整体退化为单列；`null` 取属性会抛错。不同顺序结果不一致或丢数据。
  2. 取值用 `obj[h]` 未判断自身属性；`[{"toString":"a"},{}]` 第二行缺失 `toString` 会读到继承的 `Object.prototype.toString`，而非空单元格。
- **修复位点**：
  - 数组分支先逐项判定类型：全对象走对象表；全标量/null 走单列；对象与标量混在一起时报错并提示分开转换或单列模式。
  - 对象表取值改用 `Object.prototype.hasOwnProperty.call(obj, h)`，缺失键输出空串；`null` 单元格走 `cellText` 返回空串。
- **验证证据**：`scripts/verify_it_calc.js` 用例 `MIXED`（混合数组报错清空）、`OWNPROP`（空对象缺 `toString` 键不出现 `[object …]`）；套件 29/29 通过。
- **剩余限制**：元素顺序互换、空对象、`constructor`/`__proto__` 等键在预览/复制/下载链路的真机表现待复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
