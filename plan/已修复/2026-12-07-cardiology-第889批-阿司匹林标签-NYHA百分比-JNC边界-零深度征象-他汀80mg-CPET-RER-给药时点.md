# 第889批：心内科 12 张

## 实质修复

- `aspirin-prevention`：40–49 岁低风险分支补齐 `adviceLabel`（“不推荐”），消除建议卡 `undefined`；建议卡与正文一致。
- `nyha-classification`：百分比改为真实比值 `walk/550×100%`，仅进度条封顶 100%；750m 显示 136% 而非 100%，并注明“进度条封顶、非个体预测正常值”。
- `calc-1`（JNC 简化分级）：界面与计算边界统一为 SBP 90–300、DBP 60–200，且 SBP 必须严格高于 DBP；过低、相等、越界读数提示复测并由临床评估，不再把 40/25 标为正常或 120/120 判 2 级。
- `pericardial-effusion`：深度 0 时先检查已勾选征象；0 mm 与任一阳性征象并存时保留发现并提示重新核对超声/临床，不再用“未见积液”抹去低血压等阳性信息。
- `statin-dose`：辛伐他汀 80mg 由“禁用”改为“美国 FDA 标签限制，仅限已长期耐受且无肌毒性证据者，不作起始剂量”，并提示核对当地说明书。
- `cpet-analysis`：通气阈改由 V-slope、VE/VCO₂ 等判读，说明部分人 RER<1.0 也可出现；删除“不依赖乳酸的上限”“比峰值更安全可保”；RER≈1.10 改为努力程度线索，不作为唯一门槛或质量保证。
- `ambulatory-bp`：删除由非杓/反杓/晨峰直接给出的睡前或晨起前给药建议，改为携带完整 ABPM 资料由医生个体化决定，并注明 TIME 试验未显示常规早晚服药在主要心血管结局上的差异。

## 英文残留复核归档

`pericardial-effusion`、`aortic-dissection`、`antiarrhythmic-class`、`nyha-classification`、`calc-1` 五页动态结果与错误提示均已有 `en` 分支；原卡描述的中文残留已不存在，按源码复核归档，未逐页浏览器截图。

## 验证

- `python3 _build.py` 通过。
- `node scripts/verify_cardiology_calc.js`：150/150；同步更新 JNC 边界两条旧期望（“不低于”→“高于”、30–300/20–200→90–300/60–200）。
