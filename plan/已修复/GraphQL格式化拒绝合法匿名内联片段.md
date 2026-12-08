# GraphQL 格式化：拒绝合法匿名内联片段

- 受影响工具：`tools/it/graphql-formatter.html`
- 问题：校验要求 `...` 后必须是名称等特定词元，拒绝省略类型条件的合法内联片段，例如 `query { user { ... @include(if: true) { name } } }` 或 `query { user { ... { name } } }`，格式化和压缩均受影响。依据源码推导，待浏览器复核。
- 解决方案：使用符合 GraphQL 语法的解析器或完善内联片段语法，支持可选类型条件和指令，同时保留非法片段的校验。
## 修复记录（2026-12-02）

### 原问题
- `validateGraphQLTokens` 对 `...` 的下一词元只放行 name 或 punct `=`，合法匿名内联片段 `... { name }`、带指令 `... @include(...)` 被误拒。

### 修复位点
- `tools/it/graphql-formatter.html` spread 分支放行条件补 `@`（directive）、`{`（匿名内联选择集）；片段名 / `on` 仍走既有 name 分支。

### 验证证据
- 新增两条合法用例（`...{name}` 匿名内联、`...@include(if:true){name}` 带指令）均报格式化成功；反例 `...123{name}` 仍被拒绝并提示「片段展开」。targeted verify 全绿。

### 剩余限制
- 工具仅做词法与括号校验，不是完整 GraphQL 解析器；类型条件 `on Type` 由既有 name 规则覆盖，未做类型名合法性检查。
