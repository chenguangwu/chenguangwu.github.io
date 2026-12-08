# Rabbit 解密：非 UTF-8 明文被静默替换

## 问题

解密后用 `TextDecoder` 的非严格模式解码，非法 UTF-8 字节替换成 U+FFFD，同时提示解密成功；异常回退到 Hex 的分支因此通常不会执行。二进制明文或错误密钥产生的非 UTF-8 字节无法无损复制，且流密码本身无法验证密钥是否正确。

## 解决方案

保留并展示 Hex/Base64 明文字节，文本视图采用严格 UTF-8 解码并对失败给出说明；提示成功计算不代表密钥正确或密文完整。覆盖非 UTF-8 字节、合法文本与错误密钥。

## 受影响工具路径

- `tools/it/rabbit.html`（`process` 解密结果）

## 修复记录（2026-12-02）

- 问题定位：解密分支 `TextDecoder('utf-8',{fatal:false})` 把非法字节替换为 U+FFFD，catch 回退 Hex 几乎不触发，仍提示解密成功。
- 修复位点：`tools/it/rabbit.html` `process()` 解密分支
  - 改用 `TextDecoder('utf-8',{fatal:true})` 严格解码；
  - 严格解码失败时不替换成 U+FFFD，输出 `Hex: <bytes>  Base64: <bytes>` 供无损复制；
  - 成功提示区分：解密完成并注明「流密码无法校验密钥是否正确」。
- 验证证据：`node scripts/verify_it_calc.js it/rabbit` **8/8**；`RABUTF8` 源码探针断言存在 `fatal:true`、Hex/Base64 回退与「非 UTF-8 明文字节」说明；桩内错误密钥解出的非 UTF-8 字节已实际落到 Hex/Base64 回退分支。
- 剩余限制：流密码无法从输出判定密钥是否正确，提示仅作说明；本段未重跑构建产物。

<!-- 格式待核：修复记录含自由段落/子标题或未识别标签，保留原结构未自动拆四节 -->
