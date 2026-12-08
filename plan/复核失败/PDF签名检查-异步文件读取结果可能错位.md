# PDF 签名检查：异步文件读取结果可能错位

## 复核结论（2026-12-08）

`tools/it/pdf-signature-checker.html:305-311,332-334` 已用请求版本阻止旧读取回写，也增加读取失败提示；但新读取开始仅清空结果并更新文件大小，未重置文件头、ByteRange、Contents 和签名长度，失败分支也未清理。选择新文件期间或读取失败后，旧文件明细仍与新文件大小并列。建议开始读取和失败时重置全部明细，并标明读取状态；验证慢快竞态及失败、清空。仅静态复核，未模拟 FileReader 或浏览器实测。

## 问题

`check()` 启动 FileReader 后没有记录当前文件或请求版本。连续选择两个文件并检查时，先启动的较大文件若后完成，会用其结果覆盖后选文件的检查结果；文件大小在读取前即时更新，最终还可能与展示的文件头和签名结论来自不同文件。读取失败也没有 `onerror` 提示。

## 解决方案

切换文件或重新检查时取消前一次读取或递增请求版本，仅允许当前文件结果更新界面；开始检查时清理旧结果，添加读取失败提示。用延迟读取模拟先慢后快的两份文件，并验证读取错误和清空文件状态。

## 受影响工具路径

- `tools/it/pdf-signature-checker.html`（`check`、文件选择交互）
## 修复记录（2026-12-02）

### 原问题
- `check()` 每次新建 FileReader 但无请求序号；慢请求后完成会回写新文件界面；无 `onerror`；空文件未重置明细格。

### 修复位点
- `tools/it/pdf-signature-checker.html` 新增 `__pdfSigReq` 计数器；`check()` 入口 `req=++__pdfSigReq`，`onload` 内判 `req!==__pdfSigReq` 即放弃；补 `reader.onerror` 读取失败提示；空文件自增计数器并经 `__pdfSigResetCells()` 重置明细、清空结果。

### 验证证据
- `node scripts/verify_it_calc.js it/pdf-signature-checker` **4/4**；探针 `PDFRACE OK` 断言计数器、失效检查与 onerror 存在。

### 剩余限制
- 桩环境用同步 mock FileReader，未在浏览器模拟先慢后快两份文件的真实竞态；本段未重跑构建产物。
