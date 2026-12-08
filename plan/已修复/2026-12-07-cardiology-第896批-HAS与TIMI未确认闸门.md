# 第896批：心内科 2 张

- `has-bled`：新增“我已核对肝功能、肾功能、药物与酒精”确认框（默认未勾选）；未确认时只显示“未勾选按未知处理，不当作确定 0 分”，不输出总分/图表。选全五组“否”但未确认四类未知项时不再直接得 0 分。
- `timi-score`：NSTE 与 STEMI 两个标签各新增“我已逐项确认 7/8 项”确认框（默认未勾选）；未确认时只提示缺项，不生成确定总分、低危或事件率结论。修复确认闸门结果容器 id（`result-nste`/`result-stemi`）。
- `calc-3`（独立 STEMI TIMI 页）：新增“我已逐项确认 8 项”确认框；未确认不生成总分/风险；同步修复 8 项默认未选被当作“否”的入口。

验证：`python3 _build.py` 通过，`node scripts/verify_cardiology_calc.js` 150/150；回归用例为 HAS/TIMI/calc-3 补 `factorsConfirmed`/`n_confirmed`/`s_confirmed`/`confirmed` 勾选。
