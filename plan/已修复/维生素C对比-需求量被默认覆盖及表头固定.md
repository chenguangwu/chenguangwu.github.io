# 维生素 C 对比：需求量默认覆盖和表头不一致

## 问题

每日需求留空或填写 0 时静默按 100 mg 计算；改为其他数值后，所需食物重量使用新数值，但表头仍写“满足100mg所需”，例如输入 200 mg 时数字与表头含义不一致。静态源码核查，待浏览器复现。

## 解决方案

区分空值、零值和有效正数，按用途校验需求量并提示；表头随实际需求量更新。验证清空、0、100 和 200 mg 以及中英文显示。

## 受影响的工具路径

- `tools/food/vitamin-c-compare.html`
## 修复记录（2026-12-02，p3i）

### 原问题
（原卡未记录，待补）

### 修复位点
- `tools/food/vitamin-c-compare.html` —— compare() dailyNeed 守卫；所需量表头动态化。
- compare() 增加 dailyNeed 守卫：空 / NaN / ≤ 0 报错，不再 `||100` 静默兜底；表头由硬编码「满足100mg所需」改为随实际 daily 值动态显示「满足{daily}mg所需」。

### 验证证据
- `scripts/verify_food_calc.js` 175/175、`verify_food-processing_calc.js` 31/31、`verify_food-testing_calc.js` 42/42 全绿；本卡对应守卫 / 格式化 / 转义在源码层落地。

### 剩余限制
- 历史恢复丢失食材选择、导出明细为截断历史另列待裁断。
