# URL 高级编解码：清空或解码失败残留旧结果

- 受影响工具：`tools/it/url-encoder-advanced.html`
- 问题：清空按钮只清输入输出，未清 Query 参数表；解码异常时清表并提示，但保留上次输出，仍可复制旧结果。依据源码推导，待浏览器复核。
- 解决方案：统一清理输出和参数表，输入或模式改变时标记结果过期；验证成功后清空、解码失败及复制状态。

---

## 修复记录（2026-12-02）

**修复位点**：tools/it/url-encoder-advanced.html：新增 `__qeValid` 与 `__qeInvalidate()`（清输出、清查询参数表、置无效）；`clearAll()` 走 invalidate；解码 catch 走 invalidate 后再提示，旧结果不可复制；输入 oninput、模式 onchange 均置过期；`copyResult()` 要求 `__qeValid && v`。

**验证证据**：verify_it_calc.js `ADVCLEAR OK` 源码守卫：clearAll 与 catch 均引用 `__qeInvalidate()`。定向验证通过。

**剩余限制**：桩环境未断言剪贴板拒绝复制旧结果；以真机复制行为为准。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
