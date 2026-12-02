# Chmod 权限计算器：sticky 位删除权限说明不完整

- 受影响工具路径：`tools/it/chmod-calculator.html`

## 问题描述

选择 1777 时，页面称“仅属主可删除自己的文件”，遗漏目录属主及有相应特权的进程也可能删除或重命名目录项；同时仍需满足目录的写入、搜索等权限条件。该说明容易让用户误判共享目录的删除权限。

## 解决方案

按目录 sticky 位的实际语义补充文件属主、目录属主及特权进程的例外，并说明还需满足目录权限；同步核对中英文说明，以共享临时目录举例验证。
## 修复记录（2026-12-02）

### 原问题
- 1777 sticky 提示「仅属主可删除自己的文件」，遗漏目录属主、特权进程例外，也未说明仍需目录写/执行权限。

### 修复位点
- `tools/it/chmod-calculator.html` `calc()` 的 `tips/tipsEn` 1777 条目：中文补「条目属主、目录属主或特权进程删除/重命名，且需目录写与执行权限」；英文同步 directory owner / privileged process / write and execute。tips 字典挂到 `window.__chmodTips` 供探针读取。

### 验证证据
- `verify_it_calc.js` 新增 `CHMSTICKY` 用例，断言中英双字典含例外主体与权限前提、旧文案已移除；chmod 批次全绿。

### 剩余限制
- harness 不建模真实文件系统权限判定；文案为 POSIX 语义概述。
