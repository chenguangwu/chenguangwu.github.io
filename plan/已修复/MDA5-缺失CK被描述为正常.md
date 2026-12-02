# MDA5：缺失 CK 被显示为正常或偏低

## 问题描述

CK 输入清空后通过 `parseFloat(...) || 0` 变成 0，结果区写成“CK：0 U/L（正常/偏低，MDA5+典型）”；即使抗体结果为阴性，也仍使用 MDA5 阳性措辞。源码静态核查，浏览器及医学用语待复验。

## 解决方案

将未检测和实际测量值分开，只有数值有效时才按参考区间描述；相关文字应符合所选抗体状态，检查其他可选检验项及复制导出。

## 受影响工具路径

- `tools/rheumatology/mda5-antibody.html`

## 修复记录（2026-12-03）

### 原问题
CK 清空后 `parseFloat(...) || 0` 变成 0，结果写「CK：0 U/L（正常/偏低，MDA5+典型）」；即使抗体阴性也沿用 MDA5 阳性措辞，缺失被当作测得的 0。

### 修复位点
`tools/rheumatology/mda5-antibody.html`：
- CK 留空解析为未知态，明细显示「未提供」而非 0；
- 低 CK 描述仅在 CK 有效且抗体阳性时使用「MDA5+典型」，抗体阴性只写「正常/偏低」；低 CK 评分项同样以 CK 有效为前提。

### 验证证据
- `node scripts/verify_rheumatology_calc.js mda5-antibody` → 2/2；语法检查通过。

### 剩余限制
- CK 参考区间与 MDA5 典型低 CK 的临床判读需专科核对。
