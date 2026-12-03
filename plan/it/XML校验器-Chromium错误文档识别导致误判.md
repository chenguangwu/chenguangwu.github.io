# XML 校验器：Chromium 错误文档和合法 XHTML 均可能误判

- 工具：`tools/it/xml-validator.html`
- 状态：本机 Chrome 375px 页面复现；补充已归档的「XML校验-合法同名节点被误判解析错误」。

输入 `<root><x></root>`，页面显示「XML 格式良好」；Chrome 的 DOMParser 将 XHTML 命名空间的 `parsererror` 插到部分解析出的 `<root>` 内，而源码仅在根为 XHTML `html` 时识别 Chromium 错误。反向输入合法的 `<html xmlns="http://www.w3.org/1999/xhtml"><parsererror>normal</parsererror></html>`，页面却报告格式错误，因为它符合上述根和命名空间条件。二者说明仅靠节点名称、命名空间及根标签的当前组合不能可靠区分。

建议采用能明确报告解析成功或失败的本地 XML 解析器，或设计并验证可靠的跨浏览器识别策略，避免把用户自有节点当作浏览器错误；不要仅扩大 `parsererror` 名称匹配。验证错位闭合、未闭合、根后多余文本、合法自定义 parsererror（含 XHTML 根与不同命名空间）、错误位置信息及 Chrome/Firefox/Safari 实际行为，并检查英文繁体结果。
