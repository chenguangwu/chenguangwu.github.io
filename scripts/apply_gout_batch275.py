# -*- coding: utf-8 -*-
"""第275批：痛风尿酸
- 无效/空值分支清空 lastEval，导出不再复用旧快照
- 历史表固定列 + 缺失「未记录」，去「结论」列，趋势改实际血尿酸
- 英文导出分期本地化、药名按语言输出
- 预设 ckdStage '3' → 选项值 '3a'
标记 GOUT275
"""
import io

p = 'tools/rheumatology/gout-uric-acid.html'
s = io.open(p, encoding='utf-8').read()


def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)


# 1) 空值/非法值清空旧快照
rep("if(__rhReq.some(function(k){var e=document.getElementById(k);return !e||String(e.value).trim()==='';})){document.getElementById('result').innerHTML='<p style=\"color:var(--danger)\">⚠ '+(en?'Please enter serum uric acid value.':'请填写血尿酸值')+'</p>';",
    "if(__rhReq.some(function(k){var e=document.getElementById(k);return !e||String(e.value).trim()==='';})){try{window.__gout_uric_acid_lastEval=null;}catch(e){}document.getElementById('result').innerHTML='<p style=\"color:var(--danger)\">⚠ '+(en?'Please enter serum uric acid value.':'请填写血尿酸值')+'</p>';",
    'clear snapshot on empty')

rep("  if(!isFinite(ua)||ua<60||ua>900){\n    document.getElementById('result').innerHTML=",
    "  if(!isFinite(ua)||ua<60||ua>900){\n    try{window.__gout_uric_acid_lastEval=null;}catch(e){}\n    document.getElementById('result').innerHTML=",
    'clear snapshot on invalid')

# 2) 快照存双语药名 + 尿酸值
rep("    drugs:drugs.map(function(d){return d.name;}).join('、')};",
    "    drugs:drugs.map(function(d){return d.name;}).join('、'),\n    drugsEn:drugs.map(function(d){return d.nameEn;}).join(', ')};", 'snapshot drugsEn')

# 3) 历史表固定列 + 未记录 + 去结论
rep("        var head=[en?'Time':'时间'].concat(keys).concat([en?'Verdict':'结论',rk]);",
    "        var __cols=[['ua',en?'Uric acid':'血尿酸'],['stage',en?'Stage':'分期'],['ckd',en?'CKD':'CKD'],['ckdStage',en?'CKD stage':'CKD分期'],['stones',en?'Stones':'结石'],['tophi',en?'Tophi':'痛风石'],['cvd',en?'CVD':'心血管病'],['hyper',en?'Family history':'家族史']].filter(function(c){return keys.indexOf(c[0])>=0||true;});\n        var head=[en?'Time':'时间'].concat(__cols.map(function(c){return c[1];})).concat([rk]);",
    'history fixed head')

rep("""        var rows=arr.map(function(it){
            var row=[__gout_uric_acidTime(it.t)];
            for(var i=0;i<keys.length;i++){var v=it.d[keys[i]];row.push(v==null?'':v);}
            var sc=parseFloat(it.d.__tbScore);
            row.push(isFinite(sc)?(sc>=1?(en?'Valid':'评估有效'):(en?'Invalid':'评估无效')):'-');
            var r=it.d[rk];row.push(r==null?'':r);
            return row;
        });""",
"""        var rows=arr.map(function(it){
            var row=[__gout_uric_acidTime(it.t)];
            for(var i=0;i<__cols.length;i++){
                var v=it.d[__cols[i][0]];
                if(v==null||v==='') row.push(en?'not recorded':'未记录');
                else if(__cols[i][0]==='stage') row.push(({acute:en?'Acute':'急性发作期',inter:en?'Intercritical':'间歇期',chronic:en?'Chronic':'慢性期'}[v]||v));
                else row.push(v);
            }
            var r=it.d[rk];row.push(r==null?'':r);
            return row;
        });""", 'history fixed rows')

# 4) 趋势改实际血尿酸
rep("""        var nums=[],labels=[];
        for(var j=arr.length-1;j>=0;j--){
            var v=parseFloat(arr[j].d.__tbScore);
            if(isFinite(v)){nums.push(v);labels.push(__gout_uric_acidTime(arr[j].t));}
        }
        if(nums.length>=2){
            TBKit.chart.line('#gout_uric_acidChart',{labels:labels,series:[{name:en?'Validity trend':'有效性趋势',data:nums}]});
        }""",
"""        var nums=[],labels=[];
        for(var j=arr.length-1;j>=0;j--){
            var v=parseFloat(arr[j].d.__ua);
            if(isFinite(v)){nums.push(v);labels.push(__gout_uric_acidTime(arr[j].t));}
        }
        if(nums.length>=2){
            TBKit.chart.line('#gout_uric_acidChart',{labels:labels,series:[{name:en?'Uric acid trend (μmol/L)':'血尿酸趋势 (μmol/L)',data:nums}]});
        }""", 'trend uric acid')

# 记录尿酸值
rep("    rec[rk]=res;\n    rec.__tbScore=score;",
    "    rec[rk]=res;\n    rec.__tbScore=score;\n    rec.__ua=snap.ua;", 'record ua')

# 5) 导出：分期/药名本地化 + 无快照提示
rep("    if(!e){ return; }",
    "    if(!e){ try{alert('请先完成一次有效评估后再导出');}catch(err){} return; }", 'export guard')

rep("    var stageText=({acute:'急性发作期',inter:'间歇期',chronic:'慢性期'}[e.stage]||e.stage);",
    "    var stageText=({acute:en?'Acute flare':'急性发作期',inter:en?'Intercritical':'间歇期',chronic:en?'Chronic':'慢性期'}[e.stage]||e.stage);",
    'export stage en')

rep("       e.ckd?(en?'Yes':'是'):(en?'No':'否'),e.ckdStage||'',e.stones?(en?'Yes':'是'):(en?'No':'否'),e.tophi?(en?'Yes':'是'):(en?'No':'否'),e.cvd?(en?'Yes':'是'):(en?'No':'否'),e.hyper?(en?'Yes':'是'):(en?'No':'否'),e.drugs]",
    "       e.ckd?(en?'Yes':'是'):(en?'No':'否'),e.ckdStage||'',e.stones?(en?'Yes':'是'):(en?'No':'否'),e.tophi?(en?'Yes':'是'):(en?'No':'否'),e.cvd?(en?'Yes':'是'):(en?'No':'否'),e.hyper?(en?'Yes':'是'):(en?'No':'否'),(en?(e.drugsEn||e.drugs):e.drugs)]",
    'export drugs en')

# 6) 预设 CKD 选项值
rep("values:{'ua':'480', 'stage':'inter', 'ckdStage':'3'}", "values:{'ua':'480', 'stage':'inter', 'ckdStage':'3a'}", 'preset default ckd')
rep("'ckdStage':'3'}}", "'ckdStage':'3a'}}", 'preset chronic ckd')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('GOUT275 done')
