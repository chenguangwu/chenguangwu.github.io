# Vim 命令速查修复任务

- 工具页：`tools/it/vim-cheatsheet.html`
- 行业目录：`it`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：Vim速查分类无法键盘操作与中文截断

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

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/vim-cheatsheet` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
