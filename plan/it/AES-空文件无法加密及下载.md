# AES：空文件无法加密及下载

## 问题

`tools/it/aes-encryptor.html` 文件读取后把内容以 Base64 放入输入框；零字节文件的 Base64 是空串，`encrypt()` 先以 `!inputText` 拒绝，文件模式判断也要求非空 `currentFile.base64`。即使能产生零字节明文，`downloadDecryptedFile()` 也因 `!__aesLastPlainBytes.length` 拒绝下载。源码静态分析，具体浏览器流程待核验。

## 解决方案及验证

明确区分“未选择文件”和“已选择空文件”，按所选模式处理零字节明文；允许下载已成功解密的空字节数组。覆盖 CBC 填充及流模式、空文件加密与解密往返，同时验证空文本和未成功解密仍有明确提示。
