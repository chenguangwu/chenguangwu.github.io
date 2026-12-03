# clinical-nursing 第7批（2026-12-01）

## 修复卡（5 张）

1. `中心静脉导管-空容积按默认值计算.md`
   - `cvc-maintenance.html` 不再用 `parseFloat(...) || 1` 兜底；空容积、0/负数、管腔数越界、附加量非法均清空结果与 EMR，并显示补全提示；恢复合法值后提示隐藏、结果重算。复制前要求有效 `__EMR_SUM`。

2. `约束松解周期-多个标签页记录互相覆盖.md`
   - `cycle-7.html` 保存时读取现有 localStorage，发现其他 writer 时按 `startTs|endTs|patient` 合并历史，进行中状态取开始更晚者；写入含 `rev`/`writer`；增加 `storage` 事件同步当前页并提示。

3. `冷敷周期提醒-后台节流导致计时滞后.md`
   - `reminder-time-1.html` 改为按 `lastTickTs` 实际经过秒数扣减；页面恢复时补算；开始/暂停/皮肤检查/关闭前持久化计时快照，刷新后恢复并提示后台期间可能延迟；注意事项明确不得作为唯一计时依据。

4. `压力性损伤记录-护理建议模板缺少临床条件.md`
   - `pressure-injury-description.html` 护理记录处置建议前加“待伤口/造口专科评估、非个体医嘱，须结合灌注/焦痂/感染与整体情况”，英文记录同步加对应限定。

5. `约束松解周期-进行中导出时长放大千倍.md`
   - `cycle-7.html` 进行中导出由 `(Date.now()-startTs)/60` 改为 `/60000`，与已松解记录统一毫秒→分钟。

## 校验

- 分类 verify：`node scripts/verify_clinical-nursing_calc.js` → **101/101**
- 新增 5 条：CVC 空值清结果、周期导出 1 分钟、周期多标签合并、压力建议限定、提醒 5 秒补算
- 真机 7/7：CVC 空→恢复；周期导出 60s=1min；other+LOCAL 合并为 2 条；压力记录含双重限定；提醒 5 秒补算 4–6s；开始后刷新恢复 running=true、remain 1198/1200
- 静态、死链 16831 文件/166822 内链、资产、内联 JS、中文还原、加固标记全部通过
- 英文探针 4 页 0 残留

## 未覆盖面

- 周期仅模拟 other 写入后本页保存，未用两个真实标签同时操作验证 `storage` 提示时序。
- 提醒休眠/锁屏真实设备未测；刷新恢复已验证，后台节流以时间戳模拟。
- 压力建议仅加限定语，具体分期处置仍待伤口造口专科逐条审阅。

## 提交

本地提交（不推送，遵守用户偏好）。

## 静态复核失败补充

`tools/clinical-nursing/cvc-maintenance.html:343-352,410-420` 空容积未清旧护理记录；`tools/clinical-nursing/cycle-7.html:313-326` 检测到其他标签页写入仍合并并保存，可能丢失进行中状态或恢复被删历史；`tools/clinical-nursing/pressure-injury-description.html:517-526` 不可分期仍自动写清创指令。临床内容须专业核验。

### 复核处置（2026-12-03）

- **处置分类：保留裁断（专业/口径）**
- **判定依据：** ## 静态复核失败补充；`tools/clinical-nursing/cvc-maintenance.html:343-352,410-420` 空容积未清旧护理记录；`tools/clinical-nursing/cycle-7.html:313-326` 检测到其他标签页写入仍合并并保存，可能丢失进行中状态或恢复被删历史；`tools/clinical-nursing/pressure-injury-description.htm
- **去向：** 留 `plan/复核失败/` 原位，未移动、未改工具源码；本批注为静态诊断，未逐条真机复现。

## 再次复核失败（静态源码）

后台节流使下一次 tick 延迟时，若用户先按暂停，`tools/clinical-nursing/reminder-time-1.html:593-600,668-672` 直接将 `lastTickTs` 重置为当前时间，未先扣除上次 tick 以来的实际运行时间。例如延迟 30 秒后暂停，这段时间会丢失，恢复后倒计时滞后。仅为静态推导，未运行页面；临床使用须专业核验。
