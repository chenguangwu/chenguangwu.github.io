# -*- coding: utf-8 -*-
"""第261批：ESSDAI 3 卡幂等补丁（满分一致 / 英文动态 / 导出拆分）。

用法：python scripts/apply_essdai_batch261.py
标记：ESSDAI-B261
"""
import io

HTML = 'tools/rheumatology/essdai.html'


def rep(s, old, new, tag):
    if new in s:
        print('skip(already):', tag)
        return s
    if old not in s:
        raise SystemExit('MISS: ' + tag)
    print('patch:', tag)
    return s.replace(old, new, 1)


s = io.open(HTML, encoding='utf-8').read()

# ---------- 卡1：满分与可输入上限一致 ----------
s = rep(s,
        '<p><strong>总分 = 各域得分之和</strong>(范围 0–123)。',
        '<p><strong>总分 = 各域得分之和</strong>(按本页选项可计 0–<span id="essdaiMaxNum">117</span>；原始 ESSDAI 0–3 档口径为 0–123，三域最高档差异待风湿免疫科核对)。',
        '公式区满分口径')

s = rep(s,
        '<tr><td><strong>合计</strong></td><td><strong>41</strong></td><td><strong>41</strong></td><td><strong>82</strong></td><td><strong>123</strong></td></tr>',
        '<tr><td><strong>合计</strong></td><td><strong>41</strong></td><td><strong>41</strong></td><td><strong>82</strong></td><td><strong><span id="essdaiMaxCell">117</span></strong></td></tr>',
        '评分表合计上限')

s = rep(s,
        '每个域按活动度(0=无/1=低/2=中/3=高)乘以域权重计分：低=权重×1、中=权重×2、高=权重×3，总分上限 3×(3+4+2+2+3+5+5+6+5+5+2+1)=123。',
        '每个域按活动度(0=无/1=低/2=中/3=高)乘以域权重计分：低=权重×1、中=权重×2、高=权重×3。本页全身症状、腺体、生化三域最高只到 2 档，按现有选项可计上限为 <span id="essdaiMaxNum2">117</span>（原始 ESSDAI 三档口径合计 123，差异待专科核对，不以本页上限替代量表上限）。',
        '说明区满分口径')

# 预设不得写入不存在的档位（d1/d3/d12 最高 2）
s = rep(s,
        '{"label":"高疾病活动·多系统","labelEn":"High activity","values":{"d1":"3","d2":"3","d3":"3","d4":"3","d5":"3","d6":"3","d7":"2","d8":"3","d9":"3","d10":"3","d11":"3","d12":"3"}}',
        '{"label":"高疾病活动·多系统","labelEn":"High activity","values":{"d1":"2","d2":"3","d3":"2","d4":"3","d5":"3","d6":"3","d7":"3","d8":"3","d9":"3","d10":"3","d11":"3","d12":"2"}}',
        '高活动预设对齐可选档位')

# ---------- 卡2：英文动态结果 ----------
s = rep(s,
        "function calc(){\n"
        "  var total=0;\n"
        "  var details=[];",
        "var __ESSDAI_EN={d1:'Constitutional',d2:'Lymphadenopathy',d3:'Glandular',d4:'Articular',d5:'Cutaneous',d6:'Pulmonary',d7:'Renal',d8:'Muscular',d9:'Peripheral nervous',d10:'Central nervous',d11:'Haematological',d12:'Biological'};\n"
        "function __essdaiIsEn(){ try{ return !!(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn&&TBKit.util.isEn()); }catch(e){ return false; } }\n"
        "function __essdaiPageMax(){\n"
        "  var m=0;\n"
        "  for(var i=0;i<12;i++){\n"
        "    var el=document.getElementById('d'+(i+1)); if(!el) continue;\n"
        "    var mx=0, opts=el.options||[];\n"
        "    for(var j=0;j<opts.length;j++){ var v=parseInt(opts[j].value,10); if(isFinite(v)&&v>mx) mx=v; }\n"
        "    m+=mx*domains[i].weight;\n"
        "  }\n"
        "  return m;\n"
        "}\n"
        "function __essdaiLevelWord(level,en){\n"
        "  return en?(['none','low','moderate','high'][level]||String(level)):(['无','低','中','高'][level]||String(level));\n"
        "}\n"
        "function calc(){\n"
        "  var en=__essdaiIsEn();\n"
        "  var total=0;\n"
        "  var details=[];",
        'calc 英文与上限工具')

s = rep(s,
        "    var level=parseInt(document.getElementById('d'+(i+1)).value);\n"
        "    var points=0;\n"
        "    var levelText=['无','低','中','高'][level];",
        "    var level=parseInt(document.getElementById('d'+(i+1)).value);\n"
        "    if(!isFinite(level)||level<0) level=0;\n"
        "    var maxOpt=0, __opts=(document.getElementById('d'+(i+1)).options||[]);\n"
        "    for(var __j=0;__j<__opts.length;__j++){ var __v=parseInt(__opts[__j].value,10); if(isFinite(__v)&&__v>maxOpt) maxOpt=__v; }\n"
        "    if(level>maxOpt) level=maxOpt;\n"
        "    var points=0;\n"
        "    var levelText=__essdaiLevelWord(level,en);",
        'calc 档位钳制与英文等级')

s = rep(s,
        "      details.push(domains[i].name+'域 — '+levelText+'活动 → +'+points+'分');",
        "      details.push(en?((__ESSDAI_EN['d'+(i+1)]||domains[i].name)+' domain — '+levelText+' activity → +'+points)\n"
        "                     :(domains[i].name+'域 — '+levelText+'活动 → +'+points+'分'));",
        '明细双语')

s = rep(s,
        "    document.getElementById('result').innerHTML='<p style=\"color:var(--warning)\">⚠ 尚未完成评估：当前各域均为默认「无活动」，尚不能区分「未逐项核对」与「确无活动」。请逐域核对活动度；若确无脏器受累，请勾选「已逐项核对，确认无活动」后再给出活动度结论。</p>';",
        "    document.getElementById('result').innerHTML=en\n"
        "      ? '<p style=\"color:var(--warning)\">⚠ Assessment not complete: every domain is still at the default “no activity”, so “not yet reviewed” cannot be distinguished from “confirmed inactive”. Review each domain; if no organ involvement is confirmed, tick “reviewed all 12 domains — confirmed no activity” to get an activity conclusion.</p>'\n"
        "      : '<p style=\"color:var(--warning)\">⚠ 尚未完成评估：当前各域均为默认「无活动」，尚不能区分「未逐项核对」与「确无活动」。请逐域核对活动度；若确无脏器受累，请勾选「已逐项核对，确认无活动」后再给出活动度结论。</p>';",
        '未完成提示双语')

s = rep(s,
        "  var level,color,advice;\n"
        "  if(total===0){level='无活动';color='#065F46';advice='无系统性脏器受累活动表现。以口眼干燥对症治疗为主，定期监测ESSDAI和淋巴瘤筛查。';}\n"
        "  else if(total<5){level='低活动度';color='#1D4ED8';advice='低活动度。羟氯喹为基础治疗，关节痛可加用NSAIDs，定期监测脏器受累进展。';}\n"
        "  else if(total<=13){level='中等活动度';color='#92400E';advice='中等活动度。需中等剂量糖皮质激素(泼尼松0.5mg/kg/d)联合免疫抑制剂(甲氨蝶呤/硫唑嘌呤/霉酚酸酯)，根据受累脏器选择方案。';}\n"
        "  else{level='高活动度';color='#B91C1C';advice='高活动度。需大剂量糖皮质激素联合环磷酰胺或利妥昔单抗治疗。严重脏器受累(肺/肾/中枢神经)需住院治疗，监测感染风险。';}",
        "  var level,color,advice;\n"
        "  var __adv={\n"
        "    none:{zh:'无系统性脏器受累活动表现。以口眼干燥对症治疗为主，定期监测ESSDAI和淋巴瘤筛查。',en:'No systemic organ activity. Treat sicca symptoms supportively; monitor ESSDAI and lymphoma screening periodically.'},\n"
        "    low:{zh:'低活动度。羟氯喹为基础治疗，关节痛可加用NSAIDs，定期监测脏器受累进展。',en:'Low activity. Hydroxychloroquine as baseline; NSAIDs may be added for arthralgia; monitor for progression of organ involvement.'},\n"
        "    moderate:{zh:'中等活动度。需中等剂量糖皮质激素(泼尼松0.5mg/kg/d)联合免疫抑制剂(甲氨蝶呤/硫唑嘌呤/霉酚酸酯)，根据受累脏器选择方案。',en:'Moderate activity. Moderate-dose glucocorticoids (prednisone 0.5 mg/kg/day) plus an immunosuppressant (methotrexate/azathioprine/mycophenolate), chosen by involved organs.'},\n"
        "    high:{zh:'高活动度。需大剂量糖皮质激素联合环磷酰胺或利妥昔单抗治疗。严重脏器受累(肺/肾/中枢神经)需住院治疗，监测感染风险。',en:'High activity. High-dose glucocorticoids plus cyclophosphamide or rituximab. Severe organ involvement (lung/kidney/CNS) requires inpatient care with infection monitoring.'},\n"
        "    noneLbl:{zh:'无活动',en:'No activity'},lowLbl:{zh:'低活动度',en:'Low activity'},modLbl:{zh:'中等活动度',en:'Moderate activity'},highLbl:{zh:'高活动度',en:'High activity'}\n"
        "  };\n"
        "  function __pick(o){ return en?o.en:o.zh; }\n"
        "  if(total===0){level=__pick(__adv.noneLbl);color='#065F46';advice=__pick(__adv.none);}\n"
        "  else if(total<5){level=__pick(__adv.lowLbl);color='#1D4ED8';advice=__pick(__adv.low);}\n"
        "  else if(total<=13){level=__pick(__adv.modLbl);color='#92400E';advice=__pick(__adv.moderate);}\n"
        "  else{level=__pick(__adv.highLbl);color='#B91C1C';advice=__pick(__adv.high);}",
        '分级与建议双语')

s = rep(s,
        "  html+='<div class=\"stat-card\"><div class=\"val\" style=\"color:'+color+';\">'+total+'</div><div class=\"lbl\">ESSDAI 总分</div></div>';\n"
        "  html+='<div class=\"stat-card\"><div class=\"val\" style=\"color:'+color+';font-size:18px;\">'+level+'</div><div class=\"lbl\">疾病活动度</div></div>';\n"
        "  html+='<div class=\"stat-card\"><div class=\"val\" style=\"color:'+color+';\">'+activeDomains+'</div><div class=\"lbl\">受累域数</div></div>';",
        "  html+='<div class=\"stat-card\"><div class=\"val\" style=\"color:'+color+';\">'+total+'</div><div class=\"lbl\">'+(en?'ESSDAI total':'ESSDAI 总分')+'</div></div>';\n"
        "  html+='<div class=\"stat-card\"><div class=\"val\" style=\"color:'+color+';font-size:18px;\">'+level+'</div><div class=\"lbl\">'+(en?'Disease activity':'疾病活动度')+'</div></div>';\n"
        "  html+='<div class=\"stat-card\"><div class=\"val\" style=\"color:'+color+';\">'+activeDomains+'</div><div class=\"lbl\">'+(en?'Active domains':'受累域数')+'</div></div>';",
        '统计卡双语')

s = rep(s,
        "    html+='<div class=\"ref-card\"><h4>评分明细</h4><ul>';\n"
        "    details.forEach(function(d){html+='<li>'+d+'</li>';});\n"
        "    html+='<li><strong>总分 = '+total+'</strong></li>';",
        "    html+='<div class=\"ref-card\"><h4>'+(en?'Score details':'评分明细')+'</h4><ul>';\n"
        "    details.forEach(function(d){html+='<li>'+d+'</li>';});\n"
        "    html+='<li><strong>'+(en?'Total = ':'总分 = ')+total+'</strong></li>';",
        '明细标题与总分双语')

# ---------- 卡3：导出拆分 + 历史表收敛 ----------
s = rep(s,
        '<button class="btn" type="button" onclick="__essdaiExport()">导出明细 CSV</button>',
        '<button class="btn" type="button" onclick="__essdaiExportCurrent()">导出当前明细 CSV</button>'
        '<button class="btn" type="button" onclick="__essdaiExport()">导出历史 CSV（最近 10 条）</button>',
        '导出按钮拆分')

s = rep(s,
        "        var head=[en?'Time':'时间'].concat(keys).concat([en?'Verdict':'结论',rk]);\n"
        "        var rows=arr.map(function(it){\n"
        "            var row=[__essdaiTime(it.t)];\n"
        "            for(var i=0;i<keys.length;i++){var v=it.d[keys[i]];row.push(v==null?'':v);}\n"
        "            var sc=parseFloat(it.d.__tbScore);\n"
        "            row.push(isFinite(sc)?(sc>=1?(en?'Pass':'通过'):(en?'Fail':'未通过')):'-');\n"
        "            var r=it.d[rk];row.push(r==null?'':r);\n"
        "            return row;\n"
        "        });",
        "        var cols=[]; var __seen={};\n"
        "        function __pushCol(k){ if(k==='__tbScore'||k===rk||__seen[k]) return; __seen[k]=1; cols.push(k); }\n"
        "        keys.forEach(__pushCol);\n"
        "        arr.forEach(function(it){ Object.keys(it.d||{}).forEach(__pushCol); });\n"
        "        var missTxt=en?'— (not recorded)':'—（未记录）';\n"
        "        var head=[en?'Time':'时间'].concat(cols).concat([rk]);\n"
        "        var rows=arr.map(function(it){\n"
        "            var row=[__essdaiTime(it.t)];\n"
        "            for(var i=0;i<cols.length;i++){var v=(it.d||{})[cols[i]];row.push(v==null?missTxt:v);}\n"
        "            var r=it.d[rk];row.push(r==null?'':r);\n"
        "            return row;\n"
        "        });",
        '历史表并集表头+去结论列')

s = rep(s,
        "        var nums=[],labels=[];\n"
        "        for(var j=arr.length-1;j>=0;j--){\n"
        "            var v=parseFloat(arr[j].d.__tbScore);\n"
        "            if(isFinite(v)){nums.push(v);labels.push(__essdaiTime(arr[j].t));}\n"
        "        }\n"
        "        if(nums.length>=2){\n"
        "            TBKit.chart.line('#essdaiChart',{labels:labels,series:[{name:en?'Validity trend':'有效性趋势',data:nums}]});\n"
        "        }",
        "        // 0/1 有效性标记不是活动度指标，移除易误读的趋势图\n"
        "        try{ var __cd=document.querySelector('#essdaiChart'); if(__cd) __cd.innerHTML=''; }catch(e){}",
        '移除有效性趋势')

old_export = """function __essdaiExport(){
    if (typeof TBKit === 'undefined') return;
    try{
        var box=document.querySelector('#essdaiTable');
        if(!box||!box.querySelector('tr')){
            var snap=__essdaiSnap(); var keys=Object.keys(snap);
            var en=(TBKit.util&&TBKit.util.isEn())?true:false;
            __essdaiRender(keys,en?'Result':'结果',en);
        }
    }catch(e){}
    try { TBKit.util.exportTable('#essdaiTable','essdai.csv'); } catch(e){}
}"""
new_export = """function __essdaiFlush(){ try{ __essdai_last=0; __essdaiExtras(); }catch(e){} }
function __essdaiExportCurrent(){
    // 当前结构化逐域明细：域名称、档位、权重、得分、总分、完整性；不受 1 秒防抖影响
    if (typeof TBKit === 'undefined') return;
    try{
        var en=__essdaiIsEn();
        var total=0, rows=[], missing=0;
        for(var i=0;i<12;i++){
            var el=document.getElementById('d'+(i+1));
            var level=el?parseInt(el.value,10):0;
            if(!isFinite(level)||level<0) level=0;
            var pts=level*domains[i].weight;
            total+=pts;
            rows.push([en?(__ESSDAI_EN['d'+(i+1)]||domains[i].name):domains[i].name, level, domains[i].weight, pts]);
        }
        var nc=document.getElementById('noneConfirmed');
        var complete=!!(nc&&nc.checked);
        if(total===0&&!complete) missing=1;
        var esc=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
        var html='<table><thead><tr><th>'+(en?'Domain':'域')+'</th><th>'+(en?'Level':'档位')+'</th><th>'+(en?'Weight':'权重')+'</th><th>'+(en?'Points':'得分')+'</th></tr></thead><tbody>';
        for(var r=0;r<rows.length;r++){ html+='<tr><td>'+esc(rows[r][0])+'</td><td>'+esc(rows[r][1])+'</td><td>'+esc(rows[r][2])+'</td><td>'+esc(rows[r][3])+'</td></tr>'; }
        html+='<tr><td><strong>'+(en?'Total':'合计')+'</strong></td><td></td><td></td><td><strong>'+total+'</strong></td></tr>';
        html+='<tr><td colspan=\"4\">'+esc((en?'Completeness: ':'完整性：')+(complete?(en?'all 12 domains reviewed / no activity confirmed':'12 域已逐项核对/已确认无活动'):(en?'not confirmed — score is provisional, not a complete assessment':'未确认逐项核对——当前为暂定分，不构成完整评估')))+'</td></tr>';
        html+='</tbody></table>';
        var box=document.getElementById('essdaiCurrentTable');
        if(!box){ box=document.createElement('div'); box.id='essdaiCurrentTable'; box.style.display='none'; document.body.appendChild(box); }
        box.innerHTML=html;
        TBKit.util.exportTable('#essdaiCurrentTable','essdai-current.csv');
    }catch(e){}
}
function __essdaiExport(){
    if (typeof TBKit === 'undefined') return;
    try{
        __essdaiFlush();
        var snap=__essdaiSnap(); var keys=Object.keys(snap);
        var en=(TBKit.util&&TBKit.util.isEn())?true:false;
        __essdaiRender(keys,en?'Result':'结果',en);
    }catch(e){}
    try { TBKit.util.exportTable('#essdaiTable','essdai-history.csv'); } catch(e){}
}"""
s = rep(s, old_export, new_export, '当前明细/历史导出拆分')

# 启动时把页面可计上限写入展示位，避免再次标示漂移
s = rep(s,
        "function __essdaiBoot(){ try{ __essdaiPresets(); }catch(e){} }",
        "function __essdaiBoot(){\n"
        "  try{ __essdaiPresets(); }catch(e){}\n"
        "  try{\n"
        "    var mx=__essdaiPageMax();\n"
        "    ['essdaiMaxNum','essdaiMaxNum2','essdaiMaxCell'].forEach(function(id){ var e=document.getElementById(id); if(e&&mx>0) e.textContent=mx; });\n"
        "  }catch(e){}\n"
        "}",
        '启动写入页面可计上限')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('ESSDAI-B261 done')
