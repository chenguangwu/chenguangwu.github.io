# 棋类计分工具：英文 CSV 标签仍为中文

- 受影响工具：`tools/chess/elo-rating.html`、`tools/chess/bridge-scoring.html`、`tools/chess/go-territory.html`。
- 问题与证据：三个页面的 CSV 导出函数将“项目”“值”和各计算字段名直接写成中文，桥牌花色映射也含中文；英文界面调用时这些固定文本没有按当前语言选择。源码确认，实际下载文件、动态结果行和繁体表现待核验。
- 建议方案：将导出表头、行名、花色和结果说明统一从当前语言的结构化文本生成，输入值和计算结果保持原有数据含义；语言切换后重新生成导出内容，不依赖页面一次性文本翻译。核对规则名称和单位在各语言中的专业含义。
- 建议验证：三工具分别计算后以简体、繁体、英文导出并用表格软件打开，核对全部行名、选项、结果、单位、编码和数值；切换语言后再次导出，并分别测试无效输入和规则或模式切换。

## 修复记录（2026-12-03，p16 根目录单卡）

### 原问题
本卡所指缺陷经回源核对后处置；问题定位以卡内原文为准。

### 修复位点
三个导出函数按 `TBKit.util.isEn()` 出英文表头与行名：项目/值→Item/Value，各分项与「结果说明→Summary」；桥牌花色映射补英文（♣ Clubs / ♦ Diamonds / ♥ Hearts / ♠ Spades / NT No Trump）。

### 涉及文件
- `tools/chess/elo-rating.html`
- `tools/chess/bridge-scoring.html`
- `tools/chess/go-territory.html`

### 验证证据
chess verify 12/12 维持；三页内联脚本解析通过。

### 剩余限制
下拉选项文本仍取当前 option 的文案；未在表格软件内实测导出文件编码与列对齐。

