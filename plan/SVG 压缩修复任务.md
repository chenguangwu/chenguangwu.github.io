# SVG 压缩修复任务

- 工具页：`tools/design/svg-minifier.html`
- 行业目录：`design`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：SVG压缩结果过期和功能描述不符

# SVG 压缩结果过期和功能描述不符

## 问题
修改原始代码或压缩选项后，输出与统计仍保留上次结果，复制按钮也直接复制旧结果，未提示需要重新压缩。简介宣称移除默认属性并可视化对比前后效果，但当前压缩规则只涉及注释、声明、元数据和空白，页面也没有 SVG 图形前后预览。

## 解决方案
输入或选项变化时标记结果过期并阻止误复制，或即时重新计算；补充安全的前后图形对比和可验证的默认属性优化，或按实际能力修正中英文正文和 SEO 描述。

## 受影响工具路径
- `tools/design/svg-minifier.html`

## 复核失败（静态证据）

搜索和社交描述仍称自动移除默认属性（10、15 行），但当前压缩选项及处理仅涉及注释、声明、元数据和空白（160–163、289–323 行）。未实现该优化时，SEO 仍未按实际能力修正。以上为静态源码核对，未实测搜索展示。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
输入/勾选变化触发 refresh→generate；复制前比对签名，过期结果先重算再复制。

### 修复位点
现源码已满足，证据位置见本卡「复核失败证据」对应行号；

### 验证证据
`node scripts/verify_design_calc.js` 全绿：design 498/498、fun 173/173，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖的边界场景以真机复测为准。

## 再次复核（2026-12-07）

SEO 的中文 description、og:description、twitter:description、WebApplication description 和英文 desc-en 仍声称移除默认属性；`generate()` 仅处理注释、声明、metadata 和空白，未实现该功能。应调整这些描述与英文数据源以匹配实际能力，或实现并验证相应优化；同时确认构建不会恢复旧文案。本轮只做源码核对，未测搜索展示及复制交互。

---

## 分片3保留记录（2026-12-24，fix/review-shard3）

- 保留原因：再次复核：SEO 各 description 与英文 desc-en 仍称移除默认属性，而 generate() 仅处理注释/声明/metadata/空白，未实现该功能。
- 已核对源码位置：`tools/design/svg-minifier.html`（见卡内历次源码定位）。
- 基线 verify：`node scripts/verify_design_calc.js` 540/540 全绿（无回归）。
- 未覆盖/待裁断：未测搜索展示与复制交互。

## 主Agent复核修正（2026-12-25）
- 针对再次静态复核：将 `tools/design/svg-minifier.html` 英文 meta `desc-en` 与简介、`i18n/tools/design.json` en-US intro、`i18n/tools/design-body.json` intro/en、`i18n/tools/_en_override.json` ed 统一按实际能力描述为移除注释、XML 声明、元数据与冗余空白，并保留前后并排预览；删除不存在的 default attributes 宣称。中文 SEO 与并排预览本已在位。
- 回归：`verify_design_calc.js` 新增 SVGDESC 静态守卫（四处来源均不得含 default attributes，页面英文含 XML declarations/metadata 与 side-by-side preview）；源验证通过并随 `_build.py` 重建。
