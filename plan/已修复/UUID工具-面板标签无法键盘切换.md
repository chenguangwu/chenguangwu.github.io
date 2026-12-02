# UUID 工具：面板标签无法键盘切换

- 受影响工具路径：`tools/it/uuid-generator.html`
- 问题：生成、解析、历史三个面板切换项是仅绑定鼠标点击的 div，缺少可聚焦和键盘操作，键盘用户无法切换面板。
- 解决方案：使用原生按钮，或完整实现 tablist、tab 和面板语义及键盘操作；验证焦点顺序、Enter、空格和方向键。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- 三个面板由 div 改为原生 button（role=tab、tabindex=0、aria-selected），补 tabKey()（Enter/Space 切换、左右方向键移动焦点），CSS 补 button reset 与 focus-visible。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
