# 凝血功能（PT_APTT）INR换算修复任务

- 工具页：`tools/clinical-lab/convert-39.html`
- 行业目录：`clinical-lab`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-06-clinical-lab-第655批-INR预设改为非结论示例

# 第655批：INR 预设改为非结论示例

## 原问题

- `tools/clinical-lab/convert-39.html` 的 PT 预设仍命名为「抗凝达标」「抗凝过量」，在没有抗凝适应症、个体目标区间等背景时给出治疗状态判断；结果区虽有「不套固定治疗区间」说明，预设名称本身仍构成反例。

## 修复位点

- 两个预设改为「示例 PT 18（非结论）」「示例 PT 30（非结论）」，英文 `Example PT 18 (not a verdict)` / `Example PT 30 (not a verdict)`；参数值保持不变，仅消除预设名称中的治疗结论。
- 结果区原有「不套固定治疗区间、需结合个体目标与适应症」的说明保留。

## 验证证据

- `python3 _build.py` 成功。
- `node scripts/verify_clinical-lab_calc.js` → 202/202。
- `node scripts/_en_i18n_probe.mjs --check clinical-lab` → 22 页 0 残留。

## 构建与门禁

已重跑 `_build.py`；第650批后全量门禁 281/281 全绿；本批相关 verify/探针全绿。

## 剩余限制

INR 参考区间、抗凝目标区间与临床结论仍待检验专业核定；本工具不采集适应症或个体目标。

---
