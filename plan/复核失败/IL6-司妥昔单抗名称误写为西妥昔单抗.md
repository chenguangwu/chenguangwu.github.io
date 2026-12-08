# IL-6：抗 IL-6 药物名称混淆

## 2026-12-08 复核

药名与 `sir` 内部值已修正，但英文词典把“Castleman病(HIV阴性/HHV-8阴性)”误译为 `Siltuximab`，丢失疾病和适用条件；动态建议仅写 HHV-8 阴性并称一线治疗，未体现原卡引用的 HIV 阴性人群限制。另高分支直接建议糖皮质激素冲击及托珠单抗 8 mg/kg，与原卡“不仅凭疾病标签自动给具体处方”的安全要求不符。建议修正词典、由专业人员核对各地适应证与临床建议，移除自动给药剂量并提示及时就医；验证中英文及历史兼容。源码对照，未做浏览器或临床专业核验。

## 问题与证据

`tools/rheumatology/il6-inflammation.html` 的用药下拉、药物表、Castleman 病建议和结果提示均把 Siltuximab 写成“西妥昔单抗”；表格甚至直接写“西妥昔单抗(Siltuximab)”。源码确认，选中该药后的动态结果也沿用错误名称。这是不同药物名称的混淆，可能影响用药沟通。

[国家药监局消息（上海药监局转载）](https://yjj.sh.gov.cn/ypjgyw/20211202/9ad9dec1ffad4565bffc1637ec10aac2.html)将 Siltuximab 称为司妥昔单抗，并说明中国批准的适用人群为 HIV 阴性、HHV-8 阴性的 MCD 成人患者；[美国 NCI 药物表](https://seer.cancer.gov/oncologytoolbox/canmed/hcpcs/?ordering=oral&p=16&page=16&s=-fda_discontinuation)分别列出 Cetuximab 靶向 EGFR、Siltuximab 靶向 IL-6。

## 方案与验证

由专业人员核对药品通用名、靶点和当地批准范围，统一修正下拉、表格、疾病建议、动态结果及简繁英翻译；保留现有选项内部值和历史记录兼容，避免旧记录回放失效。不要仅凭疾病标签自动给出具体处方。分别在三语言选中该项、回放旧记录并核对正文、结果和导出；检查其他药物名称是否有类似混淆。

## 修复记录（2026-12-03）

### 原问题
Siltuximab（抗 IL-6，MCD 用药）被误写为「西妥昔单抗」（cetuximab，抗 EGFR），下拉选项、药物表、Castleman 建议与动态 drugName 映射四处沿用错误名称；英文词典键同步错误。

### 修复位点
- `tools/rheumatology/il6-inflammation.html`：四处「西妥昔单抗」更正为「司妥昔单抗」；选项内部值 `sir` 保留以兼容旧历史记录回放；
- 数据源 `i18n/tools/en/rheumatology/il6-inflammation.json` 同步更正键名与英文译文。

### 验证证据
- JSON `JSON.parse` 校验通过；`node scripts/verify_rheumatology_calc.js il6-inflammation` → 2/2；语法检查通过。

### 剩余限制
- 药品通用名、靶点与当地批准人群仍需专业核对；页面不据疾病标签自动给出具体处方。
