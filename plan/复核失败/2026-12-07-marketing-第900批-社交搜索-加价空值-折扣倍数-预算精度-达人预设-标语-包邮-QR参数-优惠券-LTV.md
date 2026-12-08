# 第900批：营销 10 张

## 本次复核失败（静态代码复核）

标语卡指定 `tagline-generator.html`，但此批写的是 `slogan-generator.html`。原页面 `tagline-generator.html` 仍对自由文本扫描 `Infinity/NaN`，并在报错前更新复制缓存，品牌 `Infinity` 的原问题仍在。建议修正原工具的自由文本守卫，保证显示与复制缓存一致，并覆盖特殊文本和失败状态；本汇总卡其他事项未逐项复核，未做浏览器实测。

- `social-media-image-sizes`：列表与 CSV 共用搜索条件补齐英文映射（`Avatar`/`Profile photo` 等），切换英文后所见名称可检索且导出集合一致。
- `marketing-markup-margin`：加价率/利润率模式先判空再 `parseFloat`，空费率提示必填，不再当 0 算出售价；显式 0 仍合法。
- `marketing-discount-rate`：英文详情不再把中文折数当百分比，改为“实付/原价倍数”（20% 优惠显示 0.80× paid / original），与中文 8 折、优惠率区分。
- `marketing-google-ads-budget`：金额按量级显示精度，极小非零显示 `<0.01`，日/月转化数小于 0.1 保留两位；CPC 0.001 不再显示 ¥0 / 0.0。
- `marketing-influencer-pricing`：“小红书图文”预设 `contentType` 由 1.5 改为 1.0，与页面图文系数及名称一致。
- `slogan-generator`：删除对自由文本结果整段扫描 `Infinity/NaN` 的守卫，合法口号文本不再报“无效值”。
- `marketing-free-shipping-threshold`：未达门槛由 `❌` 改 `ℹ️`，历史评分正则移除 `❌/⚠`，正常“未达门槛”测算不再标“未通过”。
- `marketing-qr-campaign-tracker`：构建 URL 前先删除受管键（utm_source/medium/campaign/location/qr_id），表单留空不再继承旧参数；无关参数与片段保留。
- `marketing-coupon-discount`：英文“of original”改为实付/原价百分比（八折显示 80%）；券额超过折后金额时实际抵扣封顶，明细注明面额、未用金额与不找零假设。
- `marketing-ltv-calculator`：`Extras()` 增加 `__ltvLast` 有效性与模式校验，主计算失败时不再把错误文本写入历史/附表/导出。

验证：`python3 _build.py` 通过，`node scripts/verify_marketing_calc.js` 233/233。
