# BMI 自动身体数据历史范围和清除说明不足

- `tools/healthcare/bmi-calculator.html:966-993,1023` 自动记录输入与结果到 TBKit 历史；`:841-845` 的手动清空仅删除 `bmi_history`，页面隐私描述仅称不上传（`:1073`），未明确两套本地历史的范围和清除方式。
- 建议明确自动保存的身体数据及存储期限，提供易发现的禁用和分别清除入口；核验刷新、存储受限和清除后两套历史状态。
- 本次静态检查，未实测私密模式及存储清除。


## 修复记录

- 第197批（2026-12-10）：`tools/healthcare/bmi-calculator.html` 历史卡新增「本地历史范围」说明：手动「保存记录」最多 50 条存 `bmi_history`；每次有效计算自动保存最近 20 条快照到本页专属 TBKit 历史键；两者均只在本机 localStorage、不上传，清除站点数据会一并删除。
- 新增「关闭自动快照保存」复选框（写 `bmi_auto_history_off`，启动时回显），关闭后 `__bmi_calculatorExtras()` 直接返回、不再记录；已有快照保留。
- 新增「清空手动记录」「清空自动快照」两个独立入口；「清空全部记录」同时删除 `bmi_history` 并调用 `TBKit.history.clear()`，同时清空快照表、差异区、历史挂载与趋势画布，避免界面残留已删除数据。
- 验证：真机 Puppeteer：开启时计算后本页历史键 213 字符，关闭后改体重重算为 0 字符，再开启重算恢复 213 字符；`node scripts/verify_healthcare_calc.js bmi-calculator` 4/4 通过（含 BMIAUTO 源码守卫）。清理后两套历史状态与存储受限路径仍建议真机复核。
