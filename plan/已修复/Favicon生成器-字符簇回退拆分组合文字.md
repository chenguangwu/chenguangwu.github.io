# Favicon 生成器：字符簇回退拆分组合文字

- 工具：`tools/design/favicon-generator.html`。
- 复核：无 `Intl.Segmenter` 时 `splitGraphemes()` 的回退正则已保留空格和常见 ZWJ Emoji，但普通文字按 `\S` 单码点分割。例如 `e\u0301`（组合重音字母）被拆为两个簇，4 簇截断时可能拆散文字；原归档也明确承认组合附加符号未覆盖。
- 修复建议：采用可靠的字素簇分段回退，至少合并组合附加符号、变体选择符及常见 Emoji 序列；核对四簇限制、输入计数和绘图一致性。
- 验证：Node 对现有正则实测 `e\u0301` 拆成两项，`A B C D` 正确计 7 项；`node scripts/verify_design_calc.js favicon-generator` 8/8，不覆盖该回退文字案例。未做浏览器实测。
