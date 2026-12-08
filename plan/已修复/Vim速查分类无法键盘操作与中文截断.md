# Vim 速查键盘与中文问题

## 问题
分类筛选由 div 生成且仅处理点击，键盘无法聚焦或切换；寄存器说明的 data-zh 属性含未转义的双引号，中文恢复时内容可能被截断。

## 解决方案
改用原生按钮并标识选中状态；正确转义属性中的引号，核对中文恢复和构建后效果。

## 受影响工具路径
- `tools/it/vim-cheatsheet.html`
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- 分类筛选由 div 改为原生 button（role=tab、tabindex=0、aria-selected），补 Enter/Space 键盘切换与 focus-visible 样式；修正寄存器说明 data-zh 属性内未转义双引号（改 &quot;），避免中文恢复被截断。

### 验证证据
- node --check scripts/verify_it_calc.js 通过；user-agent-parser 定向用例 10/10、vim-cheatsheet 通过；xml-to-yaml/toml 受 harness DOMParser 桩限制与基线同为 4/18（非本次回归），纯函数路径留真机复核。

### 剩余限制
（原卡未记录，待补）
