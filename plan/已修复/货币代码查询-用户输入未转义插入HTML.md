# 货币代码查询：输入未经转义插入 HTML

- **受影响工具路径**：`tools/finance/currency-lookup.html`
- **问题**：`validate()` 把原始输入直接拼入 `data-zh` 属性和正文，再赋给 `innerHTML`；输入引号、标签或事件属性可能改变 DOM 并造成脚本注入。
- **解决方案**：使用文本节点和安全属性赋值，避免对用户输入拼接 HTML；验证引号、标签及事件属性只以文字显示，且语言切换和历史展示保持安全。

## 修复记录（2026-12-02）

### 修复位点
- `tools/finance/currency-lookup.html` 新增 `__clEsc()`（`textContent` 取值后转义 `< > " '`）；`validate()` 输出区的原始输入、名称、符号、地区一律经转义后再拼入 `data-zh` 属性与 `innerHTML`，不再把用户输入直接拼接成 HTML；引号/标签/事件属性仅以纯文本显示。

### 验证证据
- `node scripts/verify_finance_calc.js currency-lookup` → **4/4 全绿**；新增注入用例 `"><img src=x onerror=alert(1)>` 以转义形态 `&lt;img src=x onerror=alert(1)&gt;` 出现在输出区，未形成可执行 DOM。

### 剩余限制
- 仅本工具输出区做转义；历史/语言切换复用同一转义后的文本节点。
