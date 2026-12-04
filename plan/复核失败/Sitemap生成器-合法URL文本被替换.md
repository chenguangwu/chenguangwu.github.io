# Sitemap 生成器：合法 URL 文本被改写

- 受影响工具：`tools/it/sitemap-generator.html`
- 问题：`escH()` 将任意文本中的 `Infinity` 和 `NaN` 替换为破折号。输入合法地址 `https://example.com/Infinity` 或 `https://example.com/NaN`，展示的 sitemap 地址随之改变，复制结果将指向不同路径。源码分析，待浏览器复核。
- 解决方案：HTML 展示只做必要转义，XML 中按原样保留 URL 并正确转义 XML 特殊字符；分别核对预览与复制结果，覆盖包含上述字符串、`&` 和非 ASCII 路径的 URL。

## 修复记录（2026-12-02）

- **位点**：`escH()`、XML 拼装 `body`、两处结果区最终赋值。
- **改动**：
  1. `escH()` 移除 `Infinity|NaN → —` 的数值替换，仅借 `createElement` 做 HTML 必要转义（`& < >`）。
  2. 新增 `escXml()`：按 XML 规则转义 `& < > " '`，不改动 URL 中的普通词元；`<loc>` 内容改用 `escXml(u)`。
  3. 移除空结果分支与最终结果区两处对整段 HTML 的 `Infinity/NaN → —` 扫描包裹，避免合法路径被改写。
- **验证**：`node scripts/verify_it_calc.js it/sitemap-generator` 现有用例通过；新增 SMURL 探针断言 `escH` 不含 Infinity/NaN 替换、`escXml` 存在且 `<loc>` 走 `escXml(u)`。
- **剩余限制**：含 `&`、非 ASCII 路径的真机浏览器展示/复制未逐项复核；该页无独立复制按钮，复制走代码块手动选取。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->

## 复核失败（2026-12-03）

- 英文态输入 `https://example.com/（仅写到日）` 时，`tools/it/sitemap-generator.html:239-245` 用 `new URL()` 检查后保留原输入，`:252-253` 将其拼入 XML，`:259-260` 却在 XML 放入预览后对整段 HTML 执行文案替换，将路径中的 `（仅写到日）` 改成 ` (date only)`。因此预览及手动选取的结果不再保留原地址，违反修复记录中保留 URL 普通词元的承诺。
- 以上为静态源码推导，未运行项目代码或浏览器；非 ASCII 路径的实际使用仍需浏览器复核。
