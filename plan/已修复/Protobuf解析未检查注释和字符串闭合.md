# Protobuf 解析未检查闭合

## 问题
词法处理遇到未闭合的块注释或字符串会读到文件末尾而不报告，可能将不完整内容当作有效输入。

## 解决方案
检查注释和字符串终止符，报告位置并阻止输出成功结果。

## 受影响工具路径
- `tools/it/protobuf-parser.html`

## 修复记录（2026-12-02）

- 问题定位：`tokenizeProto()` 块注释分支扫到 EOF 后仍跳过闭合符；字符串分支扫到 EOF 直接截断为字符串 token，两者都不报错。
- 修复位点：`tools/it/protobuf-parser.html` `tokenizeProto()`
  - 块注释：用 `closed` 标记是否遇到 `*/`，到 EOF 仍未闭合抛 `块注释未闭合（缺少 */）`；
  - 字符串：循环结束若 `i>=len` 或当前字符不等于引号，计算起始行号抛 `字符串未闭合（第 N 行，缺少 " / '）`；
  - 错误在 `parseProto()` 的 try/catch 内落到错误区，阻止成功输出。
- 验证证据：`node scripts/verify_it_calc.js it/protobuf-parser` **6/6**；新增字符串未闭合、块注释未闭合两条用例，既有 4 条基线保持通过。
- 剩余限制：行注释 `//` 到行尾/EOF 为隐式闭合，不视为错误；本段未重跑构建产物。
