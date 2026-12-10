# -*- coding: utf-8 -*-
"""第278批 blood-routine-reference
- 未知单位（如 kg）进入待确认，不再按无单位数值判读
- 历史回放：保存稳定指标键 __metricKey；恢复后重跑批量判读（或清空），并同步脏标记
- SEO 描述去掉“录入年龄性别”，改为按人群分组
- 英文分组名边界精确化
标记 BR278
"""
import io

p = 'tools/clinical-lab/blood-routine-reference.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)

# 1) 未知单位识别
rep("function __brPickUnit(kind,norm){",
"""function __brStrayUnit(norm,itemName){
  var s=' '+String(norm).toLowerCase()+' ';
  String(itemName||'').split(/\\s+/).forEach(function(t){ if(t) s=s.split(t.toLowerCase()).join(' '); });
  s=s.replace(/(?:x)?10(?:\\^|x|e)?[0-9]+\\s*\\/?\\s*l/g,' ')
     .replace(/mg\\/dl|mg\\/l|mmol\\/l|umol\\/l|μmol\\/l|mol\\/l|g\\/dl|g\\/l|l\\/l|fl|pg|%/g,' ')
     .replace(/\\/l/g,' ')
     .replace(/[^a-z]+/g,' ');
  var m=s.match(/[a-z]{1,6}/);
  return m?m[0]:'';
}
function __brPickUnit(kind,norm){""", 'stray unit helper')

rep("    var kind=__brKindOf(best.n),unit=__brPickUnit(kind,norm);",
"""    var kind=__brKindOf(best.n),unit=__brPickUnit(kind,norm);
    if(!unit.unknown&&!unit.mismatch&&!unit.label){
      var __stray=__brStrayUnit(norm,best.n);
      if(__stray) unit={unknown:__stray};
    }""", 'stray unit apply')

# 2) 快照保存稳定指标键
rep("var ms=document.getElementById('metricSel'); if(ms&&ms.selectedIndex>=0) out['__metric']=ms.options[ms.selectedIndex].text;",
    "var ms=document.getElementById('metricSel'); if(ms&&ms.selectedIndex>=0){out['__metric']=ms.options[ms.selectedIndex].text;out['__metricKey']=ms.options[ms.selectedIndex].value;}", 'snap metric key')

rep("""                if(rec['__metric']){
                    var ms=document.getElementById('metricSel');
                    for(var mi=0;mi<ms.options.length;mi++){ if(ms.options[mi].text===rec['__metric']){ms.selectedIndex=mi;break;} }
                }
                renderTable();""",
"""                if(rec['__metricKey']||rec['__metric']){
                    var ms=document.getElementById('metricSel');
                    var __hit=false;
                    for(var mi=0;mi<ms.options.length;mi++){
                        if(rec['__metricKey']!=null&&String(ms.options[mi].value)===String(rec['__metricKey'])){ms.selectedIndex=mi;__hit=true;break;}
                    }
                    if(!__hit&&rec['__metric']){
                        for(var mj=0;mj<ms.options.length;mj++){ if(ms.options[mj].text===rec['__metric']){ms.selectedIndex=mj;break;} }
                    }
                }
                renderTable();
                // 回放后批量结果必须与恢复的报告文本一致：有报告则重跑，无报告则清空并复位脏标记
                var __rt=document.getElementById('reportText');
                var __ba=document.getElementById('batchArea');
                if(__rt&&String(__rt.value||'').trim()){
                    try{ __brBatch(); }catch(e3){ if(__ba) __ba.innerHTML=''; __brDirty=true; }
                }else if(__ba){ __ba.innerHTML=''; __brDirty=false; }""", 'replay batch sync')

# 3) SEO 描述
s = s.replace("支持多人群分组。儿童与成人 Hb 参考不同，录入年龄性别后按对应区间判定贫血。",
              "支持多人群分组。儿童与成人 Hb 参考不同，按人群分组选用对应区间判定贫血。")
print('ok meta desc')

# 4) 英文分组边界
rep("'child':'Child (1-12y)','infant':'Infant (1-12mo)'", "'child':'Child (1–<12y)','infant':'Infant (29d–<12mo)'", 'group en bounds')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('BR278 done')
