# 2026-12-01 science 第67批

## 2026-12-08 复核失败：定标后的原始明细仍发生下溢

- `correlation-calculator.html` 使用定标计算 r，但原始平方和/交叉积明细仍直接相乘累加。X=Y=`0,1e-200` 时页面的 r 为 1，原始平方和行却将两项及交叉积都显示为 0；数学上各为 5e−401，非零。X=Y=`0,1e200` 时该行显示「未定义」，实际是超出数值表示范围而非数学上未定义。
- 建议保留稳定的定标计算，对原始平方和及交叉积采用指数/对数形式表达，或明确提示数值范围导致无法表示而不写成 0 或未定义；逐行乘积也应同样处理。回归覆盖常规、极小和极大同相关样本，分别断言 r 与明细。
- 在 Node 隔离环境执行页面 `calculate()` 复现上述结果；未做浏览器验证。光子、LCM、电池及历史存储其他子项本次未重新全面复核，保留旧记录供后续核验。

## 收口范围

- `tools/science/physics-calculator.html`：光子能量双输入一致性 + 历史写入解耦
- `tools/science/correlation-calculator.html`：相关系数偏差定标，避免中间乘积上溢/下溢
- `tools/science/lcm-calculator.html`：质因数分解时间预算 + 全程 BigInt 精确 LCM
- `tools/science/battery-life-calculator.html`：时间格式先取整再拆分 + 英文单位

## 修复要点

### 1. 光子能量双输入冲突

`E` 未知且 `f`、`λ` 同时填写时，先校验真空关系 `λf=c`（c=299792458，相对容差 1e-6）：

- 冲突：返回 `_error`，显示 `λf`、`c` 和相对偏差，要求只保留一个输入或修正到一致，不再静默优先 `f`。
- 一致：返回 `_note`，明确说明已核验并采用 `f` 计算；如需以波长为主应清空频率。
- 只填 `f` 或只填 `λ` 的原有行为不变。
- 提示文案按 `TBKit.util.isEn()` 输出中/英双语。

### 2. 历史写入异常不再阻断结果

- `saveHistory` 内部 try/catch，成功返回 `true`、失败返回 `false`。
- `calculate()` 结果照常渲染，只在失败时追加「结果已正常显示，但历史未保存…」/英文提示。
- 新增回归覆盖：`storageFail:'quota'` 下 `saveHistory` 返回 `false`，且源码接线断言结果展示与提示均存在。

### 3. 相关系数中间乘积溢出

- 两遍扫描：先求 `maxDx/maxDy`，再用 `u=dx/maxDx`、`v=dy/maxDy` 累加 `suv/suu/svv`，最后 `r=suv/√(suu·svv)` 并夹到 `[-1,1]`。
- X=Y=(0,1e100) 时旧版 `sxx·syy≈2.5e399` 上溢 `Infinity`，`r` 变 0；现得 r=1。
- 分步区改为归一化平方和/交叉积，数据表不再出现 `Infinity` 平方和。
- `parseStrict` 增加非字符串归一，漏传 `undefined/null` 不再抛 `split`。

### 4. LCM 大整数与分解预算

- `gcdBig/lcmBig` 全程 BigInt；`999999937×999999929=999999866000004473` 精确显示，并提示超过 `Number.MAX_SAFE_INTEGER`、转回 Number 会损失精度。
- `factorize` 增加 60 ms 时间预算：超大合数未分解完时显示「剩余部分未完成分解」/英文，LCM 仍精确。
- `fmt` 兼容 BigInt。
- `i18n/tools/content_deepdive.json` 同步更正旧口径「页面按 JS number 显示，工程上应改用 BigInt」，英文词典同步更新。

### 5. 电池时间进位与英文单位

- `fmtTime` 先按展示精度取整总分钟，再拆天/时/分：119.75 min→`2小时`（旧版 `1小时 60分钟`）；1439.5 min→`1天`（旧版 `23小时 60分钟`）。
- 英文态使用单复数完整单位：`1 day`、`1 hour`、`30 minutes`、`1 second`；中文态保持「秒/分钟/小时/天」。

## 验证

- `node scripts/verify_science_calc.js`：**449/449**（新增 7 条，更新相关系数旧口径 2 条）。
- Puppeteer 真机 `/tmp/check_batch67.js`：**7/7**（光子冲突/一致、历史 quota、相关系数 1e100、LCM 大数/预算、电池三态）。
- `python3 _test_static.py`：**4663 passed / 0 failed / 0 warnings**。
- `node scripts/check_inline_js_syntax.js`、`node scripts/audit_inline_marker_placement.js`、`python3 scripts/audit_zh_data_restore.py`：全部通过。
- `python3 _audit_links.py --check`：16831 文件 / 166820 内链，**0 死链**。
- `python3 _audit_assets.py --check`：**0 死链 / 0 lang 缺失 / 0 重复 id**。
- 英文探针 4 页：**残留 0 页**。
- `_build.py` 二次构建后关键改动 grep 存活。

## 变更文件

- `tools/science/physics-calculator.html`
- `tools/science/correlation-calculator.html`
- `tools/science/lcm-calculator.html`
- `tools/science/battery-life-calculator.html`
- `i18n/tools/content_deepdive.json`
- `i18n/tools/en/science/lcm-calculator.json`
- `scripts/verify_science_calc.js`
- `sw.js`（构建产物）

## 本次复核失败依据

- `tools/science/physics-calculator.html:606-621,634-646` 的存储失败提示说可导出当前结果，但 `:149,747-758` 的导出按钮只导出物理常数表；存储失败时这一补救提示不准确。
- `tools/science/correlation-calculator.html:240-250,263-282` 先直接求和再计算偏差；X=Y=`1e308,1.5e308` 均为有限数、理论 r=1，但求和上溢，归一化不能得到正确结果。
- `tools/science/lcm-calculator.html:269-277,295-310` 先以 Number 判整数、后转 BigInt；`1.0000000000000001` 舍入为 1 后被接受，计算的是舍入值而非准确输入。该问题也已记于第61批。

2026-12-04 合并主线 `bc9d8760df` 后静态复核：`tools/science/lcm-calculator.html:272-279` 已拒绝原有含小数点示例；但科学计数法 `10000000000000001e-16` 的精确值为 1.0000000000000001，不含小数点，经 `Number` 舍入为 1 后仍被接受。未运行页面，其他失败依据保留。
- `tools/science/correlation-calculator.html:263-281`：X=`0,5e-324,5e-324`、Y=`0,0,5e-324` 理论 r=0.5；均值分别舍入为 `5e-324` 和 0，偏差归一化后得到 r=0，等比例缩放未保持相关系数。
- `tools/science/lcm-calculator.html:281-293,322-326`：共享截止时间过后，后续每个 `100140049`（10007²）仍试除 4096 次才检查时间；重复 1000 项即额外试除 4096000 次，超时后工作量仍随项数增长，无法有效限制整批分解。
- `tools/science/battery-life-calculator.html:416-425,450-461`：容量 239 mAh、电流 14400 mA、效率 100% 时为 59.75 秒；秒分支取整后直接显示“60 秒”，没有进位至分钟。原单卡明确要求覆盖亚分钟。
- 仅静态推导，未运行项目或浏览器；光子双输入与电池时间仅静态部分复核，交互待运行，不视为通过。

## 归档说明（2026-12-03，p16 复核回迁）

**状态：待专业裁断，未改源码（综合 bundle，子项结论见下）。**

### 子项核验
- 待裁断：`tools/science/physics-calculator.html:606-621,634-646` 的存储失败提示说可导出当前结果，但 `:149,747-758` 的导出按钮只导出物理常数表；存储失败时这一补救提示不准确。
- 待裁断：`tools/science/correlation-calculator.html:240-250,263-282` 先直接求和再计算偏差；X=Y=`1e308,1.5e308` 均为有限数、理论 r=1，但求和上溢，归一化不能得到正确结果。
- 待裁断：`tools/science/lcm-calculator.html:269-277,295-310` 先以 Number 判整数、后转 BigInt；`1.0000000000000001` 舍入为 1 后被接受，计算的是舍入值而非准确输入。该问题也已记于第61批。
- 待裁断：`tools/science/correlation-calculator.html:263-281`：X=`0,5e-324,5e-324`、Y=`0,0,5e-324` 理论 r=0.5；均值分别舍入为 `5e-324` 和 0，偏差归一化后得到 r=0，等比例缩放未保持相关系数。
- 待裁断：`tools/science/lcm-calculator.html:281-293,322-326`：共享截止时间过后，后续每个 `100140049`（10007²）仍试除 4096 次才检查时间；重复 1000 项即额外试除 4096000 次，超时后工作量仍随项数增长，无法有效限制整批分解。
- 待裁断：`tools/science/battery-life-calculator.html:416-425,450-461`：容量 239 mAh、电流 14400 mA、效率 100% 时为 59.75 秒；秒分支取整后直接显示“60 秒”，没有进位至分钟。原单卡明确要求覆盖亚分钟。
- 其余子项：沿用原记录修复，本轮静态复核未再发现新反例；未做浏览器真机/性能实测。

### 剩余限制
开放子项多属数值/统计口径、边界策略、历史与图表一致性或共享组件（`js/tool-kit.js`）改造；需专项核验与真机实测后再处理，本分片保持现状。

### 二次修复（2026-12-03）

**复核范围**：本卡原「待专业裁断」条目对照当前源码二次核验；原“待裁断”文本与结论保留。

**仍保留裁断**：其余条目属数值下溢/上溢与精度、统计模型与口径、标准/规格、真机读屏或共享组件改造，本批未改源码，继续待专业裁断；验证：`node scripts/verify_science_calc.js` 713/713，基线未下降。

## 本次静态复核失败证据（2026-12-03）

物理计算器承诺历史写入失败时返回失败并在结果中提示。页面 `tools/science/physics-calculator.html:27` 引入公共脚本；`js/common.js:9-32` 将 `Storage.prototype.setItem` 的配额或权限异常吞掉并返回 `undefined`。因此正常加载公共脚本后，若底层历史写入抛出此类异常，`tools/science/physics-calculator.html:692-705` 的 `saveHistory()` 仍会走到 `return true`；`:673-675` 随即跳过结果中的「历史未保存」提示。公共层提示最多出现一次，之前已提示过时后续失败也不会再出现。以上为静态推断，未执行页面或测试。

### LCM 旧反例复核（master 183bb18fbb，静态）

`tools/science/lcm-calculator.html:273-295,302-305` 现按字符串判断科学计数法是否精确为整数；原反例 `10000000000000001e-16` 不再因 `Number` 舍入被接受。仅确认这一具体路径，未运行页面，不代表本卡其余问题已解决。

## 后续源码复核（2026-12-04）

- 合并 master `d7dc33602b` 后，`tools/science/lcm-calculator.html:307-317` 在共享截止时间已过时进入分解即返回，并将循环内时间检查间隔由 4096 次缩短为 256 次。此前“截止时间已过后每个后续数字仍先试除 4096 次”的具体静态反例已消除。
- 本次未运行页面或性能测试，不据此认定整体性能达标；其余问题及待裁断事项保留。


## 修复记录（第226批，2026-12-10）

- 本卡 2026-12-08 复核项与第223/225批同源：`correlation-calculator.html` 原始平方和/交叉积已改为按归一化量与尺度还原，超出双精度时显示 `≈5.000e±xxx` 对数估算，不再显示 0 或「未定义」；明细乘积同样处理。
- 旧反例「1e308/1.5e308 求和上溢」与「5e-324 次正规均值舍入」经真机复测已由稳定均值/归一化偏差路径修复：前者 r=1，后者 r=0.5。
- `lcm-calculator.html` 已按字符串+BigInt 精确解析科学计数法，`10000000000000001e-16` 精确值非整数被拒绝；`battery-life-calculator.html` 秒数≥60 已折算为 1 分钟，`fmtTime(59.75/3600)` 输出「1 分钟」。
- 光子存储失败提示已由旧「导出当前结果」改为「可复制当前结果留存」，导出按钮仅物理常数表的口径不再矛盾。
- 验证：新增 4 条 science 用例（超大相关 r=1、次正规 r=0.5、LCM 精确拒绝、电池 59.75 秒→1 分钟），`node scripts/verify_science_calc.js correlation-calculator lcm-calculator battery-life-calculator` 33/33；超大/次正规相关系数另经真机 Puppeteer 复测通过。
