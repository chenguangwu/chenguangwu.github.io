# XML 格式化：合法 XHTML 同名节点被拒绝及英文提示残留

- 工具：`tools/it/xml-formatter.html`
- 状态：Chrome 375px 英文态复现。

输入合法 XML `<html xmlns="http://www.w3.org/1999/xhtml"><parsererror>normal</parsererror></html>`，点击美化后显示「XML 解析错误」、结果为空。`isParseErrorDoc` 将任何 XHTML 命名空间下的 `parsererror` 视为解析错误，未区分浏览器生成的错误节点与用户数据；校验和压缩也共用此判断，仍需逐项实测。英文态对合法 `<root/>` 显示「格式化成功」，对错误输入显示「XML 解析错误」，动态提示均未本地化。

建议采用能明确报告解析成功或失败的本地 XML 解析器，或验证跨浏览器可靠的错误识别策略，允许合法同名元素且不能漏掉真实错误；输出和失败状态接入现有三语言机制。验证上述 XHTML、其他命名空间及根/子级同名元素、未闭合和错位标签，分别在美化、压缩、校验和复制下载路径测试，检查 Chrome、Firefox、Safari 及三语言状态。
