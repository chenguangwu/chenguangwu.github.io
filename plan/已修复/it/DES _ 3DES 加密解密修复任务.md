# DES _ 3DES 加密解密修复任务

- 工具页：`tools/it/des.html`
- 行业目录：`it`
- 汇总来源卡片：2 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-14-it-第603批-DES字节视图与BOM

# DES 解密：合法 UTF-8 分支没有字节视图与真实性提示，BOM 会丢

- 卡名：`DES解密-非UTF8结果被替换仍提示成功`
- 工具：`tools/it/des.html`

## 复核定位
严格 UTF-8（`fatal:true`）已能识别非法字节，但：
1. 走合法 UTF-8 分支时只把文本写进 `#output` 并提示「解密成功」，没有任何字节级视图，也没有「填充通过不代表密钥或密文正确」的提示；
2. `TextDecoder` 默认 `ignoreBOM:false`，前导 BOM（EF BB BF）被吞掉，信息丢失。

## 修复位点
- `process()` 解密分支改为三态：
  - `new TextDecoder('utf-8',{fatal:true, ignoreBOM:true})` 保留 BOM；
  - 合法 UTF-8：输出文本 + `#desByteView` 显示原始字节 Hex（>256 字符截断并提示可用导出取完整值）+ 警示「填充与长度检查通过，不代表密钥或密文一定正确」；
  - 非法 UTF-8：输出 Hex，`#desByteView` 给出完整 Hex + 明确提示。
- `process()` 入口同时清空 `#desByteView`，避免上一次的字节视图残留。
- 新增 `<div id="desByteView">`（输出框下方，可换行展示长 Hex）。

## 验证证据
- 新增 `DESBV`：3DES-ECB/hex 加密 `Hi` 后解密，`#desByteView` 必须含「原始明文字节」且 `#output` 回到 `Hi`（旧实现无该视图 ⇒ BAD）。
- 新增 `DESHEX`：显式 Hex 模式下 `zz` 必须报「合法的十六进制字符」。
- 新增 `DESAMB2`：32 个 `0` 自动模式必须报 Hex/Base64 歧义。
- 既有 `P8-29 非 UTF-8` 用例（fatal + Hex 兜底）继续通过。
- `node scripts/verify_it_calc.js base64-converter des`：57/57 通过；构建后 grep 确认 `desByteView` 与 `ignoreBOM:true` 存活。

## 剩余限制
- 字节视图只显示解密方向；加密方向仍是编码结果本身。
- 未做浏览器真机（粘贴大密文时的滚动/换行表现）。

---

## 来源卡片 2：2026-12-14-it-第603批-DES编码歧义与严格Hex

# DES 解密：密文编码自动猜测存在静默歧义，Hex 模式不校验字符集

- 卡名：`DES解密-密文编码自动猜测发生歧义`
- 工具：`tools/it/des.html`

## 复核定位
1. 自动模式只在「Hex 且含 a-f」时才判歧义：`'0'.repeat(32)` 是 16 字节合法 Hex、也是 24 字节合法 Base64，且两者都是 8 的整数倍，旧代码直接按 Hex 解密，用户拿到的是错误的明文而没有提示；
2. `parseHex()` 只校验长度为偶数，`hexToBytes` 的 `parseInt` 会把非法字符解析成别的字节（如 `zz` → 0）。
3. 说明区仍写「纯十六进制且偶数长度则按 Hex 解析」，与守卫口径不一致。

## 修复位点
- 自动模式：`isHex && isB64 && compact.length>=8` 一律抛「同时符合 Hex 与 Base64 字符集，请明确选择」，不再依赖是否含 a-f。
- `parseHex()`：先 `/^[0-9a-fA-F]+$/` 字符集校验、再偶数长度校验，最后才转字节；用去空白的 `compact` 而非原文 `t`。
- 工作原理文案同步改写（严格解析 + 歧义要求用户选择 + 严格 UTF-8 + 字节视图）。

## 验证证据
- `DESAMB2`：`'0'.repeat(32)` 自动模式必须报歧义（旧实现静默成功 ⇒ BAD）。
- `DESHEX`：显式 Hex 的 `zz` 必须报字符集错误（旧实现静默解出错误字节 ⇒ BAD）。
- 既有 `IT-N296`（FIPS 向量 + 失败清空输出）与 `DES3CORE` 回归通过。
- `node scripts/verify_it_calc.js base64-converter des`：57/57 通过；构建后 grep 确认新守卫与文案存活。

## 剩余限制
- 自动模式现在对「所有长度 ≥8 且字符全在 0-9a-f」的输入都要求显式选择（这是有意的行为收紧，会在 UI 上多一步确认）。
- 未统计全站其他页面是否复用同一解析逻辑。

---

## 复核重做记录（2026-12-24，分片1 独立核实）

核实：逐条对照原卡历次修复记录与当前源码，修复点仍在位；`node scripts/verify_it_calc.js it/des` 全部通过（本轮 it 29 张修复卡 + 80 张既有修复卡合计 3288/3288 通过）。未发现回退，移交 `plan/已修复/it/`。
未覆盖：未跑真实浏览器 E2E / 英文探针（本轮该 slug 无源码改动）。
