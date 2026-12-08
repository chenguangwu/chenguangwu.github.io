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
