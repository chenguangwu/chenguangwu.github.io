# PDF 签名检查：无关联标记组合误报签名

## 复核结论（2026-12-08）

`tools/it/pdf-signature-checker.html:288-296,323-324` 仅用正则寻找 `<<...>>` 内的两个标记，既不解析真实 PDF 对象或排除注释、流内容，也不验证签名字典类型及 ByteRange 范围，仍以此显示「确认签名存在」。例如 PDF 头后注释中的 `<< /ByteRange [0 1 2 3] /Contents <AB> >>` 即可满足该判断，不能证明签名存在。建议使用可靠的本地结构解析及范围关联校验；不能证明时只报告可疑标记。覆盖注释、流、普通字典、越界及真实签名。本次仅静态复核，未用实际 PDF 测试。

## 问题

工具在整个文件文本上分别搜索首个 `/ByteRange` 和 `/Contents`，只要均命中就报告“检测到数字签名”“确认签名存在”。普通 PDF 页面内容也有 `/Contents`，而 `/ByteRange` 字符串可能位于注释、普通内容或不相关对象；两项并不需要属于同一个签名字典，甚至文件头无效也不阻止成功结论。标记同时出现不能证明存在签名。

## 解决方案

使用本地 PDF 结构解析定位签名字段及关联签名字典，并校验 ByteRange 范围与 Contents 对应关系；无法结构解析时只称“发现可能相关的字节标记”，不得确认签名存在。覆盖普通页面 Contents、注释中的伪标记、不同对象和真实签名，并继续明确区分结构检查与密码学验证。

## 受影响工具路径

- `tools/it/pdf-signature-checker.html`（`check`）
## 修复记录（2026-12-02）

### 原问题
- 旧逻辑在整份文本上分别取首个 `/ByteRange`、首个 `/Contents`，两项命中即判含签名；普通页面 `/Contents`、孤立 `/ByteRange` 可互相误证，且不校验文件头。

### 修复位点
- `tools/it/pdf-signature-checker.html` 新增 `__pdfSigAnalyze(text)`：扫描 `<< ... >>` 字典对象，仅当同一字典内同时含 `/ByteRange` 四元组与 `/Contents` 才记为 `paired`；确认结论须 `paired && 文件头 %PDF-x.y`。非配对但存在孤立标记时降级为“仅发现孤立字节标记，不能确认签名”。

### 验证证据
- `node scripts/verify_it_calc.js it/pdf-signature-checker` **4/4**；`PDFPAIR OK`（关联 Sig 字典 → 定位到关联签名字典）、`PDFMIX OK`（分离的 Contents/ByteRange → 孤立标记、不报检测到数字签名）。

### 剩余限制
- 字典解析为轻量正则，未处理对象流/交叉引用流/增量更新中的签名；仍不做密码学验签；本段未重跑构建产物。
