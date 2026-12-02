# TSV 预览与转换设置不一致

## 问题

TSV 预览无条件去除表头和字段两端空白，也不应用数字和布尔值转换；正式转换则依据用户设置处理。关闭去空白或开启类型转换后，预览与生成的 JSON 可能不同。

## 解决方案

让预览与正式转换复用同一解析结果，并在设置变化时刷新；覆盖首尾空格、数字、布尔值和各开关组合，确保预览与最终输出一致。

## 受影响工具路径

- `tools/it/json-to-tsv.html`

## 修复记录（2026-12-02）

- **位点**：新增 `buildTsvData()`，`tsvToJson()` 与 `parseTsvData()` 共用。
- **改动**：
  1. 抽出共享构建函数：读取表头开关、去空白、自动数字、自动布尔四个选项，先 `buildTsvRows` 再统一做类型转换，返回 `{keys,data,warnings}`。
  2. 正式转换 `tsvToJson()` 改为调用 `buildTsvData()`，删除重复的内联转换逻辑。
  3. 预览 `parseTsvData()` 不再硬编码 `trim=true`、跳过类型转换，改为返回共享构建结果。
  4. 三个去空白/类型勾选框与表头开关 `change` 时，若 TSV 输入非空则自动 `previewFromTsv()` 刷新预览。
- **验证**：`node scripts/verify_it_calc.js it/json-to-tsv` 15/15 通过（含新增 TSVVIEW 探针断言共享函数在位、旧的硬编码 `trim=true` 路径已移除）。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
