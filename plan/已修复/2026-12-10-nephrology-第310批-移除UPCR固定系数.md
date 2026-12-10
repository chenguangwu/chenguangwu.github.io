# 2026-12-10 第310批 nephrology：移除 UPCR 固定系数换算

## 卡片
`plan/复核失败/24小时尿蛋白-FAQ以固定系数换算UPCR缺依据.md`（已修复）

## 修复（tools/nephrology/proteinuria-24h.html）
- 可见 FAQ 与 FAQPage JSON-LD 同步删除「UPCR≈0.7×24h g/24h，可作筛查替代」。
- 改为：UPCR 是尿蛋白与尿肌酐的比值（mg/mg 或 mg/mmol），受个体肌酐排泄与留尿是否完整影响；缺少同步尿肌酐时不能用固定系数由 24h 总量换算，两者不能互相替代筛查。
- 不引入新的阈值或系数，只删除无来源换算并说明限制。

## 验证
- `node --check scripts/verify_nephrology_calc.js` 通过；`node scripts/verify_nephrology_calc.js` **95/95**（新增源码守卫：无 `UPCR≈0.7`，含比值定义与替代限制）。
- `python _build.py` 已重建；英文第三层字典同步该 FAQ 键。
- 未做浏览器/三语言实测；UPCR 与 24h 总量的临床换算边界仍以肾科核定为准。
