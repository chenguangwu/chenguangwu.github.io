# 焦距换算页面出现无关 CSS 工具文案

## 问题
工具介绍声称“一键生成 CSS 代码”，FAQ 及结构化数据又建议以设计系统、浏览器实测确认样式和代码；焦距换算工具并不生成 CSS，这些套话与摄影场景无关，影响用户理解和搜索展示的可信度。

## 解决方案
围绕不同画幅的实际焦距、全画幅等效、视角及使用限制重写介绍和 FAQ，清理页面正文和 FAQ 结构化数据中的无关 CSS 文案，并同步核对中英文描述。

## 受影响工具路径
- `tools/design/focal-length-equivalent.html`

## 静态复核证据

- `tools/design/focal-length-equivalent.html:96-123` 的 FAQ JSON-LD 和 `:318-322` 的可见 FAQ 仍保留无关的 Canvas 大图处理及样式、代码和设计系统文案。
- `tools/design/focal-length-equivalent.html:778-797` 的工具介绍仍声称一键生成、复制 CSS 代码，使用场景也包含样式设计和生成 CSS 效果代码。
- 上述残留直接违反本卡清理页面正文和 FAQ 结构化数据中无关 CSS 文案的要求，也与综合卡第 3 项所称已改写 FAQ、删除相关套话及 Canvas 问答不符。
- 仅进行静态复核，未实测。

## 修复记录（2026-12-02，p1 第 61–100 行）

- 结论：基线已具备，本批不改代码
- 证据/位点：FAQ JSON-LD、可见 FAQ 与工具简介/场景均为摄影画幅口径，无一键生成 CSS、Canvas 大图处理、设计系统等无关套话残留。
- 验证：`node scripts/verify_design_calc.js` 全绿（含本批新增静态守卫）。
- 剩余限制：无。
