# 第897批：心内科 3 张

- `timi-score`：新增 `__timiTranslate()`，英文态对 NSTE/STEMI 动态结果做整段映射（低/中/高危、TIMI total、Risk stratum、14-day event rate、30-day mortality、Score breakdown、No risk factors、各项明细名称、三档侵入建议）；中英文切换后结果不再保留中文。
- `calc-3`（独立 TIMI 页）：复核确认动态结果已使用 `en?` 分支输出 TIMI score / 30-day mortality / Risk stratification / 提示；未确认入口已加 8 项确认框（第896批），原卡两项均已闭合。
- `rater-risk-3`（GRACE 院内）：源码 28 处 `en?` 分支覆盖动态明细、空态与校验边界；确认闸门类问题另见第894批默认清空，本卡英文残留按源码复核归档。

验证：`python3 _build.py` 通过，`node scripts/verify_cardiology_calc.js` 150/150。
