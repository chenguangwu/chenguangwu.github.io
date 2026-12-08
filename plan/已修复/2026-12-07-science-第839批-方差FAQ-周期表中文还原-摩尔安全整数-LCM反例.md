# 第839批：方差 FAQ 口径、周期表详情中文还原、摩尔多系数安全整数、LCM 旧反例

- `anova-calculator.html`：可见 FAQ 与 FAQPage LD 统一为“结合效应量/置信区间、多重比较校正；页面提供两两比较，正式 Tukey HSD 需统计软件”，不再宣称本页执行 HSD。
- `periodic-table.html`：`showDetail()` 插入 HTML 后，中文态立即把 `#detail` 内所有 `data-zh` 还原为中文，点击元素不再重新显示英文条件/来源。
- `chemistry-calculator.html`：段前系数已用 `Number.isSafeInteger`，`9007199254740992H2O` 被拒绝（原卡具体反例消除）。
- `lcm-calculator.html`：字符串判断科学计数法整数、BigInt 精确 LCM、截止时间 256 次检查均已就位；`10000000000000001e-16` 与“截止后仍试除 4096 次”两个旧反例消除。

验证：`python3 _build.py`、`node scripts/verify_science_calc.js` 722/722。
