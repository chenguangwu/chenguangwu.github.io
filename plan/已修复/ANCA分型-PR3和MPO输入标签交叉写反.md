# ANCA 分型：PR3 和 MPO 输入标签交叉写反

## 问题

两个抗原选择框分别标成“抗PR3(MPO-ANCA)”和“抗MPO(PR3-ANCA)”，括号内的名称与对应抗原交叉颠倒。计算按字段 ID 分别将第一个作为 PR3、第二个作为 MPO；用户按括号名称录入报告时可能选错字段，进而得到相反的分型提示。

## 解决方案

核对并修正中英文标签、辅助说明和预设，使 PR3 与 PR3-ANCA、MPO 与 MPO-ANCA 分别对应；测试仅 PR3 阳性、仅 MPO 阳性的输入、结果及导出一致。

## 受影响的工具路径

- `tools/rheumatology/anca-classification.html`

## 修复记录（2026-12-03）

### 原问题
PR3、MPO 两个下拉框标签交叉颠倒：`抗PR3(MPO-ANCA)`、`抗MPO(PR3-ANCA)`，括号内抗原名与字段不符；用户按括号名称录入可能选错字段，得到相反分型。

### 修复位点
- `tools/rheumatology/anca-classification.html`：标签改为 `抗PR3(PR3-ANCA)`、`抗MPO(MPO-ANCA)`；
- 同步更新数据源 `i18n/tools/en/rheumatology/anca-classification.json` 中英标签键（旧 swapped 键替换为对应正确键，英文 Anti-PR3 (PR3-ANCA) / Anti-MPO (MPO-ANCA)）。

### 验证证据
- `node scripts/verify_rheumatology_calc.js anca-classification` → 1/1 通过；
- 词典 `JSON.parse` 校验通过；`python3 _build.py` 后 HTML 标签与词典译文均存活（grep=1）。

### 剩余限制
- 疾病分型与治疗提示的诊断前提、英文动态结论翻译见同目录保留待裁断卡。

### 二次修复（2026-12-03）（遗留卡深挖 · 待裁断变体）

- **复核结论：已核。** 卡内「修复记录」所列机械守卫（无效态清空旧结果/旧图/旧标尺、历史快照字段与回填同步、预设状态复位、复制降级、转义/双语、输入范围与缺测当零守卫等）对照现源码在位；对应行业 verify 基线全绿。
- **本次处置：** 未改源码。临床阈值/量表分期/剂量、工程模型前提、专业标准口径与功能增量仍按原「待裁断」保留，未动。
- **依据：** 页面 `tools/rheumatology/anca-classification.html`；本卡留存的修复位点与验证证据。本次为静态对照，未逐条真机复现。
