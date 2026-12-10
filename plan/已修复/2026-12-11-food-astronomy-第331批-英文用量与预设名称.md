# 第331批：菜谱英文用量、菜单精度复核、星等预设名称

- 日期：2026-12-11；范围：food / astronomy / finance。
- `tools/food/recipe-generator.html`：`__recipeFoodUnits` 补 `eggs?/mushrooms?/peppers?/cloves?/scallions?/whites?/sea bass` 等单复数；缩放正则允许数量与单位间 0–3 个英文描述词，`2 scallion whites`、`6 shiitake mushrooms`、`2 green peppers`、`1 sea bass` 翻倍后分别变 `4/12/4/2`，`0.5 onion→1`、`8 dried chilies→16`，小数与英文用量同步。
- `tools/food/analysis-menu.html`：复核现 `fmtQty()` 已用 `maximumFractionDigits:6`，销量 `0.004` 显示 `0.004`，不再出现 `0.00 份 / 4.00 元` 矛盾；本批无需改源码。
- `tools/astronomy/magnitude-comparator.html`：预设回调不再调用 `__mcLocalizeDefaults()`，仅初始化时本地化默认占位名；用户自行输入的名称或仅调星等的预设不会被反向替换。
- 房贷综合卡：稳定式、导出守卫等子项原位；多方案/组合贷/重定价为新功能，移入待裁断待产品决策。
- 验证：food 206/206、astronomy 52/52；`python _build.py` 后关键串存活。
- Puppeteer：菜谱缩放六组输入全部符合预期，无 pageerror。
- 删除卡片：菜谱英文用量、食物自定义热量综合卡、星等英文名称；`plan/复核失败/` 由 923 降至 919。
