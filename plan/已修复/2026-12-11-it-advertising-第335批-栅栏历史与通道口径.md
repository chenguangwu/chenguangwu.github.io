# 第335批：栅栏密码历史回放与色彩通道口径

日期：2026-12-11

## 修复
- `tools/it/rail-fence-cipher.html`
  - 历史记录新增操作类型（加密/解密），恢复历史时按原操作回放，不再把解密结果当加密输入。
  - 新增解密包装，点击「解密」也会进入历史与预览。
  - 输入、深度、保留空格变化时清空旧输出并重绘预览，避免结果与输入错位。
- `tools/advertising/convert-27.html` + `i18n/tools/advertising.json` + `i18n/tools/advertising-body.json`
  - 标题、H1、简介、SEO 描述由「与专色/近似专色参考/保持一致的颜色表现」改为「通道近似」，明确不做 ICC 色彩管理、不做专色匹配，印刷对色以打样与官方色卡为准。
  - 参考表 RGB→CMYK 行改为「按通道代数公式近似换算（未使用 ICC 特性文件）」，专色行标注「本页不做专色库匹配；仅作概念说明」。

## 验证
- `node scripts/verify_it_calc.js rail-fence-cipher`：7/7 通过；真机解密已知密文 `WECRLTEERDSOEEFEAOCAIVDEN` → `WEAREDISCOVEREDFLEEATONCE`。
- `node scripts/verify_advertising_calc.js convert-27`：4/4 通过。
- `python _build.py` 已重建，页面标题/描述/首段关键串复查命中。

## 分流
- 广告活动 ROI 归因、通信标识历史脱敏、IFSC 成绩口径、撞击坑极小能量模型适用范围移入 `plan/待裁断/` 并登记清单。
