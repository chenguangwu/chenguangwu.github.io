# Cron 生成器：英文动态内容仍有中文

工具：`tools/it/cron.html`；来源：执行时间英文星期复核卡。

执行时间星期已有英文分支，但 `renderFieldInput()` 仍拼接中文月份、范围和步长文案，`updateDescription()` 的时间、日期、月份和连接词仍主要是中文；页面脚本也未注册语言变更后刷新这些动态内容的回调。仅更换星期名称不能满足原卡对英文预设、动态字段及表达式说明的要求。

应统一语言资源并在语言切换时重新生成当前预设、字段与描述，同时保留表达式；覆盖月份、日/周 OR、步长、非法提示以及现有预览。

验证：`node scripts/verify_it_calc.js cron` 34/34，动态分支依据源码；未做英文或繁体浏览器实测。

## R20a 处置（2026-12-08）

- **已修**：`updateDescription` 的时间、月份、日期、星期与连接词此前硬编码中文；现按 `__cronEn()` 分支输出英文。`__cronMonthDesc`/`__cronDayDesc` 补英文分支（`monthNamesEn`、`on day N`、`in Mar`、`or` 连接），句尾不再拼中文「执行」。
- **真机核验**：`?lang=en-US` 下 `30 9 * * 1-5` → `every Monday, Tuesday, Wednesday, Thursday, Friday hour 9, at min 30`；`0 9 15 3 *` → `in Mar, on day 15 hour 9, on the hour`；中文态保持「…9点30分执行」。无动态中文残留。
- **未覆盖**：语言切换后是否注册重绘回调未单独加固；`renderFieldInput` 面板内 `月/号/到/从` 等控件标签仍走既有 `cfg`/`__cronWeekLabel` 双语层，本轮未逐字重写。
- **验证**：全量 3144/3144，inline 语法全过。

