# dermatology 第2批：守卫/陈旧状态/重置同步/复制完整性 + 待裁断归档

日期：2026-12-02
分支：`fix/p4o`
worktree：`/tmp/tb-p4`
范围：`plan/dermatology/` 26 张卡片（含本批与第1批遗留复核）
用例：`scripts/verify_dermatology_calc.js`（基线 63/63，改动后回归仍 63/63）

## 一、确定性修复（源码已改）

### 1. SCORAD 单个主观项缺失仍按 0 分计入 — `tools/dermatology/scorad-index.html`
- 位点：`calc()` / `copyResult()` 主观项 c1/c2 解析。
- 改动：主观项留空不再按 0 计；新增 `__scoradNum(id)`（空→null、非法→NaN、校验 0–10）；缺项出「请填写必要的输入参数后再计算」提示，越界报错；复制同守卫。

### 2. SALT 零脱发仍显示轻度斑秃 / 全头八成预设与实际输入不符 — `tools/dermatology/salt-alopecia.html`
- 位点：`calc()` 守卫、预设填充。
- 改动：`salt<=0` 独立分支显示「未记录/本次未录入头皮脱发面积，不推断分级或治疗」；「全头 80% + 甲改变」预设四区 top/back/right/left 由 40/20/10/10 改为 80/80/80/80，与标签一致。

### 3. 皮肤镜 ABCD 清空边界数自动恢复为零 — `tools/dermatology/dermatoscopy-abcd.html`
- 位点：`borderScore` 解析、`copyResult()`。
- 改动：边界中断象限数限 0–8 整数（正则 `/^\d+$/`），空/非整数/越界报错返回；不再 `||0` 写回输入、不再 `Math.min/Math.max` 静默夹逼；复制同守卫。

### 4. 甲癣评分转为阴性时保留上次参考标尺 — `tools/dermatology/onychomycosis-grading.html`
- 位点：`calc()` 镜检阴性分支。
- 改动：`micro===0` 阴性分支时清空 `#resultRefBar` 旧参考标尺（原仅 micro>0 才重绘，阴性残留阳性标尺）。

### 5. GAGS 重置后默认提示与输入不一致 — `tools/dermatology/gags-acne.html`
- 位点：`resetAll()`。
- 改动：原把六区全置 0，但未评估提示固定写「前额/右颊/左颊暂为 2 分」；改为重置恢复初始默认 `['2','2','2','0','0','0']`，与提示一致。

### 6. PASI 重置值与初始值不一致 — `tools/dermatology/pasi-score.html`
- 位点：`resetAll()` 面积项。
- 改动：原把所有面积项 `_a` 置 1；头颈 `h_a` 初始 HTML 默认 0，改为面积项 `h_a='0'`、其余 `u_a/t_a/l_a='1'`。

### 7. 多汗症全身多汗警示被原发提示覆盖 — `tools/dermatology/hdss-hyperhidrosis.html`
- 位点：`calc()` 警示分支。
- 改动：全身/夜间多汗警示原条件 `warn&&!primary`，被原发特征静默抑制；改为 `warn` 独立展示，`primary&&warn` 并存时给「组合不典型，建议综合评估并排查继发性」文案。

### 8. 脂溢性皮炎预设没有切换评估状态 — `tools/dermatology/seborrheic-dermatitis.html`
- 位点：`preset.bar` 回调。
- 改动：回调原只 `calc()` 未置 `__scaleDirty=true`；改为 `function(){ __scaleDirty=true; calc(); }`。（注：本页 `__scaleDirty` 当前未在 calc 内读取，属状态一致性补标。）

### 9. 玫瑰糠疹复制丢失核心特征与判断 — `tools/dermatology/pityriasis-rosea.html`
- 位点：`copyResult()`。
- 改动：原只输出「符合 N/10 项特征」；改为重算核心特征数、likelihood 分级、已选特征简称列表（10 项中文 labels 内置）。

### 10. 烧伤面积非法值仍生成分级和补液估算 — `tools/dermatology/calc-1.html`
- 位点：`calc()` 部位面积校验。
- 改动：各部位面积非法/负/超体表上限/合计 >100% 均拒绝分级与补液，不再静默跳过/夹逼；「儿童 15% 烧伤」预设数值改为 head5/armR3/armL3/legR4（合计 15%，在儿童上限内）。

### 11. 麻风分级预设覆盖已选级别且高亮矛盾 — `tools/dermatology/leprosy-grading.html`
- 位点：`__presetFillGrades()`。
- 改动：原手足/眼任一未选时把两项都设 0、给两组首项加高亮但未先清旧高亮；改为先清两组全部旧 active，再高亮首项并同步 `handGrade=0/eyeGrade=0`，显示/计算/复制/导出同一状态。

### 12. 冻疮分级复制丢失感染与反复发作提示 — `tools/dermatology/chilblain-grading.html`
- 位点：`copyResult()`。
- 改动：原只输出「冻疮分级：N 级」；改为补受累部位（手/足/耳/鼻）、反复发作、继发感染标签。

## 二、部分修复、残留待裁断

- **烧伤面积-预设场景比例和标尺结论不一致** — `tools/dermatology/calc-1.html`：预设数字与体重保留部分已对齐；参考标尺区间把 <30% 标中度、与代码 <10% 轻度不一致，特重度标绿/重度黄绿，分级临床适用条件待专业复核（见待裁断）。

## 三、待裁断归档（未改源码；口径/模型/功能增量/量表版本需专业拍板）

> 下列卡片核心缺陷属临床阈值/量表版本、经验模型成立性、功能增量或文案依据超出现有输入，本批不臆造阈值、不重构模型、不补虚构输入。

### A. 临床阈值 / 量表版本 / 统计口径待专业核对
- **EASI-严重度分界与本页引用不一致** — `tools/dermatology/easi-eczema.html`：引用 Leshem 2015 分层 7.0 轻度 / 7.1 中度，计算 7.0 即中度；分层来源与取整规则待专业复核。
- **VASI-身体分区交叉导致可能重复计数** — `tools/dermatology/vasi-vitiligo.html`：上肢含手/下肢含足，又单列掌跖/生殖器/皱褶，未说明互斥；分区标准待专业核对。
- **瘢痕 VSS-量表说明与选项范围不一致** — `tools/dermatology/vss-scar.html`（及 `rater-28.html`）：柔韧性 0–5、颜色 0–3、总分上限 14；深度解析写色素 0–2、总范围 13；两页版本口径待专业核对。
- **麻风分级-眼部结果套用手足描述** — `tools/dermatology/leprosy-grading.html`：总分取手/眼较大值后统一用手足描述文案；需分列眼与手足各自判定（标准口径待复核）。
- **冻疮分级-药物与分级建议缺少可核验依据** — `tools/dermatology/chilblain-grading.html`：III 级「系统抗感染」、反复发作者硝苯地平/烟酰胺预防用药，引据只列关键词无指南版本/适应证；临床依据待专业核验。

### B. 功能增量 / 交互重构
- **痱子分型-键盘无法选择类型** — `tools/dermatology/miliaria-classification.html`：四张类型卡片是带 onclick 的普通 div，缺焦点/键盘/单选语义（a11y 改造）。
- **冻疮分级-历史恢复丢失严重度选择** — `tools/dermatology/chilblain-grading.html`：严重度存全局变量 `grade` 非表单字段，历史快照只采 input/select/textarea；需把分级纳入快照保存恢复。
- **疱疹后神经痛-默认患者信息当作实际评估** — `tools/dermatology/zoster-phn.html`：8 个 select 自带高风险默认选中，首屏即出 12 分高风险结论；需给 8 项加「未评估」占位 option 并重构未评估守卫（verify 注入直接写 `.value` 调 calc、不触发 onchange，单纯 `__dirty` 守卫会打断既有锚点，故未在本批改动）。
- **虫咬评分-紧急征象无法参与分诊** — `tools/dermatology/insect-bite-reaction.html`：仅采发热/淋巴结肿大/全身皮疹，呼吸困难等紧急征象无输入；紧急提示仅总分≥18 出现；需独立紧急征象覆盖普通分级。

### C. 预设完整性 / 公式文案待对齐
- **EASI-默认参数预设未覆盖全部评分** — `tools/dermatology/easi-eczema.html`：「默认参数」预设只列部分字段，不重置其他字段；从重度切回默认残留重度。
- **EASI-参考公式误写面积百分比** — `tools/dermatology/easi-eczema.html`：引据表把总分写成「四区×面积%」，实际是强度和×面积等级 0–6×年龄区域权重；文案公式需对齐实现。
- **瘢痕 VSS-预设名称与计算结果相反** — `tools/dermatology/rater-28.html`：「轻度」预设 5 分按 4–7 显中度；「中度」预设 9 分按 ≥8 显重度；分档依据待专业核对后调示例或改名。

## 四、验证

- `node scripts/verify_dermatology_calc.js`：**63/63**（基线一致，无新增红用例）。
- 改动页内联脚本均过 `new Function` 语法校验。
- 未改 `json/*.json`、`sitemap.xml`、`zh-tw/`、`index.html` 等构建产物；未跑全量 `run_gates.py`，未 push。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

### 二次修复（2026-12-03）（遗留卡深挖）

- **复核结论：已核。** 卡内「修复记录」所列机械守卫（无效态清空旧结果/旧图/旧标尺、历史快照字段与回填同步、预设状态复位、复制降级、双语/转义、输入范围校验等）对照现源码在位；对应行业 verify 基线全绿。
- **本次处置：** 未改源码。临床阈值/量表分期/剂量/模型前提/专业标准口径仍按原「待专业裁断」保留，未动。
- **依据：** 页面 `tools/dermatology/scorad-index.html`；本卡留存的修复位点与验证证据。本次为静态对照，未逐条真机复现。
