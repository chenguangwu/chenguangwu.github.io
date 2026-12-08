# ANCA 分型：靶抗原阴性误称未检测

## 问题

PR3、MPO 两个下拉框只有阳性和阴性。两项都选阴性、IIF 选 cANCA 或 pANCA 时，结果仍称“未做/未确认靶抗原”，下方检测结果却明确显示两个抗体阴性。默认值即是这种组合，已检测阴性和未检测被混在一起，结果内部相互矛盾。

## 解决方案

提供未检测选项并与阴性分开；当两项确为阴性时如实展示 IIF 阳性与抗原检测阴性结果，不把荧光模式推定为已确认抗原。由专业人员复核不一致的提示，并覆盖 cANCA、pANCA 与各抗原状态的组合。

## 受影响的工具路径

- `tools/rheumatology/anca-classification.html`

## 修复记录（2026-12-03）

### 原问题
PR3/MPO 下拉只有阳性/阴性；两项都选阴性、IIF 为 cANCA/pANCA 时，结果仍称「未做/未确认靶抗原」，与下方「两个抗体阴性」自相矛盾——已检测阴性和未检测被混为一谈。

### 修复位点
`tools/rheumatology/anca-classification.html`：
- PR3、MPO 下拉新增「未检测」选项（value=na）；
- 分型分支区分：两项均已检测（非 na）而阴性时显示「cANCA/pANCA 阳性，PR3/MPO 检测阴性」；仍为未检测时才保留「未做/未确认靶抗原」；
- 检测结果清单 ELISA 状态支持「未检测」显示。

### 验证证据
- `node scripts/verify_rheumatology_calc.js anca-classification` → 1/1 通过（pANCA → 疑似MPO 锚点未回归）；词典 JSON 校验通过；全量 53/53。

### 剩余限制
- 未检测/阴性/阳性在 IIF 与抗原各组合下的不一致提示，仍需凝血/风湿专科复核；英文动态翻译待补。
