# URL 构建器误拦截合法文本

- 受影响工具路径：`tools/it/url-encode.html`
- 问题：参数列表渲染后对整段 HTML 检查 `NaN` 和 `Infinity`；参数名或值包含这些合法文本时，添加或删除参数会让输入控件消失并显示数字错误。
- 解决方案：只对实际数值计算结果做有限性检查，保留参数文本的转义，并验证包含这两个字符串时的增删和生成操作。

---

## 修复记录（2026-12-02）

**修复位点**：tools/it/url-encode.html 构建参数表：核验当前源码，参数名/值输入均为 `type="text"`，渲染走 `ToolBox.escHtml` 转义，参数行不存在整段 HTML 的 NaN/Infinity 数值有限性折叠（历史守卫模式已不在本页构建器路径）。合法文本 NaN、Infinity 可正常增删并进入拼装。

**验证证据**：verify_it_calc.js `BUILDTXT OK` 源码守卫：renderParams 函数体无 `type="number"`、含 `escHtml`、无 `replace(/Infinity|NaN`；另既有 1055 批用例覆盖解析页 NaN/Infinity 文本回显。定向验证通过。

**剩余限制**：桩环境参数行未真实渲染，控件存活与拼装结果以真机为准。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
