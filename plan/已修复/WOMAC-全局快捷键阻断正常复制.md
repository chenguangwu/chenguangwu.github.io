# WOMAC：全局快捷键拦截正常键盘操作

## 问题描述

页面在文档级拦截所有 Enter 和 Ctrl/Command+C，前者统一阻止默认行为并重新计算，后者统一复制结果。用户无法正常用快捷键复制选中的说明或其他文本，Enter 也可能影响按钮和链接的原生操作。源码静态核查，浏览器与辅助技术交互待复验。

## 解决方案

保留浏览器原生复制和控件键盘行为；如需快捷键，使用不冲突的组合并限制作用范围，确保选中文本、按钮和链接可正常使用。

## 受影响工具路径

- `tools/rheumatology/guguanjieyan-womac-zhishu.html`

## 修复记录（2026-12-03）

### 原问题
文档级拦截所有 Enter 与 Ctrl/Command+C：Enter 统一阻止默认并重新计算，C 统一复制结果；用户无法正常复制选中的说明文本，Enter 也会干扰按钮/链接原生操作。

### 修复位点
`tools/rheumatology/guguanjieyan-womac-zhishu.html`：删除 `DOMContentLoaded` 内的全局 `keydown` 监听（Enter preventDefault 与复制劫持），保留浏览器原生复制与控件键盘行为。

### 验证证据
- 语法检查通过；全量 verify 53/53 无回归。

### 剩余限制
- 如需快捷键，应使用不冲突组合并限定作用域（本页未加回）。
