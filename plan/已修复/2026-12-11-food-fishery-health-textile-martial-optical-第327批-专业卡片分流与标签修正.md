# 第327批：专业口径卡片分流与两处文案/标签修正

- 日期：2026-12-11；范围：food / fishery / health / textile / martial / optical。
- `tools/optical/lens-refractive-index.html`：结果卡原标签「中心-边缘差」与实际 `recEt-ct`（边缘减中心）方向相反，改为「边缘−中心差(mm，负值表示边缘更薄)」；`D²|F|/[2000(n−1)]` 系数与镜面假设仍待光学专业推导，卡片一并移入待裁断。
- `tools/martial/kick-height.html`：简介、功能特点统一为「高度分组/参考角度，非柔韧或技术实测」；示意图说明补「示意非比例」。角度几何模型、参考轴与 ISO 7250-1 适用性仍待武术/人体测量专业核验，卡片移入待裁断。
- 其余 8 张按专业边界移入 `plan/待裁断/` 并在 `plan/待裁断清单.md` 登记：食品计算器来源、饲料可消化能模型、食材搭配两张、预产期三张、面料织缩口径。
- 验证：`verify_optical_calc.js` 168/168、`verify_general_calc.js` 436/436；`python _build.py` 后文案与标签存活。
- `plan/复核失败/` 由 952 降至 943（移出 9 张）。
