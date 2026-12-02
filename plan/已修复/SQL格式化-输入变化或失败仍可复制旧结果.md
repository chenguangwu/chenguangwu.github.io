# SQL 格式化：输入变化或失败仍可复制旧结果

## 问题

`tools/it/sql-formatter.html` 在空输入或词法未闭合时只显示提示并返回，不清理输出；输入 SQL、方言或选项变化以及载入示例/历史时也不更新或标记已有输出。用户可能复制到与当前输入不符的旧 SQL；格式化包装器在失败返回后仍执行历史扩展，还可能将新输入与旧结果关联。源码静态分析，浏览器复核待补。

## 解决方案及验证

输入或配置改变时明确标记结果过期并禁用复制，计算失败时清理或保留并醒目标注旧结果；仅在成功后记录历史。测试修改输入、示例、方言、空输入、未闭合字符串及再次成功计算。

## 修复记录（2026-12-02）

- **位点**：`formatSql()` / `minifySql()` / `copyOutput()` / 输入与选项事件绑定 / `loadSample()` / `loadH(i)` / `clearAll()` / `__sql_formatterExtras()` 包装器。
- **改动**：
  1. 新增 `__sqlOutValid` 状态位与 `__sqlInvalidate()`（置无效并清空 `#output`）。
  2. 空输入、词法未闭合路径先 `__sqlInvalidate()` 再 toast 返回；成功后置有效。
  3. `copyOutput()` 在结果无效或文本为空时拦截并警告，不再复制旧 SQL。
  4. 输入框 `input` 事件、`dialect`/`upperCase`/`indentSize` 的 `change` 事件均触发失效；载入示例、历史、清空同样失效。
  5. 格式化包装器仅在结果有效时才走历史扩展（extras），失败返回后不再记录/关联旧结果。
- **验证**：`node scripts/verify_it_calc.js it/sql-formatter` 14/14 通过（含新增 SQLSTALE 探针：状态位、失效函数、复制守卫均在位）。
