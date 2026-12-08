# 第578批：房产面积 FAQ 口径修正 + 平衡常数 SEO 归档

## 复核失败（2026-12-08，合并 master 后）

`tools/surveying/area-25.html` 的 FAQPage JSON-LD 第 89 行及可见 FAQ 第 521 行又写回「套内是可独立使用的内部面积」，与第 144、148 行明确的套内建筑面积（包含墙体与阳台面积，不等于使用面积）矛盾，原问题仍存在。建议检查构建所用 FAQ 数据源及生成逻辑，统一可见 FAQ、结构化数据和中英文口径，构建后再次核对落盘内容。本次静态核对，未运行构建、浏览器或重新核验本批平衡常数 SEO 部分。

## 原问题
1. `房产面积-套内建筑面积与使用面积混称.md`：JSON-LD 与可见 FAQ 仍称「套内是可独立使用的内部面积」，与输入标签/口径说明矛盾。
2. `平衡常数换算-SEO常数与功能描述不符.md`：SEO 称 R=8.314 且 Kp↔Kc 互算，实现为 R=0.08206 单向 Kc→Kp。

## 修复位点
- `tools/surveying/area-25.html:89,521`：两处 FAQ 同步改为「建筑面积=套内建筑面积+分摊共有面积；套内建筑面积含套内使用面积、套内墙体面积与阳台建筑面积，不是单独的使用面积；得房率=套内建筑面积÷建筑面积」，与 `:144-148` 输入标签和口径说明一致。
- `tools/chemistry/kp-kc.html:13-16,31`：`og:description`、`twitter`/`description` 已为「仅由 Kc 求 Kp，固定 R=0.08206 L·atm/(mol·K)，atm 基准，不做 Kp 反算 Kc」；旧 R=8.314 与互算表述已移除，无源码改动。

## 验证证据
- `python3 _build.py` 通过。
- `node scripts/verify_surveying_calc.js`：289/289。
- `node scripts/_en_i18n_probe.mjs --check surveying`：43 页，有残留 0 页。
- `node scripts/verify_chemistry_calc.js` 基线通过。
- 本批未跑全量门禁。

## 剩余限制
- 房产页仍未提供由使用面积反推套内建筑面积的墙体/阳台参数；平衡常数页仍不支持 Kp→Kc。
