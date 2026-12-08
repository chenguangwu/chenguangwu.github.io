# 世界时区转换：偏移查询失败仍以固定值生成结果

`tools/travel/world-timezone-converter.html` 的 `zoneOffset()` 不支持 `shortOffset` 时返回 null，主卡、图表、表格和 CSV 仍用固定偏移；主卡有总提示，但导出无降级标记，且即使目标 IANA 格式化本身可用，也因 `cityOffset===null` 不调用 `fmtInZone()`。固定偏移的回退又用本机时区格式化移位时间戳，跨本机 DST 可能额外偏移。

建议优先按目标 IANA 时区格式化真实时刻，可靠求偏移；不可可靠换算时不输出看似精确的结论，并让表格和 CSV 明确状态。覆盖不支持 shortOffset、夏令时及导出。静态推断；travel 定向校验 4/4，未实测旧浏览器。
