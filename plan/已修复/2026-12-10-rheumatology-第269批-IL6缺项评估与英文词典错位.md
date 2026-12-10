# 2026-12-10 第269批：IL-6 缺项评估/非法值/英文词典错位/预期CRP宣称

工具：`tools/rheumatology/il6-inflammation.html`、`i18n/tools/en/rheumatology/il6-inflammation.json`、`i18n/tools/content_deepdive.json`
脚本：`scripts/apply_il6_batch269.py`（幂等；标记 IL6-B269）
复核失败卡：5 张（4 张修复、1 张移待裁断）

## 修复内容

1. **缺失指标被默认为零/仍出完整分级（卡1）**
   - 新增可选指标（ESR/铁蛋白/血小板/纤维蛋白原）非空但非有限值或负值时报错，不再静默跳过；
   - 四项任一留空时，炎症负荷等级改为「不完整评估（缺项：…）：评分仅覆盖已填项」，配色转灰，不再输出「轻度/无炎症」等完整分级；
   - 明细表继续显示「未提供」，与等级标注一致。
2. **抗 IL-6 药物名称与适用人群（卡2）**
   - 词典 index 25–67 值整体错位一位已纠正（见第 3 点），`Castleman病(HIV阴性/HHV-8阴性)` 不再误译为 `Siltuximab`；
   - Castleman 建议补「HIV 阴性、HHV-8 阴性（获批人群）」限定（中英文同步）。
3. **英文结果仍含中文及错误翻译（卡3）**
   - 根因：`map` 从第 25 项起 `value(i)=trans(key(i-1))`，直到第 67 项，导致「重度炎症→Infection/sepsis」「靶点→📋 IL-6-Targeted Therapy Indications」「司妥昔单抗→Castleman disease…」等成片错译；
   - 已将 25–66 值上移一位、67 补「About the IL-6 (Cytokine) & Inflammation Assessor」，索引 68 起原本正确不动；
   - 新增英文态回归用例：动态结果全英文且含 `Incomplete assessment`。
4. **FAQ/示例宣称「预期 CRP=min(IL6×1.5,200)」但从未参与判断（卡5）**
   - 删除未使用的 `crpExpected` 变量；
   - FAQ 改为「一致性按 IL-6 与 CRP 固定阈值组合判断（IL-6≥20 且 CRP<10；IL-6<7 且 CRP≥10），不预测具体 CRP 数值」；FAQPage JSON-LD、深解析 JSON 示例与 FAQ 同步；
   - 「IL-6 与 CRP 同时升高 = 经典通路激活」改为「与 IL-6 驱动炎症相符，通路归因需结合临床」。
5. **自定义评分直接触发统一免疫抑制方案（卡4）→ 移待裁断**
   - 已先做无争议的安全降级：删除「托珠单抗 8 mg/kg」固定剂量，改为「由专科评估是否启动激素冲击/IL-6 抑制剂，药物与剂量由专科决定」；
   - `inflamScore≥8` 的评分模型来源、CRS「10 倍正常上限」紧急用药条件仍属临床口径，移 `plan/待裁断/`。

## 验证

- `node scripts/verify_rheumatology_calc.js` → **77/77**（新增 3 条：缺项标注、可选指标负值报错、英文态无中文）。
- `python _build.py` 后复查：`不完整评估`（416 行）、`HIV-negative`（428 行）存活，`crpExpected`、`8 mg/kg`、`预期 CRP` 全站 0 命中。
- 未跑：英文真机探针（留待本批收口后随全量门禁执行）。
