# 图片圆角：小图半径预截断偏离 CSS 比例

## 复核发现

`tools/design/image-rounded-corners.html` 的 `roundRectPath()` 已改为全角统一缩放，原 40×20 反例已处理；但它先将各角单独截到 `min(w,h)`，再算统一系数。`updateMaxRadius()` 对小于 20 px 的图仍允许独立角值到 20。例如 10×10 图左上 20、右上 10、其余 0 时，先截断得到 5/5；CSS 对原半径统一缩放得到约 6.67/3.33，轮廓仍不同。

## 修复建议

以原始非负半径直接按 CSS 的四条边统一最小系数缩放，或调整小图输入上限并明确语义；核验不对称小图、高半径及零邻角，与浏览器 CSS 圆角进行像素对照。

## 验证范围

源码与比例计算静态推导；`node scripts/verify_design_calc.js image-rounded-corners` 4/4。未做浏览器像素比较。
