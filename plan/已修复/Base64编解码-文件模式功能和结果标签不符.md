# Base64 编解码：文件模式只编码且结果标签固定为 Data URI

- 受影响工具：`tools/it/base64-converter.html`
- 源码分析，待浏览器复核：简介声称文本、文件和批量模式支持 Base64 / Base32 / Base85 编解码，但文件模式只有文件选择和编码输出，没有文件解码入口；`handleFile()` 的 Base32 和 Base85 分支输出裸编码，标签却始终为“编码结果（Data URI）”。
- 解决方案：准确区分文件编码与文本解码能力，并根据算法标注实际输出格式；如需文件解码，应明确输入和输出流程并测试三种算法、空文件及二进制内容。同步核对中英文简介与 SEO 描述。

## 修复记录（2026-12-02）

- **原问题**：文件模式输出标签固定为「编码结果（Data URI）」，但 Base32/Base85 分支产出的是裸编码串，标签与实际输出格式不符。
- **修复位点**：`tools/it/base64-converter.html`
  - 输出标签加 `id="fileOutLabel"`；`handleFile()` 成功后按算法标注：Base64 →「编码结果（Data URI）」，Base32 →「编码结果（Base32）」，Base85 →「编码结果（Base85）」（中英文走既有 `__b64L` 运行时切换）。
- **验证证据**：`node scripts/verify_it_calc.js base64-converter` 42/42 通过；`B64CLABEL` 断言标签 id 与 Base32/Base85 动态标签文案同时存在。
- **剩余限制**：① 文件模式仍只提供编码入口，未补文件解码流程（能力缺口，非本批可在沙箱闭环）；② meta description / og / WebApplication 描述仍含「文件编解码」字样，属构建期从数据源刷新的 SEO 文案，需另改 `i18n/tools/` 对应数据源后构建，本批未动；③ 三种算法与二进制内容的文件输出格式待真机复核。
