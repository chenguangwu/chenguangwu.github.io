# 第939批：圆排列文档整数口径、边界 FAQ、完整历史与精确 CSV

- 批次：2026-12-07，数学行业第939批（2 张卡）
- 提交：仅本地 commit，未 push（等待用户明确通知）
- 涉及页面：`tools/math/circular-permutation.html`、`i18n/tools/content_deepdive.json`

## 圆排列：说明/FAQ 与实际 BigInt 算法及边界不一致

- 公式说明由“对数空间 + 科学计数”改为实际实现：BigInt 精确整数、千位分隔显示、n 上限 1000；明确只适用于互不相同元素，重复元素、固定座位等不适用。
- 边界说明统一：圆排列 `(n−1)!` 在 `n=1` 约定为 1；项链/手镯翻转等价在 `n≥3` 时 `(n−1)!/2`，`n=1、2` 时仍为 1，避免公式算出 `1/2` 或与页面结果 1 矛盾。
- 可见 FAQ、FAQPage JSON-LD、公式与标准引据表、结果解读同步；新增“圆排列公式适用于哪些情况？”FAQ，明确不同元素/旋转等价前提。
- 深度解析 FAQ 的权威源为 `i18n/tools/content_deepdive.json`（构建会重写页面 FAQ 与 JSON-LD），本次改数据源而非只改 HTML；`indent=1` 保持。

## 圆排列：历史与导出截断精确整数

- 新增 `__circularState()`：解析正整数 `n`，用 `__circularFactorial()` 计算 `p=(n−1)!`、`nf=n!`、`neck=n≥3?p/2:1`，全部 BigInt 精确值。
- 历史记录不再只存 2000 字符结果摘要：独立保存 `n`、`p`、`nf`、`neck` 四个完整纯数字字段；历史表头映射为“元素个数 n / 圆排列数 / 全排列 / 项链排列数”，结果列只显示位数摘要，不冒充完整值。
- 导出改为从当前 `__circularState()` 直接生成 CSV（`TBKit.util.exportCsv`），四行均为完整纯数字；不再读取可能截断/过期的历史表。
- 输入无效或 n 超上限时 `__circularState()` 返回错误，导出直接停止；历史写入失败时在结果区显示“历史保存失败（…）；当前结果仍可导出”，不静默丢弃。
- 历史回放恢复 `n` 后重新计算；`__circular_permutationResText()` 若被调用，超 2000 字符会带“已截断；完整精确值见历史字段”标记，不再无提示截断。
- 公式、主结果标签和错误提示支持英文动态输出；`toolbox:langchange` 时重算。

## 验证

- `node scripts/verify_math_calc.js math/circular-permutation`：**7/7**（新增 n=1、n=2 边界用例）。
- `node scripts/verify_math_calc.js`：**283/283**。
- 英文探针：`--check math/circular-permutation` 残留 **0**；`--smoke --en` 异常 **0**（jsdom 提示“点击按钮无输出变化”为已知桩限制）。
- Puppeteer 真机：
  - n=1 → 圆排列/全排列/项链均 1；n=2 → 1/2/1；n=3 → 2/6/1；n=4 → 6/24/3。
  - n=1000 → 历史字段长度 `p=2565`、`nf=2568`、`neck=2565`，无截断；localStorage 记录约 8.1KB。
  - CSV 下载 7757 字节，四行纯数字；`p` 以 `402387260077093773…` 开头，`nf` 为 1000! 完整 2568 位。
  - FAQPage JSON-LD 解析出 3 个问题，含 n≥3/n=1,2 边界与适用前提。
  - 英文态主结果标签为英文（`Circular permutations`、`Full permutations`、`Bracelet/necklace count`），FAQ 英文完整。

## 变更文件

- `tools/math/circular-permutation.html`
- `i18n/tools/content_deepdive.json`
- `i18n/tools/en/math/circular-permutation.json`
- `scripts/verify_math_calc.js`
- `sw.js`（构建产物）
