# CKD 分期：缺项时旧参考标尺仍显示

## 受影响工具路径

- `tools/nephrology/ckd-staging.html`

## 问题描述

静态检查发现，eGFR 或 UACR 清空、非法时，`calc()` 替换结果提示后直接返回，没有清除独立容器 `#ckd_stagingRefBar`。有效计算后清空输入时，旧 eGFR 标尺可能与缺项提示同时显示。此现象需浏览器复现确认。

## 解决方案

输入失效时同步清理或明确标记旧标尺，恢复有效输入后重新绘制；验证有效值、清空任一必填字段和重新填写的连续操作，并检查语言切换后的表现。


## 修复记录（2026-12-02）

- eGFR/UACR 缺项、非法或非正时清空 RefBar/Table/Diff/Chart/Hist，旧 eGFR 标尺不再与缺项提示同时显示。
- verify_nephrology_calc.js 47/47 绿。
