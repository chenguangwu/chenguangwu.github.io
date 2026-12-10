# 第328批：佣金口径、开槽示意、针灸复制与通信历史判定

- 日期：2026-12-11；范围：sales / optical / acupuncture / telecom / metallurgy / textile / finance / metrology。
- `tools/sales/commission-calculator.html`：三处 meta/OG/Twitter 描述与 i18n 简介由「按累计预扣法」改为「按单次收入简化估算，不含累计预扣、专项扣除与已预扣税额」；复制结果追加同口径说明，明确非申报/实发依据。
- `tools/sales/commission-calc.html`：CSV 在税后行后追加「说明」行，列明单次简化估算及未考虑的累计收入、专项扣除、已预扣税额。
- `tools/optical/edge-bevel.html`：结果标签改为「参考磨边类型（示意）」「参考尖边位置」「参考角度 / 槽规格（示意）」，结果提示明确「不是加工规范」，须按镜框沟槽、局部厚度、设备与材料由加工人员核定；i18n 简介同步去掉「便于设定车房参数」。
- `tools/acupuncture/tuina-frequency.html`：`copyResult()` 复制前复用主计算的时长 1–60 整数校验，非法时刷新提示并阻止复制，不再输出与主结果矛盾的建议。
- `tools/telecom/path-loss.html`、`estimate-9.html`：评分改为四态（0 无效、-1 低于门限、1 满足、2 未判定/未填门限）；历史渲染优先用结果文本重算判定，旧分数不再把未判定或低于门限显示成「通过」，CSV 同步。
- `tools/metallurgy/steel-calc-1.html`：βf 校验移入角焊缝分支，对接焊缝不再被禁用的 βf 阻止；受力模型与规范适用性移入待裁断。
- 验证：sales 29/29、acupuncture 40/40、telecom 40/40、metallurgy 37/37、optical 168/168（同步更新开槽用例期望）；`python _build.py` 后关键串存活。
- Puppeteer：通信评分 `低于门限=-1 / 满足=1 / 未判定=2 / 无效=0`；钢构对接 + βf=0 可算、切回角焊缝报 βf 错误；针灸时长 1.5 时 `copyText` 未被调用且显示整数提示。
- 删除卡片：镜片开槽工艺参数缺少条件、销售佣金个税口径、针灸次数时长、通信路径损耗评级；针织克重、钢构模型、GRR 系数、退休模型移入待裁断。
