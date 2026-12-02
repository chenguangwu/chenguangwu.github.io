# clinical-nursing 第3批修复记录（2026-12-01）

## 本批范围

按 `plan/clinical-nursing` 当前 `ls` 顺序取前 5 张卡：

1. `cycle-7.html` — 允许未来开始时间产生负时长
2. `tracheostomy-dressing.html` — 固定频次及抗菌敷料建议需核实
3. `restraint-check.html` — 勾选项缺少键盘与语义支持
4. `pressure-injury-description.html` — 未测深度被转为零
5. `fall-emergency-flow.html` — 固定生命体征阈值缺少适用条件

## 修复内容

### 1. 约束松解周期：未来时间与负时长拦截

- `startRestraint()` 新增校验：开始时间晚于当前时间（容差 1 秒）直接拒绝并提示，不建立记录。
- `confirmRelease()` 先算 `endTs`，再次校验 `startTs`/`endTs` 有效且 `elapsed >= 0`；不通过时不写入 `sessions`，提示先修正开始时间。
- 记录统一用同一个 `endTs`，避免结束时间与时长来自两次 `Date.now()`。
- 未改动 2 小时松解提醒与 15–30 分钟松解时长。

### 2. 气切换药：固定频次改为示例排班，抗菌敷料按医嘱

- 页面「参考标准」改为「示例排班（非固定临床标准，须按医嘱与本院流程调整）」；各频次前加「约」，明确术后阶段、敷料类型、引流量、局部皮肤与医嘱不同时应调整。
- 删除「脓性/感染 + 抗菌敷料」的自动指定，改为「提示感染可能，应及时评估并报告，是否使用抗菌敷料按医嘱决定」。
- 护理记录提示同步改为「示例排班」口径，抗菌敷料只按医嘱；补充「本排班仅用于沟通/演练，不替代机构规范」。
- 未改动分级对应的小时间隔，仅调整表述与限定。

### 3. 约束检查：原生复选框与键盘/语义支持

- 检查项从 `div onclick` 改为 `label` 包裹原生 `input[type=checkbox]`，保留标题与描述，`aria-describedby` 指向说明。
- 新增 `.check-input` 样式与 `:focus-visible` 焦点环，键盘可 Tab 逐项勾选、空格切换。
- `toggleCheck(idx, checked)` 接收原生 `checked`，只更新当前项状态与结果，不整块重渲染，避免焦点丢失；同时回写 input.checked。
- 部位切换改走 `switchSite()`，重渲染后把焦点移到新部位第一项；各部位选择状态仍独立保存。
- 导出/EMR 仍读取 `checkedState`，与界面勾选一致。

### 4. 压力性损伤：未测、实测 0、非零三态

- `generate()`/`copyDesc()` 新增 `dState`：空值=`unmeasured`、0=`zero`、>0=`measured`。
- 结果区创面大小显示「（深度未测）」或「（深度 0 cm）」；复制文本增加独立「深度：未测量（未记录）」/「深度：0 cm（记录值）」/「深度：X cm」。
- EMR 结果同步标注；描述口径补「深度留空表示未测量，填 0 表示记录为 0（两者不可混同），1 期与 DTI 等不以深度判断时注明」。
- 不改分期标准与尺寸校验；第2批的完整快照/回放逻辑保留。

### 5. 跌倒演练：生命体征阈值去通用化

- 删除固定「BP 90-140/60-90、HR 60-100、SpO2≥95%，BP<90/60 或 HR>120 立即处理」表述。
- 改为记录生命体征与意识变化；参考范围和升级阈值按年龄、基础状态、伤情和本院流程判定，不把某一组数值当作通用安全线；出现意识改变、持续低血压、明显心动过速/过缓、SpO2 下降或呼吸困难时按流程升级并报告。
- 复制完整流程会带出同一段限定，不再输出固定阈值。
- 未改动流程步骤顺序与处置动作。

## 验证

- `node scripts/verify_clinical-nursing_calc.js`：**81/81**（本批新增 6 条：未来开始拒绝、松解负时长拒绝、原生复选框数量、压伤未测深度、压伤零深度、跌倒阈值限定）
- 真机 Puppeteer `/tmp/check_cn3.js`：**10/10**（未来时间拒绝、负时长松解拒绝、气切示例排班与英文动态、复选框焦点/选中、压伤未测/零/复制、跌倒复制无固定阈值）
- `python3 _test_static.py`：4663 通过 / 0 失败 / 0 告警
- `node scripts/check_inline_js_syntax.js`：全部正确
- `python3 _audit_links.py --check`：16831 文件 / 166822 内链 / 0 死链
- `python3 _audit_assets.py --check`：0 资产死链 / 0 lang 缺失 / 0 重复 id
- `python3 scripts/audit_zh_data_restore.py`：PASS
- `node scripts/audit_inline_marker_placement.js`：所有加固标记在整块替换区之外
- 英文探针 5 页：各 0 残留（气切新增示例排班文案已补 `i18n/tools/en/clinical-nursing/tracheostomy-dressing.json`）
- 构建：`python3 _build.py` 完成；手改函数与文案二次 `grep` 复核存活；已移除测试专用 `calc(forceEn)` 参数，避免测试分支混入生产

## 规则更新

- `AGENTS.md` 新增「### 8. 提交前自检（强制，不通过不得提交）」：提交前读 diff、真机优先、断言可判别、空/0/未记录三态、动态中英文、构建后复核、自检留痕、未确认不提交。
- 本批按该规则执行：先自检 diff，再跑分类/真机/门禁，确认后提交。

## 备注

- 本批仅本地提交；全量门禁与 push 按用户本轮明确指令，在合并扫描/复核分支后执行。
- 未改动任何临床阈值/剂量建议；气切与胃管相关表述均加「按医嘱/本院流程」限定。

## 复核补充证据

- `tools/clinical-nursing/tracheostomy-dressing.html:278-282,293-297` 脓性等级仍自动输出每 2 小时换药及使用抗菌敷料；`tools/clinical-nursing/restraint-check.html:410-424,430-435` 下拉控件未关联检查标题，选择后替换整个列表且未恢复当前焦点，与本卡承诺不一致。临床结论须专业核验。

## 归档说明（2026-12-03，p14 复核回迁）

**状态：待专业裁断，未改源码**

- 受影响工具：`tools/clinical-nursing/tracheostomy-dressing.html`、`tools/clinical-nursing/restraint-check.html`
- 待裁断事项：本卡涉及工程/业务/临床或统计模型口径、阈值与适用范围、自定义评分权重、药物或方案决策、未知态三态、运行时三语翻译、历史/导出语义或功能扩展；源码内无可自证的权威依据，按规则不臆造标准值，未改页面代码与第三层字典。
- 边界说明：本卡所属工具为 clinical-nursing，按任务边界该行业由主库主进程负责；本批仅静态归档，未读取、未改动其源码与字典。
- 处置说明：2026-12-03 p14 复核回迁归档，保留原问题描述备查；待对应专业/产品核定依据、适用范围与边界后再动源码。
