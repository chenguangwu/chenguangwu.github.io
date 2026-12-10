# -*- coding: utf-8 -*-
"""第263批：冠脉钙化 2 卡（介绍文案 / 随访语言与跨语言历史）。标记 CAC-B263"""
import io

HTML = 'tools/cardiology/coronary-calcium.html'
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


# ---- 卡1：介绍与使用场景不再暗示「计算 Agatston 积分」 ----
rep('<p>冠脉钙化积分(Agatston)解读器，根据CT钙化积分值及年龄性别百分位评估心血管风险并指导他汀治疗决策。</p>',
    '<p>冠脉钙化积分(Agatston)解读器，对已由 CT 软件测得的 Agatston 总积分按年龄、性别做分层解读与近似百分位提示；本页不逐血管计算原始积分，他汀方案与检查指征须由医生结合整体风险决定。</p>',
    '简介改为已测积分解读')
rep('<ul class="intro-scenes"><li>Agatston 积分计算</li><li>风险分层</li><li>他汀决策辅助</li></ul>',
    '<ul class="intro-scenes"><li>已测得积分的分层解读</li><li>风险沟通与随访提示</li><li>他汀讨论要点（由医生决定）</li></ul>',
    '使用场景改为解读')

# ---- 快照保存空值 + 版本标记 ----
rep("function __coronary_calciumSnap(){\n    var out={};",
    "function __coronary_calciumSnap(){\n    var out={__cacVer:2};",
    '快照版本标记')
rep("        var v=(t==='checkbox'||t==='radio')?(e.checked?(e.value||'1'):''):e.value;\n        if(v!==''&&v!=null) out[e.id]=v;",
    "        // 空值也保存：否则回放「积分/日期留空」的旧记录会沿用当前值\n        out[e.id]=(t==='checkbox'||t==='radio')?(e.checked?(e.value||'1'):''):String(e.value==null?'':e.value);",
    '快照保存空值')

# ---- 警示/守卫态不进历史 ----
rep("    if(/^(等待输入|请输入文本|Waiting for input|Please enter text)/.test(t)) return '';",
    "    if(/^(等待输入|请输入文本|Waiting for input|Please enter text)/.test(t)) return '';\n    if(/^[⚠❌]/.test(t)) return '';\n    try{ if(r.querySelector('.tb-guard')) return ''; }catch(e){}",
    '守卫/警示态不入历史')

# ---- 历史键与语言解耦 + 表头并集 + 去结论列/趋势 ----
rep("        var arr=TBKit.history.list().slice(0,10);\n"
    "        var head=[en?'Time':'时间'].concat(keys).concat([en?'Verdict':'结论',rk]);\n"
    "        var rows=arr.map(function(it){\n"
    "            var row=[__coronary_calciumTime(it.t)];\n"
    "            for(var i=0;i<keys.length;i++){var v=it.d[keys[i]];row.push(v==null?'':v);}\n"
    "            var sc=parseFloat(it.d.__tbScore);\n"
    "            row.push(isFinite(sc)?(sc>=1?(en?'Pass':'通过'):(en?'Fail':'未通过')):'-');\n"
    "            var r=it.d[rk];row.push(r==null?'':r);\n"
    "            return row;\n"
    "        });",
    "        var arr=TBKit.history.list().slice(0,10);\n"
    "        var __rk=function(d){ if(d==null) return ''; if(d.__result!=null) return d.__result; if(d['结果']!=null) return d['结果']; if(d['Result']!=null) return d['Result']; return ''; };\n"
    "        var cols=[]; var __seen={};\n"
    "        function __pushCol(k){ if(k==='__tbScore'||k==='__cacVer'||k==='__result'||k==='结果'||k==='Result'||__seen[k]) return; __seen[k]=1; cols.push(k); }\n"
    "        keys.forEach(__pushCol);\n"
    "        arr.forEach(function(it){ Object.keys(it.d||{}).forEach(__pushCol); });\n"
    "        var missTxt=en?'— (not recorded)':'—（未记录）';\n"
    "        var head=[en?'Time':'时间'].concat(cols).concat([en?'Result':'结果']);\n"
    "        var rows=arr.map(function(it){\n"
    "            var row=[__coronary_calciumTime(it.t)];\n"
    "            for(var i=0;i<cols.length;i++){var v=(it.d||{})[cols[i]];row.push(v==null?missTxt:(v===''?missTxt:v));}\n"
    "            var rr=__rk(it.d);row.push(rr===''?missTxt:rr);\n"
    "            return row;\n"
    "        });",
    '历史表并集与语言无关结果列')

rep("        var nums=[],labels=[];\n"
    "        for(var j=arr.length-1;j>=0;j--){\n"
    "            var v=parseFloat(arr[j].d.__tbScore);\n"
    "            if(isFinite(v)){nums.push(v);labels.push(__coronary_calciumTime(arr[j].t));}\n"
    "        }\n"
    "        if(nums.length>=2){\n"
    "            TBKit.chart.line('#coronary_calciumChart',{labels:labels,series:[{name:en?'Validity trend':'有效性趋势',data:nums}]});\n"
    "        }",
    "        try{ var __cd=document.querySelector('#coronary_calciumChart'); if(__cd) __cd.innerHTML=''; }catch(e){}",
    '去有效性趋势')

# ---- 回放：清空未记录数字 + 跳过语言相关结果键 ----
rep("                for(var k in rec){\n"
    "                    if(k===rk||k==='__tbScore') continue;",
    "                var __nums=document.querySelectorAll('input[type=number]');\n"
    "                for(var __ni=0;__ni<__nums.length;__ni++){ if(!Object.prototype.hasOwnProperty.call(rec,__nums[__ni].id)) __nums[__ni].value=''; }\n"
    "                for(var k in rec){\n"
    "                    if(k===rk||k==='__tbScore'||k==='__cacVer'||k==='__result'||k==='结果'||k==='Result') continue;",
    '回放清空未记录数值')

# ---- Extras：语言无关键 + 兼容旧记录 ----
rep("    var snap=__coronary_calciumSnap();\n"
    "    var keys=Object.keys(snap);\n"
    "    if(!keys.length) return;\n"
    "    var res=__coronary_calciumResText();\n"
    "    if(!res) return;\n"
    "    var en=TBKit.util.isEn();\n"
    "    var rk=en?'Result':'结果';",
    "    var snap=__coronary_calciumSnap();\n"
    "    var keys=Object.keys(snap).filter(function(k){return k!=='__cacVer';});\n"
    "    if(!keys.length) return;\n"
    "    var res=__coronary_calciumResText();\n"
    "    if(!res) return;\n"
    "    var en=TBKit.util.isEn();\n"
    "    var rk='__result';",
    '历史写入语言无关键')

rep("        if(same&&String(last[rk])===String(res)) return;",
    "        var __lastRes=(last&&(last.__result!=null?last.__result:(last['结果']!=null?last['结果']:last['Result'])))||'';\n"
    "        if(same&&String(__lastRes)===String(res)) return;",
    '去重兼容旧结果键')

# ---- 导出兜底渲染用统一键 ----
rep("            __coronary_calciumRender(keys,en?'Result':'结果',en);",
    "            __coronary_calciumRender(keys,'__result',en);",
    '导出兜底统一键')

# ---- 语言切换重绘 ----
rep("function __coronary_calciumBoot(){ try{ __coronary_calciumPresets(); }catch(e){} }",
    "window.addEventListener('toolbox:langchange', function(){ try{ calc(); }catch(e){} });\n"
    "function __coronary_calciumBoot(){ try{ __coronary_calciumPresets(); }catch(e){} }",
    '语言切换重绘')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('CAC-B263 done')
