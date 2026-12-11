# 第415批：统计整数参数精确校验与折线图负值纵轴

日期：2026-12-11　行业：general、materials（共享图表）

## 修复位点

- `tools/general/calc-stats-1.html`
  - 新增 `__isNonNegIntRaw(id)`：按原始字符串判空并用 `^\d+(\.0+)?$` 精确校验非负整数，`1.0000000000000001` 不再被 `Number()` 舍入成 1 通过。
  - 泊松 k 留空时不再按 `Number('')=0` 计算，提示“k 须为 0–100000 的非负整数（不接受小数）；k 留空时也不计算”。
  - 二项 n、k 同样先做原始字符串整数校验，留空或小数直接提示，不输出概率。
- `js/chart.js`
  - `drawLine` 纵轴范围改为同时取数据最大/最小值（含 0），`min` 默认数据最小值、`max` 默认 `niceMax(max(dataMax,0))`，刻度与 y 映射统一使用 `span=max-min`。
  - 正向数据行为不变（min 仍为 0），负值/全负序列不再落到零下绘图区外；支持 `cfg.min` / `cfg.max` 显式覆盖。

## 验证

- `node scripts/verify_general_calc.js general/calc-stats-1` → 8/8（新增 k 留空、高精度小数两用例）。
- `node scripts/verify_materials_calc.js` → 191/191（新增图表负值纵轴源码锁；负膨胀系数结果 −2.070 用例保持）。
- `node --check js/chart.js` 通过。

## 剩余限制

- 图表为 Canvas 手绘，未做浏览器像素级视觉回归；纵轴范围已按带符号数据计算。
- 材料模型适用前提与经验系数仍以专业标准为准，本批未新增标准依据。
