#!/usr/bin/env python3
"""Run the ToolBox build and release quality gates in a fixed order.

The runner deliberately performs no Git or index-submission actions. It is
safe to use locally and from CI.

失败聚合（2026-10-26）：单道门禁失败不再立即中止，而是把剩余门禁全部跑完后
统一汇总 —— 打印失败门禁清单 + 每道门禁的具体问题条目（工具名/用例 + 报错
原因摘要），直接给出修复定位，省去二次翻日志。唯一例外：build 失败立即停止
（后续所有门禁都消费 build 产物，继续跑只会产生海量假失败）。
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import time
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]

# 失败汇总里每个问题条目的摘要行数上限（防 got 超长串刷屏）
PROBLEM_SUMMARY_LIMIT = 60


GATES = (
    # 防复发（2026-10-11 CI 连续两批红灯的根因）：verify 用例的 expect 若锚在「环境决定」
    # 而非「注入决定」的输出上，就会「本地全绿、CI 必红且不可复现」——
    #   ① 浮点全展开（≥15 位有效数字）：Math.pow/exp/log 在 macOS ARM 与 Linux x86 差 1 ULP
    #      ⇒ toString() 最短往返表示位数不同；
    #   ② 时区格式化 AM/PM：toLocaleString() 随本地时区变；
    #   ③ harness 冻结的「今天」字面串：随时区偏移 1 天。
    # 纯静态源码文本扫描（不跑页面、秒级、100% 覆盖），故置于 build 之前以快速失败。
    (
        "expect anti-pattern",
        ("python3", "scripts/check_expect_antipattern.py"),
    ),
    ("build", ("python3", "scripts/gate_build_idempotent.py")),
    # 工作区文本文件必须为 LF（2026-12-19 第 1017 批 CI 实案）：Windows 本地脚本写成
    # CRLF 时 git 因 clean 过滤器显示干净，但 CI 检出 LF → SW 版本戳/构建产物漂移。
    ("line endings", ("python3", "scripts/audit_line_endings.py")),
    ("service worker kill switch", ("node", "scripts/verify_sw_kill.cjs")),
    ("clarity privacy integration", ("node", "scripts/verify_clarity_privacy.cjs")),
    ("static tests", ("python3", "_test_static.py")),
    ("dead-link audit", ("python3", "_audit_links.py", "--check")),
    # 死链门禁只校验文件是否存在，不校验 #锚点；站内 234 个锚点曾无人校验。
    ("anchor target audit", ("node", "scripts/audit_anchor_targets.mjs")),
    # 可索引页面（含 3,450 个指南页）必须自带 <title> 与 meta description（≥40 字、全站不重复）；
    # 重定向存根 / noindex / 站点验证文件豁免。防新页漏写描述。
    ("site meta coverage", ("node", "scripts/audit_site_meta.mjs")),
    # 入口页 guides/index.html 必须收录全部可索引指南页（含 6 个 cluster 内容集群页）；
    # 死链门禁只看链接目标是否存在，发现不了「可索引页在磁盘上但入口漏链」。
    ("guides index coverage", ("python3", "scripts/audit_guides_index_links.py", "--check")),
    ("asset audit", ("python3", "_audit_assets.py", "--check")),
    # 隐私缓存治理防回归：全站工具页 <body> 必须带 data-no-persist，避免新增页面
    # 把用户输入写入通用 localStorage 输入缓存。
    ("data no-persist audit", ("python3", "scripts/audit_data_no_persist.py")),
    ("related tools dedupe", ("python3", "scripts/audit_related_tool_duplicates.py")),
    # AGENTS.md §4.6：重定向存根最长保留 1 个月，到期须物理删除且必须登记。
    # 本门禁把「未登记 / 超期未删 / 登记为已删但文件仍在」三类问题机器化。
    ("redirect stub audit", ("python3", "scripts/audit_redirect_stubs.py", "--check")),
    # 纯前端数据安全红线（AGENTS.md §2）：localStorage/sessionStorage 允许，Cookie 与
    # IndexedDB 禁止，明文凭证禁止落盘，跨页字面量键禁止互相覆盖。扫正文 + js/**，
    # 显式不含 zh-tw/（繁体为构建产物），故不依赖 _build.py 产物即可在 CI 跑。
    ("local storage audit", ("python3", "scripts/audit_local_storage.py", "--check")),
    # 供应链红线：第三方 <script src> 必须锁精确版本（@x.y.z / /x.y.z/ / resolve/<40hex>）。
    # SKIP_DIRS 已排除 zh-tw/ 与 node_modules/，只读源文件，CI 干净检出可直接跑。
    ("external dependency audit", ("python3", "scripts/audit_external_deps.py", "--check")),
    # 防复发（缺陷 N）：构建期英文预渲染曾把页面 intro 注入 <script> 内 JS 字符串的
    # <p> 提示位（未转义撇号/换行）→ 脚本整块 SyntaxError、计算器静默失效。既有门禁
    # （静态结构/链接/资源/calc 冒烟/用例断言）都不校验 inline JS 语法，故单列一道。
    ("inline js syntax", ("node", "scripts/check_inline_js_syntax.js")),
    ("history field guard", ("node", "scripts/verify_history_guard.js")),
    # 全站历史/导出曾统一把结果截成 80 字摘要，用户无法核对历史参数；禁止回归。
    ("history truncation", ("python3", "scripts/check_history_truncation.py")),
    # 内联事件属性在全局作用域求值：实现被 IIFE / module 包住即抛 "X is not defined"
    ("inline handler global", ("node", "scripts/verify_inline_handlers.js")),
    # 共享脚本全局符号（csvCell/downloadText/formatNumber 裸调用）+ 首页 showXxxTools 兜底：
    # 2026-12-10 线上两起 "Can't find variable" 的直接回归门禁（jsdom 真执行，无需浏览器）。
    ("shared globals", ("node", "scripts/verify_shared_globals.js")),
    # 存储写入失败必须可见：解析期 GUARD / 收窄 catch / 写后回读为静态硬断言（决定退出码），
    # 配额提示与 TypeError 复现为动态段（本机无 Chrome 时显式 SKIP 且不影响退出码）。
    ("storage failure visible", ("node", "scripts/audit_storage_failure_visible.js")),
    # 内联加固片段不得落在构建期整块替换区内（旧桩 / 旧 theme / STATS）
    ("inline marker placement", ("node", "scripts/audit_inline_marker_placement.js")),
    ("calculation regression", ("node", "scripts/verify_calc.js")),
    # 与上一项区别：verify_calc 是「冒烟」（不报错即可），本项是「正确性」
    # ——注入已知输入后按权威测试向量断言输出（§4.1.1）。用例写在脚本内，逐分类扩充。
    ("it calc correctness", ("node", "scripts/verify_it_calc.js")),
    ("camera recording sessions", ("node", "scripts/verify_camera_sessions.cjs")),
    ("keyword extraction", ("node", "scripts/verify_keyword_extractor.js")),
    # it 安全回归（Worker 源码语法 / 富文本净化入口 / iframe 沙箱属性），与计算用例分开维护。
    ("it security correctness", ("node", "scripts/verify_it_security.js")),
    # general 分类的正确性验证（工程标准公式 / 独立复算），与 it 分开维护用例集。
    ("general calc correctness", ("node", "scripts/verify_general_calc.js")),
    # finance 分类的正确性验证（校验位算法 / 金融公式），用例集独立维护。
    ("finance calc correctness", ("node", "scripts/verify_finance_calc.js")),
    # 851 批复核失败重做：校验/工资/单利/增值税页的清空态、历史同步与导出回退边界。
    ("finance rework851 guards", ("node", "scripts/_verify_finance_rework851.mjs")),
    # design 分类的正确性验证（单位换算 / 色度学 / 摄影光学），用例集独立维护。
    ("design calc correctness", ("node", "scripts/verify_design_calc.js")),
    # science 分类的正确性验证（经典力学 / 电学 / 化学 / 统计），用例集独立维护。
    ("science calc correctness", ("node", "scripts/verify_science_calc.js")),
    # sports 分类的正确性验证（力量 1RM / VO2max / 心率 / 氧脉搏 / 齿比 / 坡度 / SWOLF / 出汗率）。
    ("sports calc correctness", ("node", "scripts/verify_sports_calc.js")),
    ("sports risk example", ("node", "scripts/_verify_sports_batch_k.mjs")),
    ("sports vo2 history", ("node", "scripts/_verify_sports_batch_n.mjs")),
    ("sports record id", ("node", "scripts/_verify_sports_batch_p.mjs")),
    ("sports record chronology", ("node", "scripts/_verify_sports_batch_q.mjs")),
    # fun 分类的正确性验证（烧烤/火锅分量、冥想分段、婚宴桌数、步幅速度换算）。
    ("fun calc correctness", ("node", "scripts/verify_fun_calc.js")),
    ("memory game timing", ("node", "scripts/_verify_fun_batch_fe_n89.mjs")),
    ("gomoku undo timing", ("node", "scripts/_verify_fun_batch_fe_n18.mjs")),
    ("metronome timing", ("node", "scripts/_verify_fun_batch_fe_n38.mjs")),
    ("word scramble records", ("node", "scripts/_verify_fun_batch_fe_n69.mjs")),
    ("random picker records", ("node", "scripts/_verify_fun_batch_fe_n54.mjs")),
    ("space shooter rules", ("node", "scripts/_verify_fun_batch_fe_n45.mjs")),
    # ai 分类的正确性验证（混淆矩阵四指标 / 欧氏曼哈顿余弦 / 交叉熵 / Sigmoid / Softmax /
    # Cohen's Kappa / AUC 秩次 / 学习率衰减 / Transformer 参数量）。
    ("ai calc correctness", ("node", "scripts/verify_ai_calc.js")),
    # biz 分类的正确性验证（服务质量加权评分 / 会议人·小时成本 / 岗位权重胜任力 /
    # 单价单位归一化 / 风险矩阵分级 / 演示计时均分 / 定长折行 / 字符画视觉宽度）。
    ("biz calc correctness", ("node", "scripts/verify_biz_calc.js")),
    # life 分类的正确性验证（停车计费封顶 / 百分比 / 温度换算 / Mifflin 热量 / 饮水计划 /
    # 罩杯换算 / 日期差含端日 / 生日悖论 / 闰年规则 / 单位因子换算 / 选址加权模型）。
    ("life calc correctness", ("node", "scripts/verify_life_calc.js")),
    # agriculture 分类的正确性验证（作物需水 ETc / 肥料表观利用率 / 农机油耗 / 存栏密度 /
    # 土壤有机质 / 水肥 EC 注肥比例 / 干物质换算 / 光照积分 DLI / 收获损失率 / 配比十字交叉 /
    # 肥料当季利用率差减法 / 连作障碍指数）。
    ("agriculture calc correctness", ("node", "scripts/verify_agriculture_calc.js")),
    # hydraulic 分类的正确性验证（伯努利求流速 / 连续性变径 / 达西-魏斯巴赫 / Hazen-Williams /
    # 曼宁明渠 / 局部水头损失 / 水泵功率 / 矩形堰 / 由流量求流速 / 明渠均匀流 / 能量分解 /
    # 水力发电 / 泵站效率 / 蓄能器容量 / 水锤防护 / 液压伺服 / 水泵扬程）。
    ("hydraulic calc correctness", ("node", "scripts/verify_hydraulic_calc.js")),
    # beekeeping / daily-goods / express 三个小行业的正确性验证（补 G04 覆盖缺口，2026-11-20 第1372批）。
    ("beekeeping calc correctness", ("node", "scripts/verify_beekeeping_calc.js")),
    ("daily-goods calc correctness", ("node", "scripts/verify_daily-goods_calc.js")),
    ("express calc correctness", ("node", "scripts/verify_express_calc.js")),
    # statistics 分类的正确性验证（Z 分数 / 单样本 t / 变异系数 / 加权平均 / 标准误 /
    # 对立事件 / 四分位距与异常值 / 正态区间概率 / 二项 PMF·CDF / 正态 CDF / 泊松 PMF /
    # 百分等级 / 比例置信区间 / 均值·比例样本量 / 相对风险 / 比值比 / 相关系数 /
    # 均值中位数极差 / 标准差方差 / 偏度峰度 / 单样本 t 检验 / F 方差齐性 / 卡方检验 /
    # 最小二乘回归 / 几何·调和平均 / 极差 / MAD / 样本方差·标准差 / 总体方差）。
    # 注：statistics-4 置信区间、statistics-5 样本量的逆正态 z 反解已于 2026-09-16 专项修复，
    #     两页用例均已纳入本脚本（原「未纳入」注释已过时）。
    ("statistics calc correctness", ("node", "scripts/verify_statistics_calc.js")),
    # legal 分类的正确性验证（加班费 / 违法解除2N / 经济补偿N / N+1 / 逾期付款利息 / 抚养费 /
    # 离婚财产分割 / 诉讼费 / 知识产权保护期 / 年终奖个税 / 民间借贷利息 / 法律援助资格 / 工伤赔偿）。
    # 注：traffic-accident-compensation 的伤残赔偿系数倒置缺陷已修复（一级 100% / 十级 10%），
    #     两条例行断言（一级 1,200,000 / 十级 120,000）已纳入本脚本（原「未纳入」注释已过时）。
    ("legal calc correctness", ("node", "scripts/verify_legal_calc.js")),
    # realestate 分类的正确性验证（房贷等额本息/等额本金总利息、租金毛·净回报率、首付与月供、
    # 公积金额度双轨取小 + 当地上限封顶、按揭可贷额度与月供·总利息、二手房契税与增值税及附加、
    # 单位地价·楼面地价与溢价率、REITs 股息率与资本化率、市场比较法估价、建筑面积换算）。
    # 注：calc-93/pv/depreciation-2 为跨行业通用 A/B 模板、summary-second-hand 名实不符，均未纳入。
    ("realestate calc correctness", ("node", "scripts/verify_realestate_calc.js")),
    ("energy calc correctness", ("node", "scripts/verify_energy_calc.js")),
    ("health calc correctness", ("node", "scripts/verify_health_calc.js")),
    ("healthcare calc correctness", ("node", "scripts/verify_healthcare_calc.js")),
    ("edu calc correctness", ("node", "scripts/verify_edu_calc.js")),
    ("marketing calc correctness", ("node", "scripts/verify_marketing_calc.js")),
    ("meteorology calc correctness", ("node", "scripts/verify_meteorology_calc.js")),
    ("optical calc correctness", ("node", "scripts/verify_optical_calc.js")),
    ("surveying calc correctness", ("node", "scripts/verify_surveying_calc.js")),
    ("fishery calc correctness", ("node", "scripts/verify_fishery_calc.js")),
    ("securities calc correctness", ("node", "scripts/verify_securities_calc.js")),
    ("maximum drawdown guide", ("node", "scripts/_verify_securities_batch_bf7_bf8.mjs")),
    ("aerospace calc correctness", ("node", "scripts/verify_aerospace_calc.js")),
    ("geology calc correctness", ("node", "scripts/verify_geology_calc.js")),
    ("machinery calc correctness", ("node", "scripts/verify_machinery_calc.js")),
    ("thermodynamics calc correctness", ("node", "scripts/verify_thermodynamics_calc.js")),
    ("banking calc correctness", ("node", "scripts/verify_banking_calc.js")),
    ("hematology calc correctness", ("node", "scripts/verify_hematology_calc.js")),
    ("math calc correctness", ("node", "scripts/verify_math_calc.js")),
    ("accounting calc correctness", ("node", "scripts/verify_accounting_calc.js")),
    ("fitness calc correctness", ("node", "scripts/verify_fitness_calc.js")),
    ("eco calc correctness", ("node", "scripts/verify_eco_calc.js")),
    ("insurance calc correctness", ("node", "scripts/verify_insurance_calc.js")),
    ("obstetrics calc correctness", ("node", "scripts/verify_obstetrics_calc.js")),
    ("ophthalmology calc correctness", ("node", "scripts/verify_ophthalmology_calc.js")),
    ("encode calc correctness", ("node", "scripts/verify_encode_calc.js")),
    ("metalwork calc correctness", ("node", "scripts/verify_metalwork_calc.js")),
    ("photo calc correctness", ("node", "scripts/verify_photo_calc.js")),
    ("tax calc correctness", ("node", "scripts/verify_tax_calc.js")),
    ("tax accounting csv detail", ("node", "scripts/_verify_tax_batch_tn2.mjs")),
    ("acoustics calc correctness", ("node", "scripts/verify_acoustics_calc.js")),
    ("chemistry calc correctness", ("node", "scripts/verify_chemistry_calc.js")),
    ("dynamics calc correctness", ("node", "scripts/verify_dynamics_calc.js")),
    ("economics calc correctness", ("node", "scripts/verify_economics_calc.js")),
    ("electromagnetism calc correctness", ("node", "scripts/verify_electromagnetism_calc.js")),
    ("fluid calc correctness", ("node", "scripts/verify_fluid_calc.js")),
    ("geometry calc correctness", ("node", "scripts/verify_geometry_calc.js")),
    ("investment calc correctness", ("node", "scripts/verify_investment_calc.js")),
    ("kinematics calc correctness", ("node", "scripts/verify_kinematics_calc.js")),
    ("materials calc correctness", ("node", "scripts/verify_materials_calc.js")),
    ("metrology calc correctness", ("node", "scripts/verify_metrology_calc.js")),
    ("nuclear calc correctness", ("node", "scripts/verify_nuclear_calc.js")),
    ("optics calc correctness", ("node", "scripts/verify_optics_calc.js")),
    ("quantum calc correctness", ("node", "scripts/verify_quantum_calc.js")),
    ("robotics calc correctness", ("node", "scripts/verify_robotics_calc.js")),
    ("signal calc correctness", ("node", "scripts/verify_signal_calc.js")),
    ("structural calc correctness", ("node", "scripts/verify_structural_calc.js")),
    ("reproductive-medicine calc correctness", ("node", "scripts/verify_reproductive-medicine_calc.js")),
    ("livestock calc correctness", ("node", "scripts/verify_livestock_calc.js")),
    ("neurology calc correctness", ("node", "scripts/verify_neurology_calc.js")),
    ("construction calc correctness", ("node", "scripts/verify_construction_calc.js")),
    ("pulmonology calc correctness", ("node", "scripts/verify_pulmonology_calc.js")),
    ("astronomy calc correctness", ("node", "scripts/verify_astronomy_calc.js")),
    ("clinical-nursing calc correctness", ("node", "scripts/verify_clinical-nursing_calc.js")),
    ("dentistry calc correctness", ("node", "scripts/verify_dentistry_calc.js")),
    ("cardiology calc correctness", ("node", "scripts/verify_cardiology_calc.js")),
    ("clinical-lab calc correctness", ("node", "scripts/verify_clinical-lab_calc.js")),
    ("pediatrics calc correctness", ("node", "scripts/verify_pediatrics_calc.js")),
    ("psychiatry calc correctness", ("node", "scripts/verify_psychiatry_calc.js")),
    # 心理/临床量表页增强（psych-kit.js）行为验证：进度条、高危热线、未答确认、分级徽章、
    # 娱乐标识、纯前端自检。覆盖 18 个 span 答题页（PHQ-9/GAD-7/CAGE 等）的真实计分与增强行为，
    # 弥补 harness 无法注入 span 选项的缺口（DEV-PLAN §九 缺陷 G 闭环）。
    ("psych-kit behavior (jsdom)", ("node", "scripts/verify_psych_kit.cjs")),
    ("rheumatology calc correctness", ("node", "scripts/verify_rheumatology_calc.js")),
    ("urology calc correctness", ("node", "scripts/verify_urology_calc.js")),
    ("electronics calc correctness", ("node", "scripts/verify_electronics_calc.js")),
    ("food-testing calc correctness", ("node", "scripts/verify_food-testing_calc.js")),
    ("food calc correctness", ("node", "scripts/verify_food_calc.js")),
    ("dermatology calc correctness", ("node", "scripts/verify_dermatology_calc.js")),
    ("rehabilitation calc correctness", ("node", "scripts/verify_rehabilitation_calc.js")),
    ("tcm-pharmacy calc correctness", ("node", "scripts/verify_tcm-pharmacy_calc.js")),
    ("acupuncture calc correctness", ("node", "scripts/verify_acupuncture_calc.js")),
    ("ent calc correctness", ("node", "scripts/verify_ent_calc.js")),
    ("tcm-chemistry calc correctness", ("node", "scripts/verify_tcm-chemistry_calc.js")),
    ("endocrinology calc correctness", ("node", "scripts/verify_endocrinology_calc.js")),
    ("tcm-diagnosis calc correctness", ("node", "scripts/verify_tcm-diagnosis_calc.js")),
    ("nephrology calc correctness", ("node", "scripts/verify_nephrology_calc.js")),
    ("gastroenterology calc correctness", ("node", "scripts/verify_gastroenterology_calc.js")),
    ("accessibility calc correctness", ("node", "scripts/verify_accessibility_calc.js")),
    ("admin calc correctness", ("node", "scripts/verify_admin_calc.js")),
    ("advertising calc correctness", ("node", "scripts/verify_advertising_calc.js")),
    ("antiques calc correctness", ("node", "scripts/verify_antiques_calc.js")),
    ("aquaculture calc correctness", ("node", "scripts/verify_aquaculture_calc.js")),
    ("archaeology calc correctness", ("node", "scripts/verify_archaeology_calc.js")),
    ("audio calc correctness", ("node", "scripts/verify_audio_calc.js")),
    ("audit calc correctness", ("node", "scripts/verify_audit_calc.js")),
    ("automotive calc correctness", ("node", "scripts/verify_automotive_calc.js")),
    ("baking calc correctness", ("node", "scripts/verify_baking_calc.js")),
    ("beauty calc correctness", ("node", "scripts/verify_beauty_calc.js")),
    ("bonding calc correctness", ("node", "scripts/verify_bonding_calc.js")),
    ("bridge calc correctness", ("node", "scripts/verify_bridge_calc.js")),
    ("ceramics calc correctness", ("node", "scripts/verify_ceramics_calc.js")),
    ("chemical calc correctness", ("node", "scripts/verify_chemical_calc.js")),
    ("civil calc correctness", ("node", "scripts/verify_civil_calc.js")),
    ("cleaning calc correctness", ("node", "scripts/verify_cleaning_calc.js")),
    ("cognition calc correctness", ("node", "scripts/verify_cognition_calc.js")),
    ("data calc correctness", ("node", "scripts/verify_data_calc.js")),
    ("decor calc correctness", ("node", "scripts/verify_decor_calc.js")),
    ("chinese-cook calc correctness", ("node", "scripts/verify_chinese-cook_calc.js")),
    ("dance calc correctness", ("node", "scripts/verify_dance_calc.js")),
    ("chess calc correctness", ("node", "scripts/verify_chess_calc.js")),
    ("chinese calc correctness", ("node", "scripts/verify_chinese_calc.js")),
    ("dyeing calc correctness", ("node", "scripts/verify_dyeing_calc.js")),
    ("ecommerce calc correctness", ("node", "scripts/verify_ecommerce_calc.js")),
    ("edu2 calc correctness", ("node", "scripts/verify_edu2_calc.js")),
    ("elderly calc correctness", ("node", "scripts/verify_elderly_calc.js")),
    ("electrical calc correctness", ("node", "scripts/verify_electrical_calc.js")),
    ("engineering calc correctness", ("node", "scripts/verify_engineering_calc.js")),
    ("exhibition calc correctness", ("node", "scripts/verify_exhibition_calc.js")),
    ("fengshui calc correctness", ("node", "scripts/verify_fengshui_calc.js")),
    ("fire calc correctness", ("node", "scripts/verify_fire_calc.js")),
    ("floral calc correctness", ("node", "scripts/verify_floral_calc.js")),
    ("forex calc correctness", ("node", "scripts/verify_forex_calc.js")),
    ("funeral calc correctness", ("node", "scripts/verify_funeral_calc.js")),
    ("futures calc correctness", ("node", "scripts/verify_futures_calc.js")),
    ("gardening calc correctness", ("node", "scripts/verify_gardening_calc.js")),
    ("gas calc correctness", ("node", "scripts/verify_gas_calc.js")),
    ("glass calc correctness", ("node", "scripts/verify_glass_calc.js")),
    ("home calc correctness", ("node", "scripts/verify_home_calc.js")),
    ("hotel calc correctness", ("node", "scripts/verify_hotel_calc.js")),
    ("hr calc correctness", ("node", "scripts/verify_hr_calc.js")),
    ("hvac calc correctness", ("node", "scripts/verify_hvac_calc.js")),
    ("jewelry calc correctness", ("node", "scripts/verify_jewelry_calc.js")),
    ("legal2 calc correctness", ("node", "scripts/verify_legal2_calc.js")),
    ("logistics calc correctness", ("node", "scripts/verify_logistics_calc.js")),
    ("cosmetic-derm calc correctness", ("node", "scripts/verify_cosmetic-derm_calc.js")),
    ("film calc correctness", ("node", "scripts/verify_film_calc.js")),
    ("fire-rescue calc correctness", ("node", "scripts/verify_fire-rescue_calc.js")),
    ("food-processing calc correctness", ("node", "scripts/verify_food-processing_calc.js")),
    ("forensic-medicine calc correctness", ("node", "scripts/verify_forensic-medicine_calc.js")),
    ("forestry calc correctness", ("node", "scripts/verify_forestry_calc.js")),
    ("gardening2 calc correctness", ("node", "scripts/verify_gardening2_calc.js")),
    ("kids calc correctness", ("node", "scripts/verify_kids_calc.js")),
    ("language calc correctness", ("node", "scripts/verify_language_calc.js")),
    ("library calc correctness", ("node", "scripts/verify_library_calc.js")),
    ("logistics2 calc correctness", ("node", "scripts/verify_logistics2_calc.js")),
    ("manufacturing calc correctness", ("node", "scripts/verify_manufacturing_calc.js")),
    ("maritime calc correctness", ("node", "scripts/verify_maritime_calc.js")),
    ("martial calc correctness", ("node", "scripts/verify_martial_calc.js")),
    ("kick height grading", ("node", "scripts/_verify_fun_batch_fe_n40n41.mjs")),
    ("keyboard heatmap trailing history", ("node", "scripts/_verify_fun_batch_fe_n61.mjs")),
    ("bpm input editing", ("node", "scripts/_verify_fun_batch_fe_n4.mjs")),
    ("bpm reverse trailing history", ("node", "scripts/_verify_fun_batch_fe_n5.mjs")),
    ("mechanical calc correctness", ("node", "scripts/verify_mechanical_calc.js")),
    ("media calc correctness", ("node", "scripts/verify_media_calc.js")),
    ("medical calc correctness", ("node", "scripts/verify_medical_calc.js")),
    ("medical2 calc correctness", ("node", "scripts/verify_medical2_calc.js")),
    ("metallurgy calc correctness", ("node", "scripts/verify_metallurgy_calc.js")),
    ("mining calc correctness", ("node", "scripts/verify_mining_calc.js")),
    ("misc2 calc correctness", ("node", "scripts/verify_misc2_calc.js")),
    ("leather calc correctness", ("node", "scripts/verify_leather_calc.js")),
    ("misc calc correctness", ("node", "scripts/verify_misc_calc.js")),
    ("restaurant calc correctness", ("node", "scripts/verify_restaurant_calc.js")),
    ("welding calc correctness", ("node", "scripts/verify_welding_calc.js")),
    ("pr calc correctness", ("node", "scripts/verify_pr_calc.js")),
    ("rubber calc correctness", ("node", "scripts/verify_rubber_calc.js")),
    ("procurement calc correctness", ("node", "scripts/verify_procurement_calc.js")),
    ("property calc correctness", ("node", "scripts/verify_property_calc.js")),
    ("photo2 calc correctness", ("node", "scripts/verify_photo2_calc.js")),
    ("pet calc correctness", ("node", "scripts/verify_pet_calc.js")),
    ("petrochem calc correctness", ("node", "scripts/verify_petrochem_calc.js")),
    ("process calc correctness", ("node", "scripts/verify_process_calc.js")),
    ("pet-training calc correctness", ("node", "scripts/verify_pet-training_calc.js")),
    ("office calc correctness", ("node", "scripts/verify_office_calc.js")),
    # PDF 合并/拆分结构保持（书签树、内部跳转、外部 URL、表单展平），无浏览器依赖。
    ("pdf structure correctness", ("node", "scripts/verify_pdf_structure.js")),
    ("parenting calc correctness", ("node", "scripts/verify_parenting_calc.js")),
    ("quality calc correctness", ("node", "scripts/verify_quality_calc.js")),
    ("video calc correctness", ("node", "scripts/verify_video_calc.js")),
    ("paper calc correctness", ("node", "scripts/verify_paper_calc.js")),
    ("packaging calc correctness", ("node", "scripts/verify_packaging_calc.js")),
    ("road calc correctness", ("node", "scripts/verify_road_calc.js")),
    ("music calc correctness", ("node", "scripts/verify_music_calc.js")),
    ("railway calc correctness", ("node", "scripts/verify_railway_calc.js")),
    ("project calc correctness", ("node", "scripts/verify_project_calc.js")),
    ("rental calc correctness", ("node", "scripts/verify_rental_calc.js")),
    ("safety calc correctness", ("node", "scripts/verify_safety_calc.js")),
    ("nutrition calc correctness", ("node", "scripts/verify_nutrition_calc.js")),
    ("printing calc correctness", ("node", "scripts/verify_printing_calc.js")),
    ("psychology calc correctness", ("node", "scripts/verify_psychology_calc.js")),
    ("museum calc correctness", ("node", "scripts/verify_museum_calc.js")),
    ("telecom calc correctness", ("node", "scripts/verify_telecom_calc.js")),
    ("telecom net tools analysis", ("node", "scripts/_verify_net_tools.mjs")),
    ("data-zh chinese restore", ("node", "scripts/_verify_data_zh_restore.mjs")),
    ("result container children", ("python3", "scripts/audit_result_container_children.py")),
    ("datazh hardcoded anchors", ("node", "scripts/_verify_datazh_anchors.mjs")),
    ("h2 data-zh chinese restore", ("node", "scripts/_verify_h2_data_zh.mjs")),
    ("typescript compiler guards", ("node", "scripts/_verify_ts_compiler.mjs")),
    ("regex flavor change binding", ("node", "scripts/_verify_regex_flavor.mjs")),
    ("plastic calc correctness", ("node", "scripts/verify_plastic_calc.js")),
    ("transport calc correctness", ("node", "scripts/verify_transport_calc.js")),
    ("niche calc correctness", ("node", "scripts/verify_niche_calc.js")),
    ("image calc correctness", ("node", "scripts/verify_image_calc.js")),
    ("research calc correctness", ("node", "scripts/verify_research_calc.js")),
    ("sales calc correctness", ("node", "scripts/verify_sales_calc.js")),
    ("security calc correctness", ("node", "scripts/verify_security_calc.js")),
    ("seismology calc correctness", ("node", "scripts/verify_seismology_calc.js")),
    ("service calc correctness", ("node", "scripts/verify_service_calc.js")),
    ("shipping calc correctness", ("node", "scripts/verify_shipping_calc.js")),
    ("stage calc correctness", ("node", "scripts/verify_stage_calc.js")),
    ("startup calc correctness", ("node", "scripts/verify_startup_calc.js")),
    ("stats calc correctness", ("node", "scripts/verify_stats_calc.js")),
    ("text calc correctness", ("node", "scripts/verify_text_calc.js")),
    ("textile calc correctness", ("node", "scripts/verify_textile_calc.js")),
    ("travel calc correctness", ("node", "scripts/verify_travel_calc.js")),
    ("tunnel calc correctness", ("node", "scripts/verify_tunnel_calc.js")),
    ("urban calc correctness", ("node", "scripts/verify_urban_calc.js")),
    ("usedcar calc correctness", ("node", "scripts/verify_usedcar_calc.js")),
    ("wedding calc correctness", ("node", "scripts/verify_wedding_calc.js")),
    ("woodwork calc correctness", ("node", "scripts/verify_woodwork_calc.js")),
    ("woodworking calc correctness", ("node", "scripts/verify_woodworking_calc.js")),
    ("yi calc correctness", ("node", "scripts/verify_yi_calc.js")),
    # 安全回归（安全线 b44a53da52）：escHtml 必须对 " ' < > & 全编码、禁止回退成
    # textContent→innerHTML、属性载荷整串保留，并抽查 3 个调用页的输出转义。
    ("escHtml regression", ("node", "scripts/verify_esc_html.js")),
    # 反回归（P0-2 / DEV-PLAN §7.1）：禁止任何 verify 脚本残留 _selfcheck 假门禁标记
    # 或「空输入」假用例。真用例都带真实 inputs，本门禁零误伤；一旦存在假门禁即判红，
    # 强制还原为真实 inputs+expect。置于最后，不阻塞其余门禁先跑完。
    ("anti-regression: no fake gates", ("node", "scripts/selfcheck_false_pass.js", "scripts")),
    # 用例判别力检查按需手动运行：node scripts/discriminate_check.js。
    # UX-Q4 专项（2026-10-12 立项）：工具页交互形态门禁。全站只读扫描（约 5 秒），
    # 与 scripts/_ux_baseline_snapshot.json 比对：任一分类均分下降、薄弱页增加、
    # 或全站均分下降即失败 —— 保证「改造只加分不减分」，杜绝为凑指标而删模块。
    # 基线提升（每批改造验收后）由人工执行：cp _ux_baseline.json _ux_baseline_snapshot.json。
    ("ux baseline regression", ("python3", "scripts/_ux_baseline.py", "--gate")),
    # 共享层保真（运行时线）：所有 verify_*_calc.js 默认用「简化桩」，不加载 js/common.js，
    # 因此「页面顶层同名函数被 common.js 全局赋值覆盖」这类生产独有故障在桩里根本不发生
    # （已复现：science-pressure-converter 的 fmtNum、color-picker/fancy-text/rich-text-editor/
    # random-string 的 copyText）。本项按线上顺序注入真实 js/common.js 重跑同一批用例。
    # 置于 GATES 末尾：不阻塞其余门禁先跑完，且不改变「首项 expect anti-pattern」与
    # 「--skip-build 摘除集合恰为 {build}」两条结构断言。
    ("stub fidelity", ("node", "scripts/verify_stub_fidelity.js")),
    # 注入键存在性（用例修复线）：verify 用例的 inputs/checkIds 键若在对应页面 HTML 里
    # 根本不存在，getEl 会造游离桩元素 ⇒ 注入落空、断言退化为复述默认值，用例仍绿。
    # selfcheck_false_pass 与 discriminate_check 对此零覆盖（hydraulic 三条 0 判别力即此根因）。
    # 当前预期红：41 条僵尸 id（22 条 detector-* 优先），由用例修复线收口，不得调口径改绿。
    ("verify input ids", ("node", "scripts/audit_verify_input_ids.js")),
    # 源头一致（临床线/土建线）：`_build.py` 在页面找不到 `_dd_html` 时，会用
    # i18n/tools/content_deepdive.json **整段重建** deep-dive；因此「页面已手修、JSON 未同步」
    # 的状态会在任何一次全量构建中被静默回写抹掉（且回写后被回写的门禁仍全绿）。
    # 本项只读比对页面 deep-dive 段与 JSON 是否逐字一致，不一致即 exit 1，逼两侧同批收口。
    # 注意：本项**在 build 之后**执行，验证的是构建后产物，故必须在 worktree 里全量跑
    # （主工作区只允许 --skip-build，见 plan/gate-false-green-audit.md §7.3 硬条款）。
    ("deepdive source sync", ("python3", "scripts/audit_deepdive_source_sync.py", "--check")),
    # 英文元数据退化（2026-11-05）：`_en_override.json` 曾用「编号 slug title-case / 单通用词 /
    # 固定套话」兜底，造成 674 页 title-en 退化为 `Generator 35`、`Finance` 等。本门禁按六类
    # 成因扫描英文值，存量债由 scripts/en_meta_degenerate_baseline.json 锁定（只减不增），
    # 合法短名（BMI/PDF/EBIT…）逐条登记在 scripts/en_meta_allowlist.json。
    ("english meta degenerate", ("python3", "scripts/audit_en_meta_degenerate.py", "--check")),
    # 复选框/单选的历史状态（2026-11-07）：快照只存「勾选中的项」⇒ ① 恢复时不清除当前
    # 多勾的项；② 全部不勾时快照为空 ⇒ 该状态永不入库。全站两套模板（Snap / Raw+Restore）
    # 同根因，共 352 页。本项对两套模板各取代表页做回归哨兵（内置样本见脚本 DEFAULT_SAMPLE），
    # 断言：快照覆盖全部静态复选框且未勾记 '0'、稀疏记录恢复后只剩记录内项、全 0 记录恢复后全清。
    ("checkbox history", ("node", "scripts/_verify_checkbox_history.mjs")),
    # 输入失效后旧结果残留（G10，2026-11-08）：多个工具对无效输入直接 return，主结果/明细表/
    # 可复制数据仍停在上一次计算，用户会把旧值当成当前输入的结论（导出的 CSV 也是旧参数）。
    # 本项对第 48 批修复的 6 页各断言一条「清空必填项 ⇒ 结果必须离开上一次展示」，
    # 负向对照已实测：换回修复前版本 6/6 全红。
    ("stale result invalidated", ("node", "scripts/_verify_stale_result.mjs")),
    # 同一根因的另一半（2026-11-08）：__tbInputGuard 触发时主结果会换成「请填写…」，
    # 但明细表（matrix.table 渲染的 #<pre>Table）保留上一组参数的行 ⇒ 导出 CSV 把旧参数
    # 的结果当成本次结果带走（118 页抽样 110 页命中）。全站 823 页已统一并入 guard 分支，
    # 另 4 页（guard 挂在非计算函数 / 页面自带前置校验）在 calc 入口补清表。
    # 本项对 12 页固定样本断言「清空必填项 ⇒ 明细表不再留有旧行（哨兵行判定）」，
    # 负向对照已实测：换回修复前版本 4/4 全红。
    ("guard clears detail table", ("node", "scripts/_verify_guard_clear_table.mjs")),
    # 同一根因的第三类（2026-11-11）：空/无效必填输入不拦截，继续用默认值 / 内置数组算出结果，
    # 并给出「优秀 / 负载充足 / 热稳定性优异」等正向结论（或把彩色等级条留在上一次评估）。
    # 本项对第 51 批修复的 3 页各断言一条「清空必填项 ⇒ 误导结论区必须被清空或回占位」，
    # 负向对照已实测：换回修复前版本 3/3 全红。
    ("empty input conclusion guard", ("node", "scripts/_verify_empty_input_conclusion.mjs")),
    # 第 55 批（2026-11-11）：「恢复历史后只重绘不重算」回归锁。
    # 多页 restore 回调只 render() 不 calc()，致 #result 残留旧结论；修复后补 calc()。
    # 负向对照（--root 指向 HEAD 抽取目录）2/2 全红，已实测。
    ("history restore recompute", ("node", "scripts/_verify_history_restore_recompute.mjs")),
    ("false negative unanswered guard", ("node", "scripts/_verify_false_negative_guard.mjs")),
    ("berg partial guard", ("node", "scripts/_verify_berg_partial_guard.mjs")),
    # 第 59 批（2026-11-11）：EAT-26 高风险行为方向一致性 + 成人ADHD ★ 动态化防护锁。
    ("eat26 risk direction", ("node", "scripts/_verify_eat26_risk_direction.mjs")),
    ("asrs star dynamic", ("node", "scripts/_verify_asrs_star_dynamic.mjs")),
    # 全站 SEO/内容质量回归锁：desc-en 退化、占位 formula-desc、临床页分类错配。
    ("site quality audit", ("python3", "scripts/audit_site_quality.py", "--check")),
    # 元数据覆盖（含单引号属性写法与迁移壳排除；2026-11-23 修正旧正则误报 177 页）。
    ("seo metadata audit", ("python3", "scripts/audit_seo.py", "--check")),
    ("preset bounds audit", ("python3", "scripts/audit_preset_bounds.py", "--check")),
    # 指南页英文头部回归锁：119 个加载 guide-en-pack 的页面 head 键/词典/title/desc 必须完整。
    ("guide en head audit", ("python3", "scripts/audit_guide_en_head.py")),
    # 指南正文英文走 i18n/guides/<slug>.json 运行时字典（guide-i18n.js 按 slug fetch）；
    # 缺字典的页在 ?lang=en-US 下整页中文。本条只查结构覆盖，不查译文质量。
    ("guide dict coverage", ("python3", "scripts/audit_guide_dict_coverage.py")),
    # 中文态 data-zh 还原覆盖锁：新增标签/子标记必须纳入 restoreAllDataZh，防中文默认态英文回潮。
    ("zh data-zh restore audit", ("python3", "scripts/audit_zh_data_restore.py")),
    # 英文单页词典 index 双向一致性：列出的文件必须存在、存在的文件必须列出，
    # 防止运行时按 _index.json 发请求时出现必然 404，或新词典漏挂索引永不生效。
    ("en dict index audit", ("python3", "scripts/audit_en_dict_index.py")),
    # 英文态 DOM 结构回归锁：指南块整句翻译不得把内部 <a> 覆盖成纯文本（2026-11-24 第676批）。
    ("en guide link structure", ("node", "scripts/_en_i18n_probe.mjs", "--links",
                                 "geometry/pyramid-volume", "finance/compound-interest",
                                 "accounting/cash-conversion-cycle", "dyeing/color-diff", "it/text-diff")),
    # 指南 description 三处 content 必须与 data-i18n-head-fb 回退逐字一致（2026-11-24 第677批）。
    ("guide desc fallback audit", ("python3", "scripts/audit_guide_desc_fb.py")),
    # late-lang 重绘钩子必须真实存在：钩子名写错会静默失效（2026-12-15 第710批）。
    ("late-lang hook audit", ("python3", "scripts/audit_late_lang_hooks.py")),
    # 内联 <script> 语法必须能编译：一次替换吃掉 `if(` 括号就让整块脚本静默失效（2026-12-15 第711批）。
    ("inline js syntax audit", ("node", "scripts/audit_inline_js_syntax.mjs")),
    # 顶层页 / 分类索引页英文态覆盖回归锁：data-i18n 属性键必须在 js/i18n.js 存在，
    # 极小分类页 related-tools 静态卡片必须保持 tb-bi 双语结构（第1025/1026批）。
    ("top category en coverage", ("python3", "scripts/audit_top_category_en_coverage.py")),
    # 可访问名称回归锁：控件 label/aria-label/title、图片 alt、按钮/链接可访问文本。
    # 隐藏控件与装饰图（alt=""）豁免（第1028批补齐控件，第1030批扩展图片/按钮/链接）。
    ("interactive a11y audit", ("python3", "scripts/audit_form_control_a11y.py")),
    # data-i18n 属性键覆盖回归锁：全站属性键必须可由全局字典、中文回退或运行时字典解析（第1031批）。
    ("i18n attribute coverage", ("python3", "scripts/audit_i18n_attr_keys.py")),
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Run ToolBox build and quality gates in the required order."
    )
    parser.add_argument(
        "--skip-build",
        action="store_true",
        help="Skip _build.py for local re-checks only; do not use for release or CI.",
    )
    return parser.parse_args()


GATE_TIMEOUT_SEC = 30 * 60  # 单道门禁上限；防止页面脚本死循环把整轮门禁永久挂起


def run_gate(number: int, total: int, name: str, command: tuple[str, ...]) -> tuple[int, str]:
    """跑一道门禁：捕获子进程输出并原样透传，返回 (exit_code, 输出全文)。

    每道门禁设 30 分钟上限：2026-11-14 实测 `verify_fun_calc.js` 因页面数独生成
    偶发长时间回溯（随机首行导致），整轮门禁卡在第 29 关 15 分钟以上且无任何输出。
    无超时会让 CI/本地门禁永久挂起，故统一兜底并按失败处理。
    """
    print(f"\n[{number}/{total}] {name}: {' '.join(command)}", flush=True)
    started = time.monotonic()
    try:
        completed = subprocess.run(
            command, cwd=ROOT, check=False, capture_output=True, text=True, timeout=GATE_TIMEOUT_SEC
        )
        output = (completed.stdout or "") + (completed.stderr or "")
        exit_code = completed.returncode
    except subprocess.TimeoutExpired as exc:
        out = exc.stdout or ""
        err = exc.stderr or ""
        if isinstance(out, bytes):
            out = out.decode("utf-8", "replace")
        if isinstance(err, bytes):
            err = err.decode("utf-8", "replace")
        output = (out + err) + (
            f"\nFAIL: gate timed out after {GATE_TIMEOUT_SEC}s: {' '.join(command)}\n"
        )
        exit_code = 124
    except FileNotFoundError as exc:
        output = (
            f"FAIL: required executable is not available: {command[0]}\n"
            f"detail: {exc}"
        )
        exit_code = 127

    elapsed = time.monotonic() - started
    # 原样透传子进程输出（保持与旧版一致的日志完整性与 CI 可读性）
    if output:
        print(output, end="" if output.endswith("\n") else "\n", flush=True)
    if exit_code == 0:
        print(f"PASS: {name} ({elapsed:.1f}s)", flush=True)
    else:
        print(
            f"FAIL: {name} exit={exit_code} ({elapsed:.1f}s)",
            file=sys.stderr,
            flush=True,
        )
    return exit_code, output


def extract_problems(output: str) -> str:
    """从门禁输出中提取「具体问题条目」：工具名/用例 slug + 报错原因。

    通用规则（不绑定某一门禁的输出格式）：
    - ❌ 开头的条目行（verify 系：`❌ <分类>/<工具>  <原因>`）→ 连带其后的
      errs:/got: 摘要行（got 截 200 字符）；
    - FAIL/Error/逃生项/突破基线 等失败语义行 → 原样列出。
    """
    lines = output.splitlines()
    hits: list[str] = []
    i = 0
    while i < len(lines):
        s = lines[i].strip()
        is_entry = s.startswith("❌") or s.startswith("FAIL")
        is_semantic = (
            "逃生项" in s and ("突破" in s or ">" in s)
        ) or s.startswith("Error:") or s.startswith("SyntaxError")
        # 判别器逃生清单行：`- it/<工具> (via=...)`
        is_escape_item = s.startswith("- ") and "(via=" in s
        if is_entry or is_semantic or is_escape_item:
            hits.append(s[:300])
            if is_entry and not s.startswith("FAIL"):
                # verify 系条目：其后紧跟 errs:/got: 摘要（最多 2 行有效）
                grabbed = 0
                for nxt in lines[i + 1 : i + 8]:
                    t = nxt.strip()
                    if t.startswith("errs:") or t.startswith("got:"):
                        hits.append("    " + t[:220])
                        grabbed += 1
                        if grabbed >= 2:
                            break
                    elif t and not t.startswith(("❌", "✅")):
                        break
        i += 1
    if not hits:
        return "（未能自动提取具体条目，请查看上方该门禁的完整输出）"
    # 去重保序 + 截断
    seen: set[str] = set()
    uniq: list[str] = []
    for h in hits:
        if h not in seen:
            seen.add(h)
            uniq.append(h)
    if len(uniq) > PROBLEM_SUMMARY_LIMIT:
        uniq = uniq[:PROBLEM_SUMMARY_LIMIT] + [
            f"… 其余 {len(hits) - PROBLEM_SUMMARY_LIMIT} 条略（完整见上方输出）"
        ]
    return "\n".join(uniq)


def prune_build_gate(gates: list[tuple[str, tuple[str, ...]]]) -> list[tuple[str, tuple[str, ...]]]:
    """摘除 build 门禁（--skip-build 用），并断言摘除范围精确。

    识别口径是**命令首项**（`python3 _build.py`）而不是名字：名字可被改名/翻译，
    改名后按名字过滤会静默失效——build 仍会执行，本地复检意外重建产物。
    """
    # 构建门禁现由 scripts/gate_build_idempotent.py 承担（内部执行 _build.py 幂等校验）；
    # 兼容旧的直接命令口径，避免重构后 --skip-build 失效。
    build_cmds = {
        ("python3", "_build.py"),
        ("python3", "scripts/gate_build_idempotent.py"),
    }
    kept = [g for g in gates if tuple(g[1][:2]) not in build_cmds]
    removed = [g for g in gates if tuple(g[1][:2]) in build_cmds]
    problems: list[str] = []
    if len(removed) != 1:
        problems.append(f"按命令首项识别到 {len(removed)} 个 build 门禁（期望恰 1 个）")
    if removed and removed[0][0] != "build":
        problems.append(f"被摘除的门禁名为 {removed[0][0]!r}（期望 'build'）")
    if len(kept) != len(gates) - 1:
        problems.append(f"摘除后剩 {len(kept)} 项，期望 {len(gates) - 1} 项")
    if not kept:
        problems.append("摘除后没有任何门禁（GATES 结构异常）")
    elif kept[0][0] != "expect anti-pattern":
        problems.append(f"摘除后首项为 {kept[0][0]!r}（期望 'expect anti-pattern'，说明摘错了项）")
    if problems:
        raise SystemExit(
            "ERROR: --skip-build 摘除断言失败：\n  - " + "\n  - ".join(problems)
        )
    return kept


MANIFEST_PATH = Path(__file__).resolve().parent / "gates_manifest.txt"


def check_gates_manifest(gates: list[tuple[str, tuple[str, ...]]]) -> None:
    """清单棘轮：GATES 的名称/顺序必须与已提交清单完全一致。

    防「从旧树重建把条目弄丢」而静默少跑门禁（实例：`inline marker placement`
    曾在 7f28fc02f7 加入，8d54b89ee9 从旧树重建 run_gates.py 时丢失，无任何告警）。
    少一条、多一条、顺序错位均判红；新增/删除/重命名/重排门禁必须同步更新
    scripts/gates_manifest.txt（本仓 GATES 的唯一权威清单）。
    """
    if not MANIFEST_PATH.is_file():
        raise SystemExit(f"ERROR: 门禁清单缺失：{MANIFEST_PATH}")
    expected = [
        line.strip()
        for line in MANIFEST_PATH.read_text(encoding="utf-8").splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]
    actual = [name for name, _ in gates]
    missing = [n for n in expected if n not in actual]
    extra = [n for n in actual if n not in expected]
    problems: list[str] = []
    if missing:
        problems.append(f"清单中缺少 {len(missing)} 条门禁：{', '.join(missing)}")
    if extra:
        problems.append(
            f"清单外多出 {len(extra)} 条门禁（新增门禁必须同步更新 {MANIFEST_PATH.name}）："
            + ", ".join(extra)
        )
    if not missing and not extra and actual != expected:
        for index, (got, want) in enumerate(zip(actual, expected), start=1):
            if got != want:
                problems.append(
                    f"门禁顺序与清单不一致：第 {index} 项实际 {got!r}，清单 {want!r}"
                )
                break
    if problems:
        raise SystemExit("ERROR: 门禁清单棘轮失败：\n  - " + "\n  - ".join(problems))


def main() -> int:
    args = parse_args()
    gates = list(GATES)
    # 清单棘轮在任何过滤之前执行：--skip-build 只影响执行，不应掩盖条目丢失。
    check_gates_manifest(gates)
    if args.skip_build:
        # 按命令首项（python3 _build.py）摘除，而不是按名字：名字改名后按名字过滤会
        # 静默失效、build 仍执行。摘除范围由 prune_build_gate 内部断言（恰 1 项、
        # 名称为 build、剩余首项仍为 expect anti-pattern）。
        gates = prune_build_gate(gates)
        print("WARNING: build gate skipped; use this mode for local re-checks only.")

    failures: list[tuple[str, int, str]] = []
    for number, (name, command) in enumerate(gates, start=1):
        exit_code, output = run_gate(number, len(gates), name, command)
        if exit_code:
            failures.append((name, exit_code, output))
            if name == "build":
                # 唯一例外：build 产物是后续全部门禁的输入，失败后继续只会产生
                # 海量假失败（链接审计/资产审计/verify 全崩），故立即停止。
                print(
                    f"\nQuality gates stopped after build failure: {name}\n"
                    "（build 产物是后续门禁的输入，修复 build 后重跑）",
                    file=sys.stderr,
                )
                return exit_code

    if failures:
        print("\n" + "=" * 72, file=sys.stderr)
        print(
            f"❌ QUALITY GATES FAILED: {len(failures)}/{len(gates)} 门禁未通过"
            "（已全部跑完，逐门禁问题条目如下）",
            file=sys.stderr,
        )
        for name, code, output in failures:
            print(f"\n── {name} (exit={code}) ──", file=sys.stderr)
            print(extract_problems(output), file=sys.stderr)
        print("=" * 72, file=sys.stderr)
        print(
            f"\nQuality gates stopped with {len(failures)} failed gate(s): "
            + ", ".join(n for n, _, _ in failures),
            file=sys.stderr,
        )
        return 1

    print(f"\nAll {len(gates)} quality gates passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
