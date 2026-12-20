# 2026-12-10 第270批：eGFR 两页版本口径、单位切换、单次分期措辞与语言重算

文件：`tools/healthcare/egfr.html`、`tools/nephrology/calc-1.html`
脚本：`scripts/apply_egfr_batch270.py`（幂等，标记 E270）
复核失败卡：4 张（全部修复）

## 修复内容

1. **eGFR（healthcare/egfr.html）2009 与 2021 口径混淆（卡1）**
   - 公式说明改为「把种族系数置 1 只去掉 2009 方程的种族项，并不等于采用 CKD-EPI 2021 方程（2021 版系数不同，同输入结果会有差异）；本页只提供 2009 版」；
   - 页面仍使用 141 / −1.209 / 0.993 / 1.018 + 可选 1.159，未改计算。
2. **nephrology/calc-1 单位切换提示缺失（卡3）**
   - 新增 `#unitHint` 行：切换单位后显示「已切换单位：肌酐已清空，请按新单位重新填写。」（英文同步），不再只给通用必填提示；
   - 原生校验与业务校验对齐：`scrValue` 改 `min="0.01" required`、`age` 加 `required`，计算侧改为 `!(scrVal > 0)`，0 与空值不再出现「原生通过、计算拒绝」的分裂。
3. **单次 eGFR 直接标作 CKD 分期（卡2）**
   - 结果标签由「CKD 分期」改为「eGFR G 类别」，并追加「单次 eGFR 只反映 G 类别；CKD 诊断需持续 ≥3 个月并存在肾损伤标志」；
   - G1 描述由「若存在肾损伤标志仍属 CKD」改为「单次结果不诊断 CKD」；KDIGO G 阈值未改（属标准区间，不涉裁断）。
4. **语言切换未重算（卡4）**
   - 新增 `toolbox:langchange` 监听：`__calc_1_skip=true` 下重算结果并重绘历史表，避免额外写入一条历史。

## 验证

- `node scripts/verify_nephrology_calc.js` → **84/84**（新增 3 条：单位切换提示语、G 类别与单次提示、langchange 源码哨兵；同步更新原 calc-1 用例的分期标签断言）。
- `python _build.py` 后复查：`unitHint`、`eGFR G 类别：`、`单次 eGFR`、`toolbox:langchange`、`min="0.01"` 均存活；`tools/healthcare/egfr.html` 的 2009/2021 说明已更新。
- 未跑：英文真机探针（随收口全量门禁执行）。
