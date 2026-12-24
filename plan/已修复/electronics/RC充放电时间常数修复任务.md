# RC充放电时间常数修复任务

- 工具页：`tools/electronics/calc-time-2.html`
- 行业目录：`electronics`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-电子-第4批-RC时间常数守卫精度与历史解耦

# 2026-12-07 电子 第4批：RC 时间常数守卫 / 自适应精度 / 历史解耦 / 文案收口

## 涉及卡名
- RC充放电页面宣传电压曲线但无相应输入输出（`tools/electronics/calc-time-2.html`）
- RC时间常数空值负值仍输出与零截止频率（同页）
- RC截止频率及复制值舍入为零（同页）
- RC历史输入逐键保存且恢复产生新记录（同页）

## 根因
1. 公式说明承诺 `v(t)=V(1−e^-t/τ)` 充电电压曲线，但页面无供电电压 V 输入、也无逐时刻电压曲线/数据表；深度解析沿用同一口径。
2. `num()` 把空串/非数值归 0，守卫只判 `<0`：空值、负值、0 都能算出 τ=0、fc=0 并写结果与历史；`lastResult` 空态未拦截复制。
3. τ 与 fc 固定 `toFixed(6)/toFixed(2)`：极小 fc 被舍成 `0.00 Hz`，复制串同样失真。
4. `oninput` 即 `calc()`，每次按键都走历史写入；历史恢复回填后再 `calc()`，被当成一次新计算追加记录；第一方 `saveHistory` 与 TBKit extras 都没有提交/恢复跳过守卫。

## 改动文件
- `tools/electronics/calc-time-2.html`
  - `readRC()` 严格读数：区分空串、非有限数、合法正值；非法时结果区写双语错误、标红输入、`lastResult=''`、置 `__rcInvalid`，不写历史。
  - 新增 `fmtTime()` / `fmtFreq()`：时间按 s/ms/μs/ns、频率按 Hz/kHz/MHz 自适应，小值用 `toPrecision` 保留有效数字，不再固定两位小数出 `0.00`。
  - `calc(commit)` 增加提交标志：`oninput` 调 `calc(false)` 只刷新显示；计算按钮/预设/重置调 `calc(true)`；`saveHistory` 与 extras 均受 `__rcSkip / __rcInvalid / __rcCommit` 守卫；`restoreHistory` 置跳过标志后回填并重算，不追加新记录。
  - `copyRes()` 无效态拦截，不复制旧结论。
  - 公式说明删除 `v(t)` 电压曲线表述，补充「本工具不提供供电电压输入与逐时刻电压曲线，仅给出时间常数、各阶段时间与截止频率」的边界声明。
- `i18n/tools/en/electronics/calc-time-2.json`：同步新公式说明英文译文。
- `scripts/verify_electronics_calc.js`：RC2-1～RC2-4 四条回归用例；基线用例期望值改为新自适应格式 `150.0 ms`。

## 回归用例
- RC2-1：电容清空 → 结果区含「大于 0 / positive」，不出 τ 与 fc（修复前出 τ=0、fc=0）。
- RC2-2：电阻 -100 → 判无效（修复前允许负值进入计算）。
- RC2-3：R=1MΩ、C=1000μF，fc 极小，结果与复制串不得出现 `0.00 Hz`，保留有效数字。
- RC2-4：`saveHistory` 含 `__rcSkip` 守卫、`calc` 含 `__rcCommit`、extras 受提交标志约束。

## 实际跑过的校验
- `node scripts/verify_electronics_calc.js calc-time-2`：5/5 通过（本批 4 条 + 基线 1 条）。
- 真机 Puppeteer（8143 端口）：空电容/负电阻均出错误提示；小 fc 显示 `0.000159 Hz` 而非 0.00；逐键 `calc(false)` 不增历史，提交 `calc(true)` 才记录；历史恢复记录数不变；无效态复制被拦截；无 pageerror。
- `node scripts/_en_i18n_probe.mjs --check electronics/calc-time-2`：英文态残留 0 页。
- `python3 _test_static.py`：失败 0；`python3 _audit_assets.py --check`：0 死链 / 0 lang 缺失 / 0 重复 id。

## 未覆盖面
- 未补充供电电压 V 输入与电压曲线表/图（按卡片口径选择「删除曲线表述」路线）。
- 旧历史记录在新守卫下的回放仅验证不新增记录；旧记录内容格式未做迁移。
- 充放电百分比（63.2/95/99.3）未对照教材数值逐条复核。

---

## 复核重做记录（2026-12-24，分片4 独立核实）

### 复核结论
**已修复在位，移交。** ① `readRC()` 严格读数：空/非有限/≤0 判无效，结果区写双语错误、标红、`lastResult=''`、置 `__rcInvalid`，不写历史（`:199/:217-220`，RC2-1/RC2-2）；② `fmtTime()`/`fmtFreq()` 自适应单位与有效数字，极小 fc 不被舍成 `0.00 Hz`（`:204-205/:229-230`，RC2-3）；③ 历史解耦：`calc(commit)` 提交标志，`saveHistory`/extras 受 `__rcSkip/__rcInvalid/__rcCommit` 守卫，恢复回填不追加新记录（`:208/:216/:310`，RC2-4）；④ 复制无效态拦截（`:212`）；⑤ 公式说明删除 v(t) 电压曲线承诺，明确「不提供供电电压输入与逐时刻电压曲线」的边界（`:154`）；⑥ 本批把标题/表头「标准引据/出处标准」改为「公式与参考说明/参考说明」（`:167/:173`）。

### 源码核实
- `:198-212` 状态/守卫/复制；`:216-230` 计算与格式化；`:310` extras 门控。
- 探针：RC2-1～RC2-4、基线 150.0 ms。

### 验证
- `node scripts/verify_electronics_calc.js`：68/68。

### 未覆盖保留
- 未补供电电压 V 输入与电压曲线表/图；旧历史记录格式未做迁移；63.2/95/99.3 百分比未对照教材逐条复核。
