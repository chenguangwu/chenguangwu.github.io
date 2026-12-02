# CSS 压缩：扩展历史只记录美化并按美化恢复

## 问题
`tools/it/css-minifier.html` 仅包装 `beautify()` 调用 `__css_minifierExtras()`，未包装 `minify()`；压缩操作不会进入扩展数据表、历史与 CSV 导出。扩展历史回填回调固定执行 `beautify()`，历史快照没有操作类型，无法恢复压缩结果。页面另有原生历史，其保存并恢复了操作类型；不与扩展历史混为一谈。

## 修复记录（2026-12-02）

- **问题**：扩展历史只埋点美化方向；回填回调写死 `beautify()`，压缩记录无法还原。
- **修复位点**：`tools/it/css-minifier.html`
  - 新增 `__cssLastOp`，包装 `minify()`（`__css_minifier_f1`）与 `beautify()` 同样在执行后调 `__css_minifierExtras()`；
  - 扩展记录写入 `rec.__tbOp`；回填回调按 `rec.__tbOp` 选择 `minify()` / `beautify()`，不再固定美化。
- **验证证据**：`scripts/verify_it_calc.js` 新增 `it/css-minifier` 源码形态用例 `CSSHIST`：断言 minify 已被包装、`__tbOp` 已记录、回填按操作分支；css-minifier 套件 18/18 通过。
- **剩余限制**：CSV 导出表的美化/压缩双记录在浏览器真机导出时复核；原生历史与扩展历史未做重复记录校验。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
