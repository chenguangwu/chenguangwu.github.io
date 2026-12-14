# 2026-12-14 第665批：CAGR 零终值案例、404 口径、JSON 快照、rem 导出、丝杠守卫

## 处置卡片（本批 5 张）

### 1. CAGR-零终值缺少可见案例说明-2026-12-08（finance）

- 工具：`tools/finance/cagr.html`；字典 `i18n/tools/en/finance/cagr.json`。
- 问题：零终值（价值归零）场景缺少可见案例说明，英文态未覆盖终值为 0、CAGR=−100% 的表述。
- 修复位点：`cagr.json` 补零终值案例新句译文（终值允许为 0：正初值、正期限下价值归零，CAGR=−100%；终值为负时根号内为负无定义）。
- 验证证据：`node scripts/verify_finance_calc.js` 993/993 通过。
- 残留限制：负终值/根号内为负的边界提示仍按现有口径；未做真机财务复核。

### 2. HTTP状态码-404描述过度断定资源不存在（it）

- 工具：`tools/it/http-status.html`；字典 `i18n/tools/en/it/http-status.json`。
- 问题：404 描述过度断定「请求的资源不存在」，与 RFC 7231「未找到当前表示、或不愿披露是否存在」口径不符。
- 修复位点：工具页 404 条目改为「服务器未找到目标资源的当前表示，或不愿披露其是否存在；404 不区分临时与永久，永久移除可参照 410」；英文字典用现行 404 摘要新键替换过时键，删除失效旧键「请求的资源不存在。」。
- 验证证据：`node scripts/verify_it_calc.js` 3208/3208 通过；构建后 grep 旧断言串无残留。
- 残留限制：各状态码的工程适用场景未做真机核验。

### 3. JSON修复-输入修改后复制旧结果及能力说明矛盾（it）

- 工具：`tools/it/json-repair.html`；字典 `i18n/tools/en/it/json-repair.json`；深度解析数据源 `i18n/tools/content_deepdive.json`（`it/json-repair`）。
- 问题：输入修改后仍可能复制/导出上一次结果；能力说明与实际启发式边界矛盾。
- 修复位点：新增 `__json_repairSnap` 快照，导出/历史基于当前有效快照；能力说明同步为启发式边界——只移除注释、转双引号、补裸键引号、删尾随逗号，不补齐缺失逗号或括号，结构严重损坏（缺括号/引号未闭合）仍可能失败；`content_deepdive.json` 场景与示例同步。
- 验证证据：`node scripts/verify_it_calc.js` 3208/3208 通过；构建后 grep `__json_repairSnap` 存活。
- 残留限制：启发式修复是否改变原意须人工复核；敏感数据本地处理提示已在页面，未做真机剪贴板与异常输入验证。

### 4. rem转px-输入变更后结果和导出过期（design）

- 工具：`tools/design/rem-to-px.html`。
- 问题：输入变更后结果与导出沿用旧快照，导出表与当前计算不一致。
- 修复位点：新增 `__rem_to_pxSnap`，导出改为由当前有效快照构造；输入变更后快照随之刷新。
- 验证证据：`node scripts/verify_design_calc.js` 539/539 通过；构建后 grep `__rem_to_pxSnap` 存活。
- 残留限制：导出小数精度与单位标注未做真机下载核验。

### 5. robotics-丝杠速度-错误状态与曲线精度（robotics）

- 工具：`tools/robotics/lead-screw-speed.html`。
- 问题：附加表/曲线在空值、非有限值或导程 ≤0 时仍保留上一批旧图旧表；小线速度被预四舍五入到 0.0000。
- 修复位点：
  - extras 层对空值/非有限/导程 ≤0 清空旧表；
  - sweep 无效时返回 null，图表与数据表清空 innerHTML，不保留旧图旧表；
  - 线速度由原始值计算，不预四舍五入到 0.0000；
  - 监听 `toolbox:langchange` 重绘图/表。
- 验证证据：`node scripts/verify_robotics_calc.js` 90/90 通过（构建前后各一次）。
- 残留限制：多头丝杠导程口径、临界转速系数属机械选型专业口径，未做真机与标准复核。
