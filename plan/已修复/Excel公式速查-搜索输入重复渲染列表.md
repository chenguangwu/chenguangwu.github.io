# Excel 公式速查：搜索输入重复渲染列表

## 问题描述

搜索框同时声明内联 `oninput="render()"`，脚本又通过 `addEventListener('input', render)` 绑定同一处理函数。每次输入会重复筛选和重建结果及分类按钮，并两次更新带 `aria-live` 的结果数量；条目增加时会增加无谓渲染，辅助技术播报也可能受到影响。源码静态分析，实际播报和性能待复核。

## 解决方案

保留一个输入事件绑定，必要时按数据量对搜索做轻量防抖；确保搜索、清除和语言切换仍同步更新列表及结果数量，并验证键盘与读屏反馈。

## 受影响工具路径

- `tools/office/excel-formula-reference.html`

## 修复记录（2026-12-03）

### 原问题
搜索框同时声明内联 `oninput="render()"`，脚本又 `addEventListener('input', render)` 绑定同一处理函数；每次输入重复筛选并重建结果与分类按钮，两次更新 `aria-live` 结果数量，条目增多时产生无谓渲染并可能干扰辅助技术播报。

### 修复位点
`tools/office/excel-formula-reference.html`：移除搜索框内联 `oninput="render()"`，仅保留脚本中的 `input` 监听；搜索、清除、语言切换仍经同一 `render()` 同步列表与计数。

### 验证证据
- 语法检查通过；`node scripts/verify_office_calc.js` 19/19 无回归（xlookup/countif/filter 检索计数用例仍命中）。

### 剩余限制
- 未对搜索做轻量防抖；大数据量下的输入性能需真机测量。
