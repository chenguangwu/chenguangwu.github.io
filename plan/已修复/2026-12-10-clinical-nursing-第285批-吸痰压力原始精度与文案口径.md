# 第285批 吸痰压力（clinical-nursing/suction-pressure.html）

## 修复
1. 原始输入精度保留：新增 `__SUCTION_RAW`，`checkPressure/checkPressureKpa` 记录用户原始输入值与单位；`evaluate` 把 `raw/unit` 存入 `__EMR_S`；年龄/语言切换改走 `recheck()`，按原始值重算而不再从一位小数的 mmHg 显示字段反推。例：10.66 kPa≈79.95 mmHg 切换后仍判「偏低」，不会因显示 80.0 改判参考范围内。
2. 有效范围提示与实现一致：0 仍不作读数（`p<=0` 拒绝），文案由「0–600 mmHg」改为「>0 且 ≤600 mmHg；0 与空值不作为读数」，结果区与复制拦截提示同步中英。
3. 去掉个体安全暗示：`desc-en` 的 "safe suction pressure ranges" 改为 "reference suction pressure ranges…compare a measured value"；工具简介 `data-zh` 的「进行安全验证」改为「与参考区间比较」。

## 验证
- `node scripts/verify_clinical-nursing_calc.js` **331/331**（新增 2 条：10.66 kPa 切换年龄后仍判偏低；源码守卫锁定 `__SUCTION_RAW`、无 safe ranges、提示为 >0 且 ≤600）。
- `python _build.py` 后 grep 复查 `__SUCTION_RAW`/新提示文案/`safe suction` 均符合预期（safe 已 0 处）。
- 已知未覆盖：复制内容与 toast 属运行时剪贴板行为，桩内未模拟，以源码复核；参考范围与护理措施仍需临床核定（卡内已注明）。
