# NanoID 生成器：默认预设改变默认字符集

## 问题

页面初始选择“URL 默认”，字符表包含 64 个字符，含 `_`、`-`。点击“默认参数”预设时，预设写入自定义字符表并触发 input 事件，自动勾选“自定义”；该表只有数字和大小写字母 62 个字符，不包含 `_`、`-`。因此恢复默认后实际生成规则、每位熵和碰撞概率都与初始默认状态不同，且与页面对默认 64 字符表的说明不一致。

## 解决方案

让“默认参数”同时恢复 URL 默认单选项、长度和数量；其他明确使用自定义字符表的预设继续选中自定义。验证从每种字符集切回默认后的选项、字符范围及生成结果，并同步展示当前字符集的熵和碰撞估计。

## 受影响工具路径

- `tools/it/nanoid-generator.html`（字母表选项、`__nanoid_generatorPresets`）
## 修复记录（2026-12-02）

### 原问题
- 「默认参数」预设的 `values` 写入 62 字符 `customAlpha`，`customAlpha` 的 `oninput` 自动勾选「自定义」，导致恢复默认后丢掉 `_`、`-`，与 64 字符 URL 默认表不符。

### 修复位点
- `tools/it/nanoid-generator.html` `__nanoid_generatorPresets()`：新增 `p.alphabet` 字段与 `__applyAlphabet` 回调解对应单选；「默认参数」改为 `alphabet:'url'`、只设 `length:21`/`count:10`，不再写 `customAlpha`；其余三个自定义预设保留 `customAlpha` 并标 `alphabet:'custom'`。

### 验证证据
- `node scripts/verify_it_calc.js it/nanoid-generator` **5/5**；探针 `NPRESET OK` 断言默认预设段无 `customAlpha`、声明 `alphabet:'url'`。

### 剩余限制
- 桩环境 radio.checked 恒 false，未在真机点选预设复核单选态；本段未重跑构建产物。
