# 复核未通过：PCR 预设未刷新定性结果

- 原记录：`plan/已修复/PCR判读-预设未刷新定性结果且示例名称不符.md`
- 工具：`tools/clinical-lab/pcr-ct-interpretation.html`
- 复核方式：静态审查，未经浏览器实测。

第 700–702 行预设改变 `ctSample` 等定性输入后，回调仍只调用 `calcQuant()`；`js/tool-kit.js` 第 1108–1113 行静默设置预设值，不触发输入事件。先用 Ct 25 得到定性结果，再选择 Ct 39 的灰区预设，定性结果不会由预设回调重算，可能仍显示旧结果。

预设名称已从原记录中的弱阳性 Ct 33 改为灰区 Ct 39，但结果同步问题仍存在。

## 修复记录（2026-12-02）

- 预设回调由仅调用 `calcQuant()` 改为 `interpretQual(); calcQuant();`：`TBKit.preset.bar` 静默写值不触发 input 事件，切换灰区/阴性等预设后定性与定量结果都按新值重算，不再残留旧定性结论。
- 验证：`verify_clinical-lab_calc.js` 新增 PCRPRESET 静态守卫（预设回调含 `interpretQual`）；套件 185/185。预设名称现为「灰区（Ct 39）」。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
