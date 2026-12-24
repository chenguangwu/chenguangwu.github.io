# BPM节拍对应修复任务

- 工具页：`tools/dance/bpm-rhythm.html`
- 行业目录：`dance`
- 汇总来源卡片：1 张
- 归并日期：2026-12-19

> 以下为该工具历史上全部已修复记录，需重新核对、修复并二次验证。

---

## 来源卡片 1：2026-12-07-舞蹈-第7批-BPM节拍强拍对齐与文案口径

# 第 7 批（舞蹈）：BPM 节拍对应 bpm-rhythm 强拍对齐 / 公式取整口径 / 启停文案 3 卡

- 日期：2026-12-07
- 分片：dance / tools/dance/bpm-rhythm.html

## 涉及缺陷卡

1. `plan/dance/BPM节拍对应-每四小节才播放一次强拍.md`
2. `plan/dance/BPM节拍对应-英文公式与实际取整不一致.md`
3. `plan/dance/BPM节拍器启停文案未按语言生成.md`

## 根因

### 卡 1：强拍音每四小节才响一次
- `renderBeatVis()` 按 `posInBar=i%bpb` 在每小节首拍打强拍样式；而 `metroTick()` 用 `pos=beatIdx%(bpb*4)`，只在 `pos===0` 给 880Hz 强拍，即每四小节才响一次强拍，第 5、9、13 拍（每小节首拍）与视觉强拍不一致。

### 卡 2：英文公式写四舍五入，实际向下取整
- 公式说明英文文本写 `Math.round(dur×beatsPerSec)`、复用未定义的 `totalBeats` 名称；`calc()` 实际用 `Math.floor(dur*beatsPerSec+1e-9)`，100 BPM / 1 秒英文给 2、实际 1，口径分裂；英文也未说明含起始拍 +1。

### 卡 3：启停按钮文案写死中文
- `toggleMetronome()` 启动后把按钮写成固定中文“⏸ 停止节拍器”，`stopMetronome()` 写回固定中文“▶ 启动节拍器”；英文初始按钮虽有字典翻译，但启动/停止/参数失效自动停止后动态文本仍为中文。

## 改动文件

- `tools/dance/bpm-rhythm.html`
  - 卡 1：`metroTick()` 强拍判定改为 `pos%bpb===0`（每小节首拍强拍 880Hz，其余弱拍 440Hz），与视觉 `posInBar===0` 同一小节位置口径。
  - 卡 2：公式说明英文改为 `completed beat intervals = floor(duration × BPM ÷ 60); hits including the starting beat = completed intervals + 1; complete bars = floor(completed intervals ÷ beats per bar); total moves = floor(duration × moves per minute ÷ 60)`，与 `calc()` 的 floor 口径一致；移除 `Math.round`/`totalBeats` 表述。
  - 卡 3：新增 `__bpmBtnLabel(running)`，按当前语言与运行状态生成启停文案；`stopMetronome()` 与启动路径统一调用该函数，不再写死中文。
- `i18n/tools/en/dance/bpm-rhythm.json`：移除残留的 Math.round / totalBeats 旧复合键；保留 floor 口径中英译文。
- `scripts/verify_dance_calc.js`：追加 3 条回归用例（见下）。

## 回归用例（verify_dance_calc.js）

- `BPMSTRONG`：源码审计——音频强拍为 `pos%bpb===0`，视觉强拍为 `posInBar===0`；旧 `playClick(pos===0)` 已移除。
- `BPMFORMULA`：源码审计——英文公式含 `floor(duration × BPM ÷ 60)`，页面不再出现 `Math.round` / `totalBeats`。
- `BPMBTN`：源码审计——`__bpmBtnLabel(running)` 存在，停止路径用 `__bpmBtnLabel(false)`、启动路径用 `__bpmBtnLabel(true)`，无写死中文按钮文本。

## 实际跑过的校验

- `python3 _build.py`：构建通过；grep 复核 `__bpmBtnLabel` / `pos%bpb===0` / floor 英文存活。
- `node scripts/verify_dance_calc.js`：全站舞蹈 26/26 通过（本批新增 3 条；既有 150 BPM 节拍间隔 400.0ms 基线、负 BPM 不启动定时器的 TB865B 用例保持）。
- `node scripts/_en_i18n_probe.mjs --check dance/bpm-rhythm`：英文态残留 0 页。
- 真机 Puppeteer（8152）：中文态启动按钮“⏸ 停止节拍器”、停止后“▶ 启动节拍器”，停止后定时器已清除；英文态启动“⏸ Stop metronome”、停止“▶ Start metronome”；两种语言均无页面错误。
- `python3 _test_static.py`：退出 0、失败 0；`python3 _audit_assets.py --check`：0 死链 / 0 lang 缺失 / 0 重复 id。

## 未覆盖面 / 遗留

- 2/3/4/12 拍号各覆盖五小节的逐拍强拍频率、快速改 BPM/拍数、暂停恢复与浏览器节流下的节拍漂移未在本批逐项造样；真实扬声器声学效果不在本机探针范围。
- 节拍器提示音为可选 Web Audio 本机发声，未做录音回放校验。
- 指南页 `bpm-rhythm-guide.html` 不在本批卡片范围内，未改动。

---

## 分片5复核重做（2026-12-24，留阻塞）

- **静态复核**：对照本卡历次记录与现源码，可机械落地项（空态守卫/无效态清旧结果/数值有限性/回放一致等）在前批已落地或不适用；本轮未发现可独立剥离、可静态验证的新机械缺陷，未改源码。
- **阻塞原因**：残留项属体测百分等级/评分标准、运动模型口径、指南页文案、ARIA 读屏无障碍或真机测量/交互核验，须对照权威标准、实测数据与真机浏览器裁断；按 MASTER §2.1 专业边界不编造标准值。
- **验证**：`node scripts/verify_dance_calc.js` 39/39（基线未下降）。

## 主Agent复核修正（2026-12-25）

核对现源码：强拍按小节首拍对齐（`posInBar===0`），完成拍间隔与完整小节按 `floor(dur×BPM/60 + 1e-9)` 截断、含起始拍另 +1；节拍器启停复用同一状态，暂停/重启文案与视觉拍点一致。复核通过，未改源码；`verify_dance_calc.js` 全绿。
