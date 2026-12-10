# 第329批：酒精度零值、酒精安全提示、遗物导出与统计尾概率

- 日期：2026-12-11；范围：food / health / healthcare / archaeology / forestry / statistics。
- `tools/food/wine-alcohol-converter.html`：源单位为 Brix/Plato 且输入为 0 时，换算结果保留为 0，不再因 SG=1 被 `sgToBrix` 判为 null；OG/FG 与单位换算两处均加已知零糖度分支。
- `tools/health/alcohol-units.html`：首个无效输入分支同步隐藏 `bacMarker`；删除「饮水稀释并预留约 4 小时再驾车」与「据此决定推迟行程」表述，改为饮水不能加速清除、不能据此判断可否驾车。
- `tools/healthcare/bac-calculator.html`：深度解析算例补 `/10` 的单位换算，例 1 改为 `0.0290−0.030→0.000 g/100mL`、例 2 改为 `0.003 g/100mL`，并注明仅演示算式；同步修改 `content_deepdive.json` 源。
- `tools/archaeology/artifact-measurement.html`：实测体积占位符提示先评估浸水风险；结果旁增加「排水法须文保评估、不是默认推荐」；CSV 改为可读双语字段（含 cm/g/cm³ 单位），空值标「未记录」，并追加方法、限制两行说明。
- `tools/forestry/planting-density.html`：公式框由固定 `×1.1` 改为 `×(1+损耗率%)`；`calc()` 维护 `__pdValid`，`saveHistory()` 仅在有效计算后保存，非法输入不再写入历史。
- `tools/statistics/paired-t-test.html`：`__ptP()` 按 t 符号直接取小尾 `two/2`，负向极端单尾不再因 `1−right` 相消归零；`__ptP(-1e200,1,'left').p` 实测 `3.1831e-201`。
- 验证：food 206/206、health 125/125、healthcare 164/164、archaeology 47/47、forestry 26/26、statistics 490/490；`python _build.py` 后关键串与深度解析算例存活。
- Puppeteer：0 Brix 显示 `0.00`；酒精页有效→清空体重后标尺 opacity `1→0`；配对 t 左尾 `3.1831e-201`；造林无效输入历史 0 条、恢复有效后 1 条；遗物 CSV 含「长(cm)」「排水法」「不用于鉴定」。
- 删除卡片：酒精估算标尺与驾驶示例、遗物测量两张、配对 t 负向单尾；酒精度换算、造林密度移入待裁断。
