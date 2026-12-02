# URL 编解码：RFC 编码说明与实际字符集不一致

- 受影响工具：`tools/it/url-encode.html`
- 源码静态分析，待浏览器及标准资料复核：工作原理称仅 RFC 3986 非保留字符不编码，其余转为 `%XX`；实际组件模式直接使用 `encodeURIComponent`，对 `! ' ( ) *` 不转义。页面后面的技术说明又列出了这些例外，两处解释互相冲突；FAQ 同时称查询串空格“是 +”，而前一答案建议使用 `%20`，混淆通用 URI 查询与表单编码。
- 建议：区分 JavaScript 原生模式、严格 RFC 3986 组件编码及 `application/x-www-form-urlencoded`，按产品实际能力修正文案或提供明确模式；核对对应标准并验证上述字符及空格。

---

## 修复记录（2026-12-02）

**修复位点**：tools/it/url-encode.html：① formula-desc 按两种实际模式重写——component 用 encodeURIComponent（不编码 `- _ . ! ~ * ' ( )`），uri 用 encodeURI（另保留 `; / ? : @ & = + $ , #`），并注明 JS 原生与严格 RFC 3986 的差异（`! ' ( ) * ~` 不被 encodeURIComponent 转义）；② FAQ 澄清 `+` 仅在 application/x-www-form-urlencoded 表单约定下表示空格，RFC URI 查询空格写 `%20`，字面 + 转 `%2B`；同步 JSON-LD、content_deepdive.json 与 en/it/url-encode.json 译文。

**验证证据**：verify_it_calc.js `RFCCOPY OK` 源码守卫：旧表述「空格在查询串中是 +」已移除，含「字面加号」「%2B」「! ~ *」新口径。定向验证通过。

**剩余限制**：未新增严格 RFC 3986 组件编码模式（`! ' ( ) * ~` 也转义）；当前仍为 JS 原生两模式，文案已如实标注差异。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
