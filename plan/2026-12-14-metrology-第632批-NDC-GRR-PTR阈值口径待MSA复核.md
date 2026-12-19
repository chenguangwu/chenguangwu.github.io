# 复核失败：NDC 类别规则、≥5 判据与 GRR/PTR 阈值口径待 MSA 复核

> 原卡：`plan/metrology/NDC-负变差及零分母处理.md`、`plan/metrology/GRR百分比-公差剩余误称非GRR占比.md`、`plan/metrology/精度公差比-输入和零倒数.md`、`plan/metrology/精度公差比-阈值说明互相矛盾.md`
> 归档日期：2026-12-07；分片：计量；分支：fix/auto-metrology

## 结论
负变差/零分母/表外回退等工程缺陷已收口，阈值在页面内已统一为同一套三档参考口径；但 NDC 整数类别规则、NDC≥5 接受判据、%GRR/PTR 的分母口径（公差 vs 总变异）与 10%/30% 阈值的适用条件，须由 MSA 专业人员对照 AIAG 标准核实，分片不把阈值写成普适规则。

## 已在页面完成的工程收口（源码确认 + 真机 15/15）
- `tools/metrology/ndc-number.html`：PV 非负、GRR>0；PV=0 时 GRR 占过程变差比 `—`；负 PV/零 GRR 拒绝；辅助表/历史复用主校验。
- `tools/metrology/grr-percent.html`：GRR 非负、Tol>0；GRR=0 时公差与 GRR 比 `—`；原「非 GRR 占比」改标「公差剩余相对差（有符号，非其他变差占比）」；深例/FAQ 明确本页以公差为分母（P/T 口径），总变异口径需另测。
- `tools/metrology/precision-tolerance-ratio.html`：s 非负、Tol>0；s=0 时公差与标准差比、PTR 倒数 `—`；图表/扫描表/正文/FAQ 统一为三档参考阈值：PTR<0.1 优、0.1–0.3 临界、>0.3 不可接受。

## 待专业裁断（未写成定论）
1. NDC 可区分类别数的取整规则（向下取整）、最小类别数，以及 NDC≥5 作为接受判据的标准出处与适用范围。
2. %GRR/PTR 以公差带为分母（P/T）与以总变异为分母（%GRR Study Var）两种口径的适用场景；页面当前只实现公差口径，未接入总变异输入。
3. <10% 优、10–30% 有条件接受、>30% 不可接受三档阈值是否适用于本工具的测量对象；汽车行业 MSA 与其他行业口径是否存在差异。
4. 「公差剩余相对差 = 1 − %GRR/100」仅是有符号算术差，不能推断其他变差组成；是否保留该派生量及其命名需专业确认。

## 证据
- 页面：`tools/metrology/ndc-number.html`、`tools/metrology/grr-percent.html`、`tools/metrology/precision-tolerance-ratio.html`。
- 参考：AIAG MSA 手册 GRR/NDC 章节；JCGM 100:2008 (GUM) 不确定度表达条款。

## 未覆盖面
- 未实现总变异（TV）口径的 %GRR 计算与输入；未核对各阈值在具体行业/量具上的适用性。

## 专业裁断（第771批）

**结论：按 AIAG MSA 第4版（汽车行业）口径统一 NDC、公差口径 P/T（页面沿用 %GRR 名称）与 PTR 定义，明确取整、分母与适用边界，不把行业参考阈值写成普适规则。**

- NDC：`NDC = 1.41 × PV / GRR`，按通行做法向下取整（截去小数，页面保留 2 位显示）；PV 与 GRR 须同口径（同用标准差 σ 或同用研究变差 6σ，比值不变）。AIAG MSA 第4版惯例以 NDC ≥ 5 作为测量系统分辨力可接受参考（常用于 SPC/过程能力研究）；NDC 2–4 可结合应用、风险与成本有条件使用；NDC < 2 无法有效区分。非汽车行业或客户特定要求可不同，页面不作硬性合格判定；图表由“下限判据 5”改为“AIAG 惯例参考 5”。
- %GRR 页：原页面 `GRR/Tol×100%` 实为公差口径 P/T 比（%Tolerance），并非 AIAG 以总变异 TV 为分母的 %GRR/%Study Variation（`%SV=6σ_GRR/TV×100%`，需另测 PV/TV）。已明确：若输入 GRR 为研究变差 6σ_GRR（AIAG 常用），则 P/T=6σ_GRR/Tol×100%；若输入为 σ_GRR 须先乘 6 或改用 PTR 页；两种口径不能混用。“公差剩余相对差”保留为 `1−P/T/100` 有符号算术差，页面标注不等于其他变差占比（可为负）。阈值仅作 AIAG MSA 第4版汽车等行业参考：<10% 可接受、10–30% 有条件接受、>30% 不可接受。
- PTR：`PTR = 6s/Tol` 即公差口径 P/T（6σ_GRR/Tol）；阈值统一为 PTR<0.10（<10%）可接受、0.10–0.30（10–30%）有条件接受、>0.30（>30%）不可接受，删除矛盾表述“推荐 ≤10%–25%”；动态扫描分档由“优/临界”改为“可接受/有条件接受/不可接受”，并声明汽车等行业参考、其他行业或客户可更严。
- 修改：`tools/metrology/ndc-number.html`、`grr-percent.html`、`precision-tolerance-ratio.html`；`i18n/tools/metrology.json` intro 源（meta 描述由构建注入）；`i18n/tools/content_deepdive.json` FAQ/示例；三份英文第三层字典；`scripts/verify_metrology_calc.js` 新增 TB771 源码守卫，136/136 通过；构建后三页 EN 探针 0 残留。
