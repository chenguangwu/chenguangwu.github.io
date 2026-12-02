# IL-6：抗 IL-6 药物名称混淆

## 问题与证据

`tools/rheumatology/il6-inflammation.html` 的用药下拉、药物表、Castleman 病建议和结果提示均把 Siltuximab 写成“西妥昔单抗”；表格甚至直接写“西妥昔单抗(Siltuximab)”。源码确认，选中该药后的动态结果也沿用错误名称。这是不同药物名称的混淆，可能影响用药沟通。

[国家药监局消息（上海药监局转载）](https://yjj.sh.gov.cn/ypjgyw/20211202/9ad9dec1ffad4565bffc1637ec10aac2.html)将 Siltuximab 称为司妥昔单抗，并说明中国批准的适用人群为 HIV 阴性、HHV-8 阴性的 MCD 成人患者；[美国 NCI 药物表](https://seer.cancer.gov/oncologytoolbox/canmed/hcpcs/?ordering=oral&p=16&page=16&s=-fda_discontinuation)分别列出 Cetuximab 靶向 EGFR、Siltuximab 靶向 IL-6。

## 方案与验证

由专业人员核对药品通用名、靶点和当地批准范围，统一修正下拉、表格、疾病建议、动态结果及简繁英翻译；保留现有选项内部值和历史记录兼容，避免旧记录回放失效。不要仅凭疾病标签自动给出具体处方。分别在三语言选中该项、回放旧记录并核对正文、结果和导出；检查其他药物名称是否有类似混淆。
