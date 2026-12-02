# Sitemap 生成器：字段说明与输出不符

- 受影响工具：`tools/it/sitemap-generator.html`
- 问题：页面说明称每个 URL 含 loc、lastmod、changefreq、priority；实际只输出 loc 和用户填写时的 lastmod，界面没有后两项设置。依据源码确认，待浏览器复核。
- 解决方案：准确说明现有输出和可选字段，并同步中英文与 SEO；如后续增加字段设置，说明搜索引擎对字段的实际支持并覆盖空日期。

## 修复记录（2026-12-02）

- **位点**：`formula-list` 字段/说明两条、协议字段表格 `data-zh` 单元格。
- **改动**：
  1. 字段说明改为：每个 URL 输出 loc（地址），可选填 lastmod（最后修改日期），留空省略；当前版本不提供 changefreq/priority 设置项。
  2. 说明条改为：changefreq 与 priority 仅为可选提示字段，本工具暂不输出。
  3. 表格字段描述同步为「每项含 loc 与可选 lastmod，本版本不输出 changefreq/priority」。
- **验证**：`node scripts/verify_it_calc.js it/sitemap-generator` 通过；新增 SMFLD 探针断言旧的「含 changefreq/priority」表述已移除、新表述在位。
- **i18n**：第三层字典 `i18n/tools/en/it/sitemap-generator.json` 同步更新对应中英文条目。
- **剩余限制**：未新增 changefreq/priority 输入项（本卡仅校正说明与输出一致）；空日期省略逻辑沿用既有校验。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
