# 第340批：热传递描述区分速率与总热量、关键帧示例复核

日期：2026-12-11

## 修复
- `i18n/tools/science.json`、`i18n/tools/en/_common.json`、`i18n/tools/en/science/heat-transfer-calculator.json`
  - 简介与描述由「按 Q=mcΔT 计算传导、对流与辐射的热量传递」改为「支持传导、对流、辐射三种传热速率，并按 Q=mcΔT 另算比热容总热量」；构建后的 description / og / twitter / JSON-LD 四处元数据同步更新。
- `tools/design/generator-10.html` 复核：深度解析标题已为「CSS动画生成器（8种内置模板批量出码）」，不再出现「关键帧可视化 / 0→360deg」输入要求；原卡所述回退在当前源码不存在。

## 验证
- `node scripts/verify_science_calc.js`：750/750 通过；新增 `HEATDESC` 源码锁，要求页面无旧文案且含「三种传热速率」「另算比热容总热量」。
- `node scripts/verify_design_calc.js`：537/537 通过。
- `python _build.py` 已重建；构建后页面无旧描述。
- 未做热力学专业复核；本轮只统一页面说明与实际计算模式。

## 分流
- 无。热传递卡修复删除；关键帧卡经复核为已修复，删除。
