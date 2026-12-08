# 第953批：JSON Schema 生成器码点长度/溢出清缓存，校验器三态求值与本地 $ref

- 工具：`tools/it/json-schema-generator.html`、`tools/it/json-schema-validator.html`
- 原卡：`JSONSchema生成-溢出样本生成互相矛盾的示例.md`、`JSONSchema生成-补充平面字符长度约束偏大.md`、`JSONSchema校验-布尔子模式和无效模式误报通过.md`、`JSONSchema校验-not吞掉未支持引用并误报通过.md`
- 状态：已修复并本地提交（未推送）

## 修复内容

1. **生成器字符长度按 Unicode 码点**
   - `schema.maxLength` 从 `value.length` 改为 `Array.from(value).length`，单个 emoji `😀` 生成 `maxLength:1`，不再因 UTF-16 双码元生成偏宽的 `2`。
   - 中文公式、英文公式同步说明计数口径。
2. **生成器失败清空缓存**
   - `generateSchema()` 入口即 `lastSchema = null`，任何失败（含 `1e999` 解析为 Infinity、JSON 语法错误）都不会保留上一次成功结果。
   - 复制/下载/验证按钮在失败后只能提示无结果，不能拿到旧 Schema。
   - catch 输出对错误消息做 HTML 转义；英文态输出 `Generation failed` 与英文溢出原因。
3. **Schema 结构预校验**
   - 新增 `schemaMetaIssues()`，在数据求值前检查根模式必须是对象/布尔值，以及 `type/required/enum/properties/items/allOf/anyOf/oneOf/not/if...` 等关键字参数类型、重复枚举、非法正则、负数长度等。
   - `42`、字符串、null 等非法 Schema 直接输出「Schema 无效，未进行数据校验」，不再当空模式通过。
4. **Draft-07 求值补强**
   - `items:false` 拒绝每个元素，空数组才通过；`items:true` 接受任意元素；元组 `items[]` 配合 `additionalItems:false` 拒绝超出元素。
   - 新增 `contains`、`dependencies`、`propertyNames`、`if/then/else`。
   - `not`、`allOf`、`anyOf`、`oneOf` 改用「通过 / 失败 / 无法验证」三态：无法验证的子模式不再被当作失败后反转或忽略。
5. **本地 `$ref` 解析**
   - 支持 `#` 与 `#/...` JSON Pointer（含 `~0`/`~1` 转义），`#/definitions/...` 可直接参与求值。
   - 外部 `$ref`、缺失引用、循环引用明确标为无法验证，不发起网络请求。
   - 全部无法验证且无确定错误时输出「校验未完成」，绝不宣告通过；有确定错误时输出「未通过（另有无法验证的部分）」。
6. **英文态**
   - 新增 `M(zh,en)`，结构错误、items false、contains、组合关键字、not 无法验证、Schema 无效、未完成状态均按英文态输出。
   - 公式与说明改为 `data-zh` + 英文正文，英文探针 0 残留。

## 验证

- `node scripts/verify_it_calc.js it/json-schema-generator it/json-schema-validator`：**41/41**。
- `node scripts/verify_it_calc.js`：**3023/3023**。
- `node scripts/_en_i18n_probe.mjs --check it/json-schema-generator it/json-schema-validator`：残留 **0**。
- `python3 _audit_assets.py --check`：0 死链 / 0 lang 缺失 / 0 重复 id。
- `python3 _test_static.py`：通过。
- 真机 Chrome 中英文：`items:false`、空数组、非法 Schema 42、`not` 缺失引用、本地 definitions 引用通过与失败、anyOf 未知分支、元组 additionalItems、dependencies、propertyNames、contains、if/then、生成器 emoji 长度与溢出失败均无 `pageerror`。
- 未运行全量 `scripts/run_gates.py`；按门禁节奏留待统一跑。

## 复核失败（2026-12-08）

- 校验器的未知状态和确定错误共用 `out`：例如 Schema `{"$ref":"https://example.com/schema"}` 配任意数据时，`walk` 同时设置 `unknown` 并向 `out` 添加无法验证的说明；`validateJSON` 因 `out` 非空走「未通过（另有无法验证的部分）」分支，而非承诺的「校验未完成」。仅有未知分支的 `not`、`anyOf` 等同样受影响。
- 建议分别保存确定错误与无法验证的原因，以此决定通过、未通过或未完成；覆盖单独未知、确定失败与未知并存、组合关键字及中英文结果。
- 本轮静态复核并运行生成器和校验器分类校验 41/41；未做浏览器验证，其他修复点未逐一重新实测。
