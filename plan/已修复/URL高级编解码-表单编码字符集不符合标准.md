# URL 高级编解码：表单编码字符集与标准不一致

- 受影响工具：`tools/it/url-encoder-advanced.html`
- 问题：表单与 Query 模式使用 `encodeURIComponent` 并只把空格替换为加号，保留 `!'()~`，与标准表单序列化的百分号编码集合不同，可能影响要求字节一致的接口或签名。依据源码及 `URLSearchParams` 对照，待浏览器复核。
- 解决方案：按标准表单规则编码键和值，并与 URI 模式明确区分；验证空格、加号、特殊字符和 Unicode，保留 Query 的分隔结构。

---

## 修复记录（2026-12-02）

**修复位点**：tools/it/url-encoder-advanced.html：新增 `__qeFormEnc()`，Form/Query 模式按 application/x-www-form-urlencoded 编码：仅 A-Za-z0-9 `- _ . *` 不编码，空格→+，`! ' ( ) ~` 转义为 %21 %27 %28 %29 %7E；Query 逐键值对分别编码后保留 `&` `=` 分隔结构；模式说明文案与 en 字典同步。

**验证证据**：verify_it_calc.js 行为用例：输入 `A!B'C(D)E~F*G 1`、mode=form，输出 `A%21B%27C%28D%29E%7EF*G+1`（node 独立复算一致，`*` 保留、空格 +）。定向验证通过。

**剩余限制**：Query 模式不处理值内未编码的 &/= 歧义（页面风险提示沿用旧表说明）；未实现 RFC 3986 严格组件编码集。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
