# PBKDF2：异步派生结果可能覆盖新参数

## 问题
派生操作异步等待 Web Crypto，缺少请求顺序控制。先后发起不同参数的两次计算时，较早请求若后完成会覆盖较新结果；清空后旧请求也可能再次写入结果。该竞态根据源码判断，需浏览器复现。

## 解决方案
为每次派生分配请求标识，输入变化或清空时使旧请求失效，仅最新有效请求可更新结果与错误状态；用高低迭代交替和清空场景验证。

## 受影响的工具路径
- `tools/it/pbkdf2.html`
## 修复记录（2026-12-02）

### 原问题
- `derive()` 两次 `await crypto.subtle` 后无顺序控制，慢请求后完成会覆盖新结果；`clearAll()` 也未使在途请求失效。

### 修复位点
- `tools/it/pbkdf2.html` 新增模块级 `__pbkdf2Req` 计数器；`derive()` 入口 `req=++__pbkdf2Req`，两次 `await` 后各判 `req!==__pbkdf2Req` 即放弃写入，catch 中同样先判失效；`clearAll()` 自增计数器使在途请求失效。

### 验证证据
- `node scripts/verify_it_calc.js it/pbkdf2` **3/3**；探针 `PBKDF2RACE OK` 断言计数器、两处 await 后失效检查、清空自增均存在。

### 剩余限制
- 桩环境无真实 Web Crypto，未在浏览器复现高低迭代交替竞态；本段未重跑构建产物。
