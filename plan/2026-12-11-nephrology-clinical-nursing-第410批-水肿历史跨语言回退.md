# 第410批：水肿历史跨语言回退与输液跨语言归档

日期：2026-12-11　行业：nephrology / clinical-nursing

## 修复位点

- `tools/nephrology/edema-grading.html`
  - 共享历史渲染结果列由 `it.d[rk]` 改为 `it.d[rk] || it.d['结果'] || it.d['Result']`：中文保存后切英文（或反向），历史表与基于该表的 CSV 不再出现空结果列，能读到原语言记录。
  - `node scripts/verify_nephrology_calc.js edema-grading` → 9/9。
  - 剩余限制：回退显示的是保存时语言文本，不是按当前语言重新翻译。

- `tools/clinical-nursing/iv-drip-rate.html`
  - 复核确认历史渲染与导出已在 610 行使用 `it.d[rk] || it.d['结果'] || it.d['Result']`，跨语言不再为空。
  - 但保存时同一份 `res` 写入两个语言键，切语言后仍显示原语言文本；要按当前语言重建“总量/输注时间/滴速/泵速”需保存数值并重排文案，涉及 CSV 列与旧记录兼容，已移入 `plan/待裁断/2026-12-11-第410批-输液滴速跨语言结构化结果.md`。

## 验证

- nephrology `edema-grading` 9/9。
- 未做浏览器下载；水肿回退为源码级单行守卫，导出复用同一渲染表。

## 剩余限制

- 两页均未做真正的当前语言重译/结构化字段，只保证跨语言历史不为空。
