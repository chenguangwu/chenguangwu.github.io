# 举重 Sinclair 女性系数与标称周期不符

**受影响工具路径：** `tools/sports/juzhongzongchengji-sinclair-xishu.html`

**问题：** 页面称采用 2017–2020 周期参考系数，女性参数却为 A=0.783494761、b=153.601；[国际举重联合会公布的该周期系数](https://iwf.sport/wp-content/uploads/downloads/2017/01/Sinclair_Coefficients_2017.pdf)分别为 A=0.783497476、b=153.655，导致相关结果与标称依据不一致。

**解决方案：** 核对系数来源及适用周期，按明确选择的官方版本统一计算和公式说明；使用典型体重及临界体重验证修正成绩和跨体重换算。
## 修复记录（2026-12-02）

### 原问题
- 页面标称采用 2017–2020 周期参考系数，女子参数却误为 A=0.783494761、b=153.601；IWF 公布的该周期官方值为 A=0.783497476、b=153.655（男子 A=0.751945030、b=175.508 本就正确），导致结果与标称依据不一致。

### 修复位点
- `tools/sports/juzhongzongchengji-sinclair-xishu.html` 的 `SINCLAIR.f` 常量、formula-eq 公式说明、使用说明 b 值；同步 i18n 源 `i18n/tools/sports.json` 与 `i18n/tools/en/sports/juzhongzongchengji-sinclair-xishu.json`（中文键、英文译文一并改）。

### 验证证据
- `scripts/verify_sports_calc.js` 新增女子 59kg 用例，锚 `153.655` / `1.3658`（独立复算 x=log10(153.655/59)=0.41569，coef=10^(0.783497476×0.17280)=1.3658）；旧误值得 1.3655 / 153.601，两锚均可判别。旧自动补强 42kg 用例期望值按新口径重算（coef 1.7726、Sinclair 148.90、老将 155.67）。sinclair 分组 13/13，全站 sports 366/366。

### 剩余限制
- Sinclair 系数由 IWF 每奥运周期更新，页面已标注为 2017–2020 周期参考值；新周期上线需再核对常量。
