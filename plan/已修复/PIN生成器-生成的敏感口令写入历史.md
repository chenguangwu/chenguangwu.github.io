# PIN 生成器：敏感口令自动写入历史

- 受影响工具路径：`tools/it/pin-generator.html`

## 问题描述

生成后页面会自动将结果的前 80 个字符写入本地历史，初始化也会生成。PIN 可用于支付密码或设备激活码，明文出现在历史及其表格、导出中，会扩大凭据暴露范围。此问题与动态口令和恢复码的历史记录问题属于同类。

## 解决方案

历史、对比和导出不保存或展示 PIN，只保留确有必要的非敏感参数；提供清理本工具已有明文历史的方式，并用模拟 PIN 检查刷新、历史、表格和导出链路。
## 修复记录（2026-12-02）

### 原问题
- `__pin_generatorExtras()` 把生成结果串 `res` 作为 `rec[rk]` 写入 `TBKit.history.record`，历史表格、对比与 CSV 导出都会带出 PIN 明文。

### 修复位点
- `tools/it/pin-generator.html` extras 记录只保留非敏感参数（长度、条数、各勾选项）与通过标记 `__tbScore=1`，不再写入结果串；历史面板沿用共享 `TBKit.history` 自带的清理入口。

### 验证证据
- `node scripts/verify_it_calc.js it/pin-generator` **5/5**；探针 `PINHIST OK` 源码断言 extras 无 `rec[rk]=res`、仅留参数与通过标记。

### 剩余限制
- 桩环境 `textContent` 为空致 extras 早退，历史链路为源码形态断言；未在浏览器复核表格/导出实态；本段未重跑构建产物。
