# 复核未通过：酸碱滴定英文文案仍宣称 pH

- 原记录：`plan/已修复/酸碱滴定-英文简介宣称计算等当点pH.md`
- 工具：`tools/chemistry/acid-base-titration.html`
- 复核方式：静态审查，未经运行态语言切换实测。

`i18n/tools/chemistry-body.json` 第 242–249 行的英文简介仍声称计算等当点 pH，并保留与页面求碱体积不一致的公式；页面的英文 SEO 元数据及其他入口也仍有该说法。页面静态正文虽已改为不计算 pH，但未完成原方案要求的英文入口同步核对。
## 修复记录（2026-12-02）

### 原问题
- 英文简介/SEO 入口仍宣称计算等当点 pH，并保留与页面求碱体积不一致的公式。

### 修复位点
- `i18n/tools/chemistry.json` en-US.intro 改为按 Ca·Va·na=Cb·Vb·nb 算中和碱体积，明确不反算未知浓度、不算等当点 pH；`i18n/tools/chemistry-body.json` intro 同步；重建后 `tools/chemistry/acid-base-titration.html` `desc-en`/og/twitter/JSON-LD 描述由数据源刷新，旧「equivalence-point pH from…V_eq」公式串已移除。

### 验证证据
- `verify_chemistry_calc.js` TITRATION 守卫断言 `equivalence-point pH from` 已不存在；套件 75/75。

### 剩余限制
- 参考表「当量点 pH」为事实性引据行（强酸强碱约 7），非工具计算结果；未真机 `?lang=en-US` 探针复核。
