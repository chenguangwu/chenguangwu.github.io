# JSON 格式化：错误定位文案承诺行列但只报告偏移

- 受影响工具：`tools/it/json-formatter.html`
- 源码分析，待浏览器复核：页面描述、使用说明及 FAQ 宣称语法错误定位到行列，但 `__parseJsonPreserve()` 的 `fail()` 仅附加字符位置，`renderInvalid()` 直接截取错误文本，未计算行列或定位输入光标。多行输入如 `{\n "a": 1,\n}` 无法从当前提示直接看到承诺的行列。
- 解决方案：将解析错误位置按实际原始输入换算成行、列并清晰展示，处理换行及 Unicode 计数口径；若暂不支持则同步修正正文、SEO 和结构化 FAQ。验证首行、多行、尾随逗号及错误字符串。
## 修复记录（2026-12-02）

### 原问题
- 正文/SEO/FAQ 承诺语法错误定位到行列，但 `fail()` 只附加字符偏移，`renderInvalid()` 直接截取错误文本，多行输入无法看到行列。

### 修复位点
- `tools/it/json-formatter.html` 新增 `__jsonLineCol(text,pos)` 按原始输入换算行号与 1-based 列号；`fail()` 抛出「第 X 行，第 Y 列」；`validateJSON()` 失败分支调用 `renderInvalid(e.message)` 刷新状态标签。

### 验证证据
- `FMTLC` 多行尾随逗号用例提示含行/列；`it/json-formatter` 套件 15/15 通过。

### 剩余限制
- Unicode 宽字符与 emoji 列宽口径、首行/边界错误待真机复核。
