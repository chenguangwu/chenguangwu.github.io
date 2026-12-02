# UUID 解析：v1 时钟序列丢失高两位

- 受影响工具路径：`tools/it/uuid-generator.html`

## 问题描述

v1 解析显示 `clock_seq` 时直接移除第四组的首个十六进制字符，但该字符只有高两位是变体，低两位仍属于 14 位时钟序列。例如第四组为 `abcd` 时，时钟序列应为 `0x2bcd`，页面只显示 `bcd`。依据源码与位运算推导。

## 解决方案

对符合相应变体的字段按 `0x3fff` 掩码提取完整序列，并单独标明变体；验证第四组首字符为 8、9、a、b 的输入及非该变体的处理。
## 修复记录（2026-12-02）

### 原问题
（原卡未记录，待补）

### 修复位点
- clock_seq 用 parseInt(parts[3],16)&0x3fff 取完整 14 位（旧实现丢掉第四组首字符）。探针：第四组 8716 → 0x716。

### 验证证据
- scripts/verify_it_calc.js 定向 uuid-generator 25/25、uuid-v5-generator 9/9、uuid-v7-generator 通过；node --check 通过。

### 剩余限制
（原卡未记录，待补）
