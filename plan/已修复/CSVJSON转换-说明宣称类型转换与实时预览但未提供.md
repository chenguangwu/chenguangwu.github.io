# CSV/JSON 转换：说明宣称类型转换和实时预览但未提供

- 受影响工具：`tools/it/csv-to-json.html`。

## 修复记录（2026-12-02）

### 已修复

- **类型转换选项落地**：原工作原理/清单宣称「可选择把纯数字与 true/false 自动转为对应类型」，但界面无开关、解析与输出均保留字符串。现新增默认关闭的「自动推断数字/布尔」复选框 `inferTypes`；开启后 `coerceCell()` 将整数/小数转 Number、`true/false` 转 Boolean，前导零编号（如 `010`、`-010`）保留字符串避免丢编号；关闭则全部为字符串（安全默认）。
- **实时预览宣称纠偏**：meta description、og/twitter description、JSON-LD description 与 `i18n/tools/it.json` intro 中「前端实时解析预览」改为「转换后可在数据预览核对结果」，与需手动点击转换的实际交互一致。
- **无表头字段名口径**：FAQ（页面可见区、FAQPage JSON-LD、`content_deepdive.json`、英文词典）原写「c1,c2…」，实现实际生成 `column1,column2…`；已统一为 column1、column2…。

### 验证证据

- `scripts/verify_it_calc.js` 用例 `INFER`：勾选推断后 `28→28`、`true→true`、`010` 仍为字符串；套件 29/29 通过。
- JSON 数据源 `it.json`、`en/it/csv-to-json.json`、`content_deepdive.json` 均通过 `JSON.parse` 校验。

### 剩余限制

- 类型推断仅覆盖数字与布尔；日期、手机号等仍按字符串处理（与 FAQ 风险说明一致）。
- 繁/英页面的开关标签与示例表现待真机复核。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
