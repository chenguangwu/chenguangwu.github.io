# -*- coding: utf-8 -*-
"""第264批：肾性贫血 EPO 2 卡（零值双语提示 / 铁指标缺失与达标时不给可执行剂量）。标记 RA-B264"""
import io

HTML = 'tools/nephrology/renal-anemia-epo.html'
s = io.open(HTML, encoding='utf-8').read()


def rep(old, new, tag):
    global s
    if new in s:
        print('skip:', tag)
        return
    if old not in s:
        raise SystemExit('MISS: ' + tag)
    print('patch:', tag)
    s = s.replace(old, new, 1)


# 铁指标是否已评估（零值算已评估但需复核提示）
rep("  var delta=targetHgb-hgb;\n  var needsEPO=hgb<100 || (hgb<targetHgb && delta>5);",
    "  var delta=targetHgb-hgb;\n  var needsEPO=hgb<100 || (hgb<targetHgb && delta>5);\n"
    "  // 铁状态未评估（铁蛋白或 TSAT 未填）时不得给出可执行 EPO 剂量\n"
    "  var ironKnown=(ferritin!==null&&tsat!==null);",
    '铁状态已评估标志')

# 零值提示中英一致
rep("    var zeroNote=(ferritin===0||tsat===0)?(en?' (zero value recommended to be verified against the lab report before judging)':'（零值建议复核检验报告后再判断）'):'';",
    "    var zeroNote=(ferritin===0||tsat===0)?(en?' (Zero value: verify against the lab report before judging.)':'（零值建议复核检验报告后再判断。）'):'';",
    '零值提示文案')
rep("ironAdvice=en?'Iron supplementation needed. IV iron (ferric sucrose/iron dextran) 100 mg each time, 1–2×/wk, total 500–1000 mg. Oral iron works less well in CKD patients.':'需要补充铁剂。推荐静脉铁剂（蔗糖铁/右旋糖酐铁），每次100mg，每周1-2次，总量500-1000mg。口服铁剂效果在CKD患者中较差。'+zeroNote;",
    "ironAdvice=(en?'Iron supplementation needed. IV iron (ferric sucrose/iron dextran) 100 mg each time, 1–2×/wk, total 500–1000 mg. Oral iron works less well in CKD patients.':'需要补充铁剂。推荐静脉铁剂（蔗糖铁/右旋糖酐铁），每次100mg，每周1-2次，总量500-1000mg。口服铁剂效果在CKD患者中较差。')+zeroNote;",
    '缺铁提示双语零值')
rep("ironAdvice=en?'Iron status adequate; no supplementation for now. Pause iron if ferritin >800. Continue monitoring iron status.':'铁状态充足，暂不需补铁。如铁蛋白>800需暂停铁剂。继续监测铁状态。'+zeroNote;",
    "ironAdvice=(en?'Iron status adequate; no supplementation for now. Pause iron if ferritin >800. Continue monitoring iron status.':'铁状态充足，暂不需补铁。如铁蛋白>800需暂停铁剂。继续监测铁状态。')+zeroNote;",
    '铁充足提示双语零值')
rep("ironAdvice=en?'Iron status within target; maintain monitoring. Recheck iron markers every 3 months.':'铁状态在目标范围内，维持监测。每3月复查铁指标。'+zeroNote;",
    "ironAdvice=(en?'Iron status within target; maintain monitoring. Recheck iron markers every 3 months.':'铁状态在目标范围内，维持监测。每3月复查铁指标。')+zeroNote;",
    '铁储备正常提示双语零值')

# 剂量卡：铁状态未评估时不展示数值
rep("  if(needsEPO){\n"
    "    html+='<div class=\"data-card\"><div class=\"num\" style=\"color:var(--primary);\">'+epoDose.toFixed(0)+'</div><div class=\"label\">'+(en?'EPO single dose (IU)':'EPO单次剂量 (IU)')+'</div></div>';\n"
    "    html+='<div class=\"data-card\"><div class=\"num\" style=\"color:var(--primary);\">'+epoWeekly.toFixed(0)+'</div><div class=\"label\">'+(en?'EPO weekly total (IU)':'EPO周总量 (IU)')+'</div></div>';\n"
    "  }else{",
    "  if(needsEPO&&ironKnown){\n"
    "    html+='<div class=\"data-card\"><div class=\"num\" style=\"color:var(--primary);\">'+epoDose.toFixed(0)+'</div><div class=\"label\">'+(en?'EPO single dose (IU)':'EPO单次剂量 (IU)')+'</div></div>';\n"
    "    html+='<div class=\"data-card\"><div class=\"num\" style=\"color:var(--primary);\">'+epoWeekly.toFixed(0)+'</div><div class=\"label\">'+(en?'EPO weekly total (IU)':'EPO周总量 (IU)')+'</div></div>';\n"
    "  }else if(needsEPO){\n"
    "    html+='<div class=\"data-card\"><div class=\"num\" style=\"color:#9CA3AF;\">—</div><div class=\"label\">'+(en?'EPO dose (assess iron status first)':'EPO剂量（先评估铁状态）')+'</div></div>';\n"
    "  }else{",
    '剂量卡按铁状态门控')

# 推荐区：铁未评估时改为条件性说明
rep("  if(needsEPO){\n"
    "    html+='<strong>'+(en?'EPO treatment recommendation':'EPO治疗推荐')+'</strong><br>';",
    "  if(needsEPO&&!ironKnown){\n"
    "    html+='<strong>'+(en?'EPO indication present; assess iron status first':'存在 EPO 指征，请先评估铁状态')+'</strong><br>';\n"
    "    html+=(en?'Ferritin/TSAT not entered. Iron deficiency should be corrected before or alongside EPO; this page does not give a dose until iron status is known. The regimen must be set by the nephrologist.':'铁蛋白/TSAT 未填写。使用 EPO 前应先评估并纠正缺铁；铁状态未知时本页不给出剂量，具体方案由肾科医师决定。');\n"
    "  }else if(needsEPO){\n"
    "    html+='<strong>'+(en?'EPO treatment recommendation':'EPO治疗推荐')+'</strong><br>';",
    '推荐区铁状态门控')

# 剂量调整原则：仅在给出剂量时展示，否则改为教学说明
rep("  // 剂量调整建议\n"
    "  html+='<div class=\"ref-card\"><h4>'+(en?'EPO dose adjustment principles':'EPO剂量调整原则')+'</h4><ul>';",
    "  // 剂量调整建议：仅在铁状态已评估且存在指征时展示，避免被当作可执行处方\n"
    "  if(needsEPO&&ironKnown){\n"
    "  html+='<div class=\"ref-card\"><h4>'+(en?'EPO dose adjustment principles':'EPO剂量调整原则')+'</h4><ul>';",
    '调整原则门控-开')
rep("  html+='</ul></div>';\n\n  const __g2=html;",
    "  html+='</ul></div>';\n"
    "  }else{\n"
    "  html+='<div class=\"ref-card\"><h4>'+(en?'About dose adjustment':'关于剂量调整')+'</h4><p>'+(en?'Dose adjustment follows HGB response and iron status and must be individualized by the nephrologist; this page does not provide an executable adjustment instruction in the current state.':'剂量调整需依据 HGB 反应与铁状态个体化决定，由肾科医师执行；当前状态下本页不提供可执行的增减量指令。')+'</p></div>';\n"
    "  }\n\n  const __g2=html;",
    '调整原则门控-闭')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('RA-B264 done')
