# 第348批：斜抛45° FAQ 前提与 UTM 纬度边界容差

日期：2026-12-11

## 修复项

### science/projectile-range
- 页面支持发射点与落地点高度差 `h₀`，但 FAQPage JSON-LD 与可见 FAQ 仍无条件称「同初速下 45° 射程最大」。
- 数据源 `i18n/tools/content_deepdive.json` 的 FAQ 改为「45° 总是最远？——仅在同一初速、发射点与落地点等高且不计空气阻力时，45° 射程最大；存在高度差时需按 h₀ 重新计算，45° 不一定最远。」
- 英文第三层字典同步新问句与译文；构建后可见 FAQ 与 JSON-LD 一致。

### science/astronomy-toolkit
- 正算纬度守卫接受 −80°~84°，反算守卫按精确比较 `result.lat < -80 || > 84`，浮点回算的 1e-15 级误差会把合法边界判为越界。
- 正反算两处边界均加 `1e-9` 容差：`lat < -80-1e-9 || lat > 84+1e-9`，边界内邻点不再误拒。

## 验证
- `node scripts/verify_science_calc.js` → 755/755
- 新增 `PROJFAQ`、`UTMTOL` 源码锁；构建后 FAQ 可见文本与 JSON-LD 均为新口径。
- `python _build.py` 已重建。

## 卡片
- 删除 science 第88批、第99批两张综合卡
- `plan/复核失败/`：883 → 881
