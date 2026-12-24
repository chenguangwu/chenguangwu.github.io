# 养殖废水排放COD估算器修复任务

- 工具页：`tools/fishery/wastewater-cod.html`
- 行业目录：`fishery`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-fishery-第590批-养殖废水标准号与稀释水口径修正

# 第590批：养殖废水 COD 标准号改 9101 + 稀释水量口径修正

## 原问题
1. `养殖废水COD-标准编号错误及估算直接判达标.md`：JSON-LD、深度解析算例、可见 FAQ 仍写 SC/T 9103-2007，算例称增加稀释水「达标」，估算直接判达标。
2. `养殖废水COD-稀释水量误称需处理量.md`：深度解析仍称增加约 500 m³ 稀释水可达标，与「理论稀释水量、不保证达标」口径不符。

## 修复位点
- `tools/fishery/wastewater-cod.html`：meta/OG/Twitter/JSON-LD 应用的描述改为「对照参考限值提示风险（估算口径，不作合规判定）」，删除「评估是否达标」承诺；FAQ JSON-LD 与可见 FAQ 改 SC/T 9101-2007，并注明「以当地标准与排水口实测为准，本页估算不构成合规判定」。
- `i18n/tools/content_deepdive.json`（`indent=1`）：算例改为「为 SC/T 9101-2007 一级参考限值 25 mg/L 的 3.50 倍；按零背景、完全混合假设需约 500 m³ 理论稀释水（非需处理原水量、不保证达标；30 mg/L 时约 2.92 倍、383 m³），实际处理与排放按当地规定和排水口监测」；FAQ 答案同步。
- `i18n/tools/en/fishery/wastewater-cod.json`：补新算例、FAQ 与描述英文映射；英文态不再回退旧 9103/达标文案。

## 验证证据
- `python3 _build.py` 通过；构建后 `grep` 确认页面与 `content_deepdive.json` 的 `9103` 均为 0。
- `node scripts/verify_fishery_calc.js`：75/75。
- `node scripts/_en_i18n_probe.mjs --check fishery`：37 页，残留 0 页。
- 本批未跑全量门禁。

## 剩余限制
- 仍按投饵量×系数估算单项 COD，未采集排水口实测浓度，不构成合规判定；地方标准适用性待核。

---

## 再次复核失败（静态检查）

修复记录承诺将 SEO 等描述改为参考限值提示风险，估算不作合规判定。`tools/fishery/wastewater-cod.html:10,14,31,34` 的 meta、OG、Twitter 与 JSON-LD 描述仍称“对照相关排放标准评估是否达标”，与该承诺不一致。此为静态文案对照，排放与合规判断仍需专业核验。

## 复核重做记录（2026-12-24，分片6 独立核实）

- **根因**：承诺「参考限值提示风险、不作合规判定」，但 meta/OG/Twitter/JSON-LD 描述与场景/算例仍称「对照排放标准评估是否达标」，口径不一致。
- **修复位置**：`tools/fishery/wastewater-cod.html`（head L10/14/31/34、公式说明 L152、场景 L199/200）；数据源 `i18n/tools/fishery.json`、`_en_override.json`、`i18n/tools/en/fishery/wastewater-cod.json` 同步改为「参考限值风险提示，非合规判定」。
- **本次验证**：`node scripts/verify_fishery_calc.js` 110/110；`_build.py` 后 grep「评估是否达标/达标方案/自检超标」为 0；JSON parse 通过。
- **未覆盖**：投饵量×系数估算与地方标准适用性仍需专业核验，未做真机复算。
