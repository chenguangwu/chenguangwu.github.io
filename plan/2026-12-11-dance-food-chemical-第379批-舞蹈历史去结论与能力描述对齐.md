# 第379批：舞蹈历史去结论、菜谱筛选原因、苗木能力描述对齐

## 已修复

- `tools/dance/tester-4.html`、`tools/dance/flexibility-test.html`、`tools/dance/partner-distance.html`
  - 历史表移除「通过/未通过」结论列与 0/1「有效性趋势」；不再读取 `__tbScore` 渲染。
  - 保留有语义的历史曲线：分别绘制历史成绩输入、前伸输入、臂展输入，标题不再声称能力判定。
  - 旧记录中的 `__tbScore` 仅用于恢复时跳过，不显示。
- `tools/food/recipe-generator.html`
  - 精确主料存在但被菜系/难度/做法/时间筛选排除时，提示改为「有使用该主料的菜谱，但被当前筛选排除」，并提供「清除筛选」按钮。
  - 只有库中确实没有该主料菜谱时，才显示「未找到使用该食材的菜谱」与同类替代入口。
- `tools/chemical/miaomu-guige-zhiliang-yanshou-biaozhun.html` + 数据源
  - `i18n/tools/content_deepdive.json` 与 `i18n/tools/chemical-body.json` 改为实际能力：三项株数→合格率/规格符合率/加权示例得分；删除胸径/苗高/冠幅判Ⅱ级苗的宣称。
  - 页面场景与功能特点同步为批次抽检、合同权重复算、内部自检；保留不替代正式验收声明。

## 验证

- `scripts/verify_dance_calc.js`：33/33（新增 `DANCEHIST`，三页不得出现 Verdict/有效性趋势/读取 `__tbScore`）。
- `scripts/verify_food_calc.js`：215/215（新增鲈鱼+川菜筛选排除用例，断言筛选原因与清除筛选入口）。
- `scripts/verify_chemical_calc.js`：63/63（新增 `MIAOMUDESC`，旧判级描述 0 处、实际能力描述存在）。
- `python _build.py`：成功。
- `python scripts/_ux_baseline.py --gate`：8.68 → 8.68（舞蹈页补回语义输入曲线后无回退）。
