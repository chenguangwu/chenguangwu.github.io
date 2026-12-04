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

## 本次复核失败依据（静态）

- `tools/finance/currency-lookup.html:219,278-295` 将转义后的输入同时放入结果段落正文和 `data-zh` 属性。浏览器解析该属性时会还原字符实体，因此输入不含汉字的 `<img src=x onerror=alert(1)>` 后，属性值中重新包含原始标签，而正文仍是文本。
- 切回中文时，`js/tool-i18n.js:599-623,683-694,742-757,1309` 对含子元素且正文无汉字的 `p[data-zh]` 将属性值写入 `innerHTML`，只排除了部分交互标签，并未排除 `img`；上述输入可在此二次解析中形成带事件属性的图片节点。这违反本卡对标签仅作纯文本显示以及语言切换保持安全的承诺。
- 以上为静态调用链推导，未运行浏览器或项目代码。
