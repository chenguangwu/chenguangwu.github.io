# CSV/JSON 历史列表误判合法文本

- 受影响工具路径：`tools/it/csv-to-json.html`
## 修复记录（2026-12-02）

### 原问题
- `renderHistory()` 把历史条目拼成 HTML 后，整段扫描 `NaN`/`Infinity` 数值守卫；历史摘要若含这些文本会被无关的「计算结果含无效值」分支替换，其他记录也不可见。

### 修复位点
- `tools/it/csv-to-json.html` `renderHistory()`：移除空态、列表、异常三处的 `NaN`/`Infinity` 守卫，历史条目只做既有转义，不再对文本内容做数值判定。

### 验证证据
- `scripts/verify_it_calc.js` 源码形态用例 `CJLANG` 断言页面已无 `/Infinity/.test` 守卫；csv-to-json 套件 29/29 通过。

### 剩余限制
- 历史只存类型/行数/时间，不含输入正文；浏览器真机历史展示未复核。
