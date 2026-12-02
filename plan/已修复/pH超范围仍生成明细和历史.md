# pH 超范围仍生成明细和历史

## 问题

主结果将 pH 限定在 0–14，超出时提示错误；包装逻辑仍继续生成数据表和历史，造成报错与计算结果并存。页面 FAQ 也提到负 pH 存在，与当前限制需要协调。

## 解决方案

明确工具支持的范围与温度、活度近似等前提；主结果、明细和历史使用一致的校验，输入无效时清除旧结果并停止记录。若扩展范围，应同时验证数值边界和说明。

## 受影响工具路径

- `tools/chemistry/ph-to-h.html`

## 复核失败（静态审查）

`ph-to-h.html` 230–235、251–257、274–276 行显示，先计算 7 再输入 15 时，主结果报错，但明细表不清除，仍可导出旧值。以上仅为静态推导，浏览器未验证。

## 修复记录（2026-12-02）

### 原问题
pH 超出 0–14 时主结果报错，但明细表未清除、旧值仍可导出；历史仍被记录；FAQ 称负 pH 数学可行，与页面限制不协调。

### 修复位点
- `tools/chemistry/ph-to-h.html` `__ph_to_hExtras()`：改用原始值与有限性校验（空/非有限/<0/>14 判无效），无效时清空 `#ph_to_hTable`、不调用 `history.record`；去掉旧 `num()` 把 NaN 兜底为 0 的用法。
- FAQ dd、FAQPage JSON-LD、`content_deepdive.json`、`i18n/tools/en/chemistry/ph-to-h.json`、`guides/ph-to-h-guide.html` 及其 guide 字典：统一为「本页仅按 0–14 表计算，超出范围不代入公式」。

### 验证证据
- chemistry verify：ph-to-h 4/4；PHCLEAR 源码探针 OK。
- 改动 JSON 与 FAQPage LD 均 JSON.parse 通过。

### 剩余限制
- pH<0/>14 的超高浓度体系属范围外，未扩展计算；历史列表中既往有效记录保留，未做批量清除。
