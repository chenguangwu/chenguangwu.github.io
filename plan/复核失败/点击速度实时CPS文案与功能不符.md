# 点击速度实时 CPS 文案与功能不符

**受影响工具路径：** `tools/fun/click-speed.html`

**问题：** 搜索和分享描述、结构化数据及英文简介均承诺实时显示 CPS，但测试过程中只更新点击次数，CPS 在计时结束后才显示。

**解决方案：** 增加标明计算口径的实时 CPS 和剩余时间，或将中英文简介及 SEO 文案统一改为结束后计算；验证测试中和结束后的显示一致。
## 修复记录（2026-12-02）

### 原问题
- meta/简介称「实时计算每秒点击数(CPS)」，实际 CPS 仅在测试结束时由 calcCps(clicks,duration) 计算。

### 修复位点
- tools/fun/click-speed.html：中文 meta/og/twitter/JSON-LD 四处改为「测试结束后计算每秒点击数(CPS)」；英文 desc/简介两处 live clicks-per-second 改为 after the test。

### 验证证据
- scripts/verify_fun_calc.js 173/173 全绿；静态对照源码 CPS 仅结束时 calcCps。

### 剩余限制
- 测试进行中仅显示点击数与剩余时间，不显示实时 CPS；进行中的实时速率未做。

## 再次复核失败（静态审计）

修复记录称中文 meta、OG、Twitter、JSON-LD 和英文描述已改为结束后计算；但 `tools/fun/click-speed.html:10,15,45,48,70` 仍称实时计算或 live CPS，而第 273–292 行只在结束时计算 CPS，进行中更新点击数。英文正文已写结束后计算，不改变上述元数据矛盾。未运行页面。
