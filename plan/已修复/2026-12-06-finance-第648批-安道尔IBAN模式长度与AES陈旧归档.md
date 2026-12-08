# 第648批：安道尔 IBAN 模式长度矛盾修复，AES 陈旧卡归档

## 原问题

- `tools/finance/iban-validator.html` 安道尔（AD）总长 24，但 BBAN 模式 `4!a12!n2!n2!n4!n` 合计 24 位，扣除国家码与校验位后应为 20 位；模式总长与总长校验自相矛盾，合法 AD IBAN 必然在分段校验报错。
- `AES-解密失败后旧文件仍可下载.md` 称新一轮解密只清文本输出，但当前源码 `decrypt()` 开头已调用 `__aesInvalidatePlain()`。

## 修复位点

- `tools/finance/iban-validator.html` 安道尔 BBAN 改为 `4!n4!n12!n`（合计 20 位 = 24 − 4），与 ISO 13616 的银行 4 位 + 支行 4 位 + 账号 12 位结构一致。
- 全表扫描 BBAN 模式长度：除 AD 外无其它 `length − 4` 不一致项。

## 验证证据

- `python3 _build.py` 成功。
- `node scripts/verify_finance_calc.js` → 961/961。
- AES 卡：`tools/it/aes-encryptor.html:889-891` 已在 `decrypt()` 开头调用 `__aesInvalidatePlain()`，旧字节与下载入口在异步完成前即失效，原反例不成立。

## 构建与门禁

已重跑 `_build.py`；第646批后全量门禁 281/281 全绿（`/tmp/gates_fix3.log`），本批相关 verify 全绿。

## 剩余限制

各国 BBAN 模式仍按公开注册表节选维护，未逐条对照官方最新版本；AD 账户真实性仍需银行侧确认。
