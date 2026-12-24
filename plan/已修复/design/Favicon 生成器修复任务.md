# Favicon 生成器修复任务

- 工具页：`tools/design/favicon-generator.html`
- 行业目录：`design`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：Favicon生成器-字符簇回退拆分组合文字

# Favicon 生成器：字符簇回退拆分组合文字

- 工具：`tools/design/favicon-generator.html`。
- 复核：无 `Intl.Segmenter` 时 `splitGraphemes()` 的回退正则已保留空格和常见 ZWJ Emoji，但普通文字按 `\S` 单码点分割。例如 `e\u0301`（组合重音字母）被拆为两个簇，4 簇截断时可能拆散文字；原归档也明确承认组合附加符号未覆盖。
- 修复建议：采用可靠的字素簇分段回退，至少合并组合附加符号、变体选择符及常见 Emoji 序列；核对四簇限制、输入计数和绘图一致性。
- 验证：Node 对现有正则实测 `e\u0301` 拆成两项，`A B C D` 正确计 7 项；`node scripts/verify_design_calc.js favicon-generator` 8/8，不覆盖该回退文字案例。未做浏览器实测。

---

## 来源卡片 2：图标生成-中文态来源描述保留英文

# 图标生成：中文态来源描述保留英文

- 受影响工具路径：`tools/design/favicon-generator.html`
- 问题：公式及标准引据的来源单元格将 Design practice 写入 `data-zh`，中文模式仍会显示英文。
- 解决方案：补充“设计实践”等准确中文，保留 ICO 等专业缩写，分别核验简体、繁体及英文展示。

<!-- 格式待核：纯问题/复核卡，无修复记录，处置状态待核定，未拆四节 -->

---

## 分片3保留记录（2026-12-24，fix/review-shard3）

- 保留原因：纯问题卡：公式/标准来源单元格将 Design practice 写入 data-zh，中文模式仍显示英文；需补准确中文并分别核验繁简英。
- 已核对源码位置：`tools/design/favicon-generator.html`（见卡内历次源码定位）。
- 基线 verify：`node scripts/verify_design_calc.js` 540/540 全绿（无回归）。
- 未覆盖/待裁断：三语展示未核验。

## 主Agent复核修正（2026-12-25）
- 逐项核对源码：`splitGraphemes()` 回退路径已改用 `__fvRegexClusters()`，按扩展象形/区域指示符/组合附加符号合并字素簇（既有 FVGRAPE 用例覆盖空格、`e\u0301`、家庭 Emoji）；公式/标准来源单元格 `data-zh` 已改为「设计实践」并保留英文 Design practice 作为英文态文本。
- 回归：新增 FVZH 静态守卫，断言 `data-zh="设计实践"` 在位且不存在 `data-zh="Design practice"`；`favicon-generator` 相关 36/36、design 全量 544/544 通过。
