# 2026-12-01 science 第67批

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
