# CSS 关键帧动画批量生成（随机）修复任务

- 工具页：`tools/design/generator-10.html`
- 行业目录：`design`
- 汇总来源卡片：4 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-09-第54批-CSS动画生成器模板口径

# 第 54 批：CSS 动画生成器深度解析改为内置模板口径

- 日期：2026-12-09
- 目标页：`tools/design/generator-10.html`
- 复核卡：`plan/复核失败/2026-11-30-design-第15批-关键帧描述与图层组合.md`

## 问题

页面定位已收窄为“8 种内置模板批量出码”，但深度解析仍写“关键帧可视化”，旋转示例要求用户“输入 0→360deg、1s linear infinite”；页面没有起止角度输入控件，示例要求了页面不提供的能力。

## 修复

- `i18n/tools/content_deepdive.json` 的 `design/generator-10` 标题改为“CSS动画生成器（8种内置模板批量出码）”。
- 示例标题改为“生成旋转模板动画”，正文改为“选择 rotate 旋转模板，统一设置 1s linear infinite；从固定 rotate 关键帧模板生成 @keyframes”。
- 英文第三层补齐新标题、示例标题与正文映射，删除旧“0→360deg”示例译文。
- 不改生成器控件、模板数量与预览逻辑。

## 验证

- `node scripts/verify_design_calc.js`：532/532。
- Puppeteer 真机中英文页面：
  - 中文 h2 为“8种内置模板批量出码”，示例为“生成旋转模板动画”，正文为 rotate 模板；
  - 英文 h2 为 `8 Built-in Templates`，示例为 rotation-template；
  - 中英文均无“关键帧可视化”“0→360”或 `Keyframe visualisation` 残留；
  - 无 `pageerror`。
- 未覆盖：未重新逐一复测本卡其余子项（断点边界、视口负值、进度条图层），仅针对本轮复核失败的深度解析文本。

## 文件

- `i18n/tools/content_deepdive.json`
- `i18n/tools/en/design/generator-10.json`
- `tools/design/generator-10.html`（构建产物）
- 构建产物随提交更新。

---

## 来源卡片 2：2026-12-09-第55批-CSS动画批次名跨标签唯一

# 第 55 批：CSS 动画批次名跨标签唯一

- 日期：2026-12-09
- 目标页：`tools/design/generator-10.html`
- 复核卡：`plan/复核失败/2026-11-30-design-第5批-唯一命名与部分成功.md`

## 问题

批次名只依赖 `localStorage` 中的 `__g10_batch_seq`。当两个标签页同时打开且存储不可用时，各自都从 0 自增到 1；若随机编号相同，两页会生成相同的 `@keyframes` 名称与 class，合并 CSS 后互相覆盖。

## 修复

- 新增每页唯一标签 `__g10PageTag`：
  - 优先 `crypto.randomUUID()`；
  - 次选 `crypto.getRandomValues()`，不依赖 `Math.random`；
  - 最后回退 `Date.now()+performance.now()+Math.random()`。
- 动画名称改为 `模板-编号-b批次-页标签`，批次内仍用 `usedNames` 去重。
- 保留原有批次序号递增与刷新后首批换号逻辑，保留随机值按条缓存。
- `verify_design_calc.js` 新增 `G10TAG` 静态守卫，防止页面标签被移除。

## 验证

- `node scripts/verify_design_calc.js`：533/533。
- Puppeteer 双标签真机：
  - 两个页面都在加载前把 `localStorage` getter 改为抛错（模拟存储不可用）；
  - 两页均固定同一 `Math.random` 序列、50 条 `fadeIn`、`gen(true)`；
  - 每页 50 个名称各不相同，两页名称交集为 0；
  - 无 `pageerror`。
- 未覆盖：未模拟同时禁用 `crypto.randomUUID`、`getRandomValues`、`performance.now` 的极端旧浏览器；该路径仍有“时间+随机”回退，不宣称绝对唯一。

## 文件

- `tools/design/generator-10.html`
- `scripts/verify_design_calc.js`
- 构建产物随提交更新。

---

## 来源卡片 3：2026-12-11-science-design-第340批-热传递描述与关键帧示例

# 第340批：热传递描述区分速率与总热量、关键帧示例复核

日期：2026-12-11

## 修复
- `i18n/tools/science.json`、`i18n/tools/en/_common.json`、`i18n/tools/en/science/heat-transfer-calculator.json`
  - 简介与描述由「按 Q=mcΔT 计算传导、对流与辐射的热量传递」改为「支持传导、对流、辐射三种传热速率，并按 Q=mcΔT 另算比热容总热量」；构建后的 description / og / twitter / JSON-LD 四处元数据同步更新。
- `tools/design/generator-10.html` 复核：深度解析标题已为「CSS动画生成器（8种内置模板批量出码）」，不再出现「关键帧可视化 / 0→360deg」输入要求；原卡所述回退在当前源码不存在。

## 验证
- `node scripts/verify_science_calc.js`：750/750 通过；新增 `HEATDESC` 源码锁，要求页面无旧文案且含「三种传热速率」「另算比热容总热量」。
- `node scripts/verify_design_calc.js`：537/537 通过。
- `python _build.py` 已重建；构建后页面无旧描述。
- 未做热力学专业复核；本轮只统一页面说明与实际计算模式。

## 分流
- 无。热传递卡修复删除；关键帧卡经复核为已修复，删除。

---

## 来源卡片 4：关键帧生成器批量结果名称可能重复

# 关键帧生成器批量结果名称可能重复

## 问题
每条动画名称仅由模板名和 1～999 的随机数组成，批量指定同一动画类型时没有去重；名称碰撞会产生同名 class 和 keyframes，而各条随机时长、方向等参数可能不同，合并使用时后面的规则覆盖前面的规则。生成 50 条同类型结果时碰撞概率约 71%。

## 解决方案
在本次生成批次内保证 class 与关键帧名称唯一，必要时允许添加可自定义的前缀；验证最大生成数、固定同一类型及多批代码合并的使用情形。

## 受影响工具路径
- `tools/design/generator-10.html`

## 复核失败证据（静态）

- `tools/design/generator-10.html:236`–`237` 的缓存和批次号仅存于页面内，刷新后批次号重置为 0；`247`–`253` 首次生成又使用批次 1，`270`–`286` 使用模板名、1–999 的随机数和批次号命名，去重范围仅是当前批次。刷新前后均生成同一模板且随机数相同时，两个批次会产生同名 class 和 keyframes，合并后仍可互相覆盖。关联综合卡称多批代码合并时批次号不会相撞；该承诺不覆盖刷新后的情况。未运行浏览器。

## 修复记录（2026-12-03，p17 复核回迁）

### 原问题
批次序号持久化到 localStorage，刷新后不复用同一批次号；批内 class/关键帧名仍保证唯一。

### 修复位点
本批已在对应工具源码位点修复（详见提交 diff）。

### 验证证据
`node scripts/verify_design_calc.js` 全绿：design 498/498、fun 173/173，无新增失败。

### 剩余限制
见本卡原文与上述复核结论；未覆盖的边界场景以真机复测为准。

## 再次复核失败依据（静态）

- `tools/design/generator-10.html:236-239` 刷新时读取持久化批次号；`:249-255` 只有显式重新生成或序号为零时才递增，`:340` 页面初始化却调用不带参数的 `gen()`。因此刷新后首批复用刷新前批次号，与修复记录“不复用同一批次号”的承诺不符。
- `tools/design/generator-10.html:273-290` 刷新后随机缓存重新产生，名称仍由模板、随机 ID 和该批次号组成，去重仅覆盖当前批；刷新前后随机 ID 相同时，合并结果仍会产生同名规则。仅为静态推导，未运行浏览器。

## 本次复核（2026-12-07）

- 单标签正常刷新已递增序号，但每个标签只在加载时读取 `localStorage` 并在内存中递增。标签 A 首批序号 1、随后标签 B 首批序号 2，A 再生成时也用序号 2；同模板及随机 ID 相同时，合并两批仍会重名。存储不可用或清除时也会重置序号。
- 修复方向：为每次生成使用跨标签、跨刷新足够独立的标识，并在批内用确定性序号保证唯一；说明存储不可用时的保证范围，验证并发标签和受限存储。静态复核，未运行浏览器。

---

## 本次静态复核失败

- 卡片承诺批内 class 和关键帧名称唯一。`tools/design/generator-10.html:283-300` 对名称碰撞最多重试 100000 次，达到上限后仍输出当前名称；若同类型生成时随机值持续相同，批内仍会输出重名。尚需实际环境复核。

## 分片3保留记录（2026-12-24，fix/review-shard3）

- 保留原因：本次静态复核失败：名称碰撞最多重试 100000 次，达上限后仍输出当前名称；同类型随机值持续相同时批内仍可能重名。
- 已核对源码位置：`tools/design/generator-10.html`（见卡内历次源码定位）。
- 基线 verify：`node scripts/verify_design_calc.js` 540/540 全绿（无回归）。
- 未覆盖/待裁断：实际环境复核未做。
## 主Agent复核修正（2026-12-25）

- 复核源码 `tools/design/generator-10.html`：`__g10PageTag`（crypto.randomUUID / getRandomValues / 时间+随机回退）与批次序号持久化仍在；卡面“批内唯一”复核失败点为 `while(usedNames[name] && guard++<100000)` 有限随机重试，`Math.random` 恒定或异常时达上限仍输出重名。
- 修复：改为确定性探测——`while(usedNames[name])` 内先按 `1–999` 循环递增 `c.id = (Number(c.id)%999)+1`（批上限 50 条，必然收敛到唯一 id），极端溢出再追加 `-x<guard>`；批内 class 与 `@keyframes` 使用同一 `name`。批次号 + 本页唯一标签继续负责跨标签/存储不可用时的全局隔离。
- 回归：`scripts/verify_design_calc.js` 新增 `G10UNIQ` 用例：固定 `Math.random=0.42`、`atype=fadeIn`、`cnt=50`，断言 50 条名称互异、均含 `fadeIn-` 前缀与页标签、`@keyframes` 与 class 同名；再次 `gen(true)` 的 50 条与前批零交集。`node scripts/verify_design_calc.js design/generator-10` 通过；`node scripts/check_inline_js_syntax.js` 16745 脚本通过；`python _build.py` 后 `guard<=999` 存活。
- 未覆盖：未用真实多标签浏览器复测（沿用卡内既有 Puppeteer 双标签证据）；极端禁用 `crypto.randomUUID`、`getRandomValues`、`performance.now` 的旧宿主仅走时间+随机回退，不宣称绝对唯一。
