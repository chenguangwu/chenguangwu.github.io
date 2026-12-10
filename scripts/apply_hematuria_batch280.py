# -*- coding: utf-8 -*-
"""第280批 hematuria-source
- 关键证据缺失（畸变红细胞与G1都未测）暂停来源判定；部分缺项标注结论不完整
- 蛋白尿定量与勾选冲突时暂停判定并要求核对；阈值统一 ≥0.5
- 未勾选红细胞管型措辞改为「未勾选/未确认」，不再等同「无」
- 历史结果增加语言无关 __result，跨语言回放/导出不再空白
标记 HS280
"""
import io

p = 'tools/nephrology/hematuria-source.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)

# 1) 阈值与标签统一 ≥0.5
rep('蛋白尿(>0.5g/d)</label>', '蛋白尿(≥0.5g/d)</label>', 'label text >=')
rep('<td>常伴(>0.5g/d)</td>', '<td>常伴(≥0.5g/d)</td>', 'table >=')
rep("'Qualitative option suggests proteinuria (>0.5 g/d), no quantitative value → +2 glomerular'",
    "'Qualitative option suggests proteinuria (≥0.5 g/d), no quantitative value → +2 glomerular'", 'qual en')
rep("'定性选项提示蛋白尿(>0.5g/d)，未提供定量值 → +2 肾小球源性'",
    "'定性选项提示蛋白尿(≥0.5g/d)，未提供定量值 → +2 肾小球源性'", 'qual zh')
rep("conflicts with checked \"proteinuria (>0.5 g/d)\"", "conflicts with checked \"proteinuria (≥0.5 g/d)\"", 'conflict en')
rep("与勾选「蛋白尿(>0.5g/d)」冲突", "与勾选「蛋白尿(≥0.5g/d)」冲突", 'conflict zh')

# 2) 管型措辞
rep("else{details.push(en?'No RBC cast → +0':'无红细胞管型 → +0');}",
    "else{details.push(en?'RBC cast not checked (not confirmed) → no score':'未勾选红细胞管型（未确认）→ 不计分');}", 'cylinder wording')

# 3) 关键证据缺失 / 冲突时暂停判定
rep("""  var source,color,desc;
  if(glomerularScore>=6 && glomerularScore>nonGlomerularScore+2){""",
"""  // 关键证据缺失或输入自相矛盾时，不输出确定来源
  var __missing=[];
  if(dysmorphic===null) __missing.push(en?'dysmorphic RBC ratio':'畸变红细胞比例');
  if(g1===null) __missing.push(en?'acanthocyte (G1)':'棘形红细胞(G1)');
  if(protein===null&&!hasProteinuria) __missing.push(en?'urine protein':'尿蛋白');
  var __morphMissing=(dysmorphic===null&&g1===null);
  var __proteinConflict=(protein!==null&&protein<0.5&&hasProteinuria);
  var source,color,desc;
  if(__morphMissing){
    source=en?'Insufficient evidence — source not determined':'证据不足，暂不判定来源';
    color='#6B7280';
    desc=en?'Neither the dysmorphic RBC ratio nor acanthocyte (G1) count was provided, so a glomerular source cannot be assessed. Please perform urine sediment RBC morphology; the score below covers only the available items.':'未提供畸变红细胞比例与棘形红细胞(G1)计数，无法评估肾小球源性。请补做尿沉渣红细胞形态检查；下列评分仅覆盖已填项目。';
  }else if(__proteinConflict){
    source=en?'Input conflict — please verify':'输入冲突，请核对后判断';
    color='#92400E';
    desc=en?'The quantitative urine protein is below 0.5 g/d but the qualitative "proteinuria (≥0.5 g/d)" option is checked. Correct the entry before relying on the source classification.':'尿蛋白定量低于 0.5 g/d，但勾选了「蛋白尿(≥0.5g/d)」。请先核对并修正输入，再依据来源分类。';
  }else if(glomerularScore>=6 && glomerularScore>nonGlomerularScore+2){""", 'hold classification')

# 4) 缺项提示追加到明细
rep("""  html+='<div class="ref-card"><h4>'+(en?'Evaluation details':'评估明细')+'</h4><ul>';""",
"""  html+='<div class="ref-card"><h4>'+(en?'Evaluation details':'评估明细')+'</h4><ul>';
  if(!__morphMissing&&!__proteinConflict&&__missing.length){
    html+='<li style="color:var(--warning);">'+(en?'Incomplete assessment — missing: '+__missing.join(', ')+'; the classification is based on the items provided only.':'评估不完整——缺项：'+__missing.join('、')+'；分类仅基于已填项目。')+'</li>';
  }""", 'missing note')

# 5) 历史语言无关结果
rep("    rec[rk]=res;\n    rec.__tbScore=__hematuria_sourceScore(res);",
    "    rec[rk]=res;\n    rec.__result=res;\n    rec.__tbScore=__hematuria_sourceScore(res);", 'save __result')

rep("                    if(k===rk||k==='__tbScore') continue;",
    "                    if(k===rk||k==='__tbScore'||k==='__result') continue;", 'replay skip __result')

rep("            var r=it.d[rk];row.push(r==null?'':r);",
    "            var r=it.d[rk]; if(r==null) r=it.d['Result']; if(r==null) r=it.d['结果']; if(r==null) r=it.d.__result; row.push(r==null?'':r);",
    'render fallback result')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('HS280 done')
