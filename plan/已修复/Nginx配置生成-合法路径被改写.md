# Nginx 配置生成：合法路径被改写

- 受影响工具：`tools/it/nginx-config-generator.html`
- 问题：渲染配置时 `escH()` 将任意文本中的 `Infinity` 和 `NaN` 替换为破折号。例如静态目录填写 `/var/www/Infinity`，输出的 `root` 指令变成 `/var/www/—`；域名、上游地址和证书路径同样受影响。源码分析，待浏览器复核。
- 解决方案：渲染时仅进行 HTML 转义，保留配置字段原文，并独立处理配置语法的校验与引用；用包含上述字样的目录、域名和上游地址验证最终配置。
## 修复记录（2026-12-02）

### 原问题
- `escH(s)` 除 HTML 转义外，对字符串执行 `.replace(/Infinity|NaN/g,'—')`，把合法目录/域名/路径中的字面 `Infinity`、`NaN` 字样误改写成破折号。

### 修复位点
- `tools/it/nginx-config-generator.html` `escH()` 改为纯 HTML 转义（`textContent` 回填 `innerHTML`），不再做 Infinity/NaN 清洗；配置合法性仍由 `nginxPath`/`nginxDomainList`/`nginxUpstream`/`nginxBad` 独立校验。

### 验证证据
- `node scripts/verify_it_calc.js it/nginx-config-generator` **6/6**；用例注入 `/var/www/Infinity`，断言输出保留 `root /var/www/Infinity;`。

### 剩余限制
- 未在真机浏览器复核渲染；本段未重跑构建产物。
