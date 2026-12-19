# 第388批：训练负荷边界、谜语英文筛选与褶皱英文范围

日期：2026-12-11
行业：sports / fun / geology

## 复核卡

1. `plan/复核失败/训练负荷恢复峰值说明与模型矛盾.md`
2. `plan/复核失败/谜语生成和消歧描述超出实际功能.md`
3. `plan/复核失败/褶皱分析-标签注入与轴面模型条件.md`

## 修复

### 训练负荷

`tools/sports/training-load.html`

- 删除“最佳下次训练时机 / 最佳时机 / 最佳窗口 / 最佳叠加效应”等个体化表述，统一改为“模型估算的峰值窗口”，并标注非个体处方。
- 结果建议、复制文本、中文正文与 meta/og/twitter/JSON-LD 同步；英文改为 `model-estimated next-session window`、`not an individual training prescription`。
- 数据源：`i18n/tools/sports.json`、`i18n/tools/sports-body.json` 同步中英文简介。

### 谜语生成器

`tools/fun/riddle-generator.html`

- `resolvePool()` 英文态支持英文分类名（`Animals`/`Plants`/`Objects`/`Numbers`/`General`）与英文谜面片段匹配；无匹配仍明确提示并回退普通池，不冒充命中。
- 页面与搜索描述注明“固定题库 10 条”，并明确不做模板组合或自动消歧。
- 数据源：`i18n/tools/fun.json`、`i18n/tools/fun-body.json` 同步英文简介。

### 褶皱分析

`tools/geology/analysis-32.html`

- 英文简介由“Analyse fold geometry such as anticline or syncline...”改为只描述枢纽、轴面、翼间角与对称性，并明确仅凭两翼产状不能区分背斜/向斜，须结合地层新老关系由专业人员核验。
- 数据源：`i18n/tools/geology.json`、`i18n/tools/geology-body.json` 同步。

## 验证

- `node scripts/verify_sports_calc.js`：463/463
- `node scripts/verify_fun_calc.js`：202/202
- `node scripts/verify_geology_calc.js`：79/79
- 新增 `TLOADBOUND`、`RGENFILTER`、`FGENINTRO` 三条源码/运行态回归用例。
