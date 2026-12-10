# -*- coding: utf-8 -*-
"""第262批：MDA5 抗体页 3 卡幂等补丁（完整快照/非法态不入历史/英文重绘/历史表收敛）。

用法：python scripts/apply_mda5_batch262.py
标记：MDA5-B262
"""
import io

HTML = 'tools/rheumatology/mda5-antibody.html'


def rep(s, old, new, tag):
    if new in s:
        print('skip(already):', tag)
        return s
    if old not in s:
        raise SystemExit('MISS: ' + tag)
    print('patch:', tag)
    return s.replace(old, new, 1)


s = io.open(HTML, encoding='utf-8').read()

# ---- 卡1/2：快照保存空值（完整状态），回放时清空旧记录未覆盖的输入 ----
s = rep(s,
        "function __mda5_antibodySnap(){\n"
        "    var out={};\n"
        "    var els=document.querySelectorAll('input[id],select[id],textarea[id]');\n"
        "    for(var i=0;i<els.length;i++){\n"
        "        var e=els[i];\n"
        "        var t=(e.type||'').toLowerCase();\n"
        "        if(t==='button'||t==='submit'||t==='hidden') continue;\n"
        "        var v=(t==='checkbox'||t==='radio')?(e.checked?'1':'0'):e.value;\n"
        "        if(v!==''&&v!=null) out[e.id]=v;\n"
        "    }\n"
        "    return out;\n"
        "}",
        "function __mda5_antibodySnap(){\n"
        "    var out={__mda5Ver:2};\n"
        "    var els=document.querySelectorAll('input[id],select[id],textarea[id]');\n"
        "    for(var i=0;i<els.length;i++){\n"
        "        var e=els[i];\n"
        "        var t=(e.type||'').toLowerCase();\n"
        "        if(t==='button'||t==='submit'||t==='hidden') continue;\n"
        "        // 空值也要保存：否则回放「CK 留空」的旧记录会沿用当前 CK，产生错误判读\n"
        "        out[e.id]=(t==='checkbox'||t==='radio')?(e.checked?'1':'0'):String(e.value==null?'':e.value);\n"
        "    }\n"
        "    return out;\n"
        "}",
        '完整快照')


s = rep(s,
        "                for(var k in rec){\n"
        "                    if(k===rk||k==='__tbScore') continue;\n"
        "                    var e=document.getElementById(k);\n"
        "                    if(!e) continue;\n"
        "                    var t=(e.type||'').toLowerCase();\n"
        "                    if(t==='checkbox'||t==='radio'){e.checked=(String(e.value)===String(rec[k])||rec[k]==='1'||rec[k]===true);}\n"
        "                    else{e.value=rec[k];}\n"
        "                }",
        "                // 旧稀疏记录：先把数字输入清空，再由记录逐项覆盖，避免沿用当前值\n"
        "                var __nums=document.querySelectorAll('input[type=number]');\n"
        "                for(var __ni=0;__ni<__nums.length;__ni++){ if(!Object.prototype.hasOwnProperty.call(rec,__nums[__ni].id)) __nums[__ni].value=''; }\n"
        "                for(var k in rec){\n"
        "                    if(k===rk||k==='__tbScore'||k==='__mda5Ver') continue;\n"
        "                    var e=document.getElementById(k);\n"
        "                    if(!e) continue;\n"
        "                    var t=(e.type||'').toLowerCase();\n"
        "                    if(t==='checkbox'||t==='radio'){e.checked=(String(e.value)===String(rec[k])||rec[k]==='1'||rec[k]===true);}\n"
        "                    else{e.value=rec[k];}\n"
        "                }",
        '回放清空未记录数值')

# ---- 卡1：警示/非法态结果不得进历史 ----
s = rep(s,
        "    if(/^(等待输入|请输入文本|Waiting for input|Please enter text)/.test(t)) return '';",
        "    if(/^(等待输入|请输入文本|Waiting for input|Please enter text)/.test(t)) return '';\n"
        "    if(/^[⚠❌]/.test(t)) return '';",
        '警示结果不入历史')

# ---- 历史表：并集表头、去结论列、去有效性趋势 ----
s = rep(s,
        "        var head=[en?'Time':'时间'].concat(keys).concat([en?'Verdict':'结论',rk]);\n"
        "        var rows=arr.map(function(it){\n"
        "            var row=[__mda5_antibodyTime(it.t)];\n"
        "            for(var i=0;i<keys.length;i++){var v=it.d[keys[i]];row.push(v==null?'':v);}\n"
        "            var sc=parseFloat(it.d.__tbScore);\n"
        "            row.push(isFinite(sc)?(sc>=1?(en?'Pass':'通过'):(en?'Fail':'未通过')):'-');\n"
        "            var r=it.d[rk];row.push(r==null?'':r);\n"
        "            return row;\n"
        "        });",
        "        var cols=[]; var __seen={};\n"
        "        function __pushCol(k){ if(k==='__tbScore'||k==='__mda5Ver'||k===rk||__seen[k]) return; __seen[k]=1; cols.push(k); }\n"
        "        keys.forEach(__pushCol);\n"
        "        arr.forEach(function(it){ Object.keys(it.d||{}).forEach(__pushCol); });\n"
        "        var missTxt=en?'— (not recorded)':'—（未记录）';\n"
        "        var head=[en?'Time':'时间'].concat(cols).concat([rk]);\n"
        "        var rows=arr.map(function(it){\n"
        "            var row=[__mda5_antibodyTime(it.t)];\n"
        "            for(var i=0;i<cols.length;i++){var v=(it.d||{})[cols[i]];row.push(v==null?missTxt:(v===''?missTxt:v));}\n"
        "            var r=it.d[rk];row.push(r==null?'':r);\n"
        "            return row;\n"
        "        });",
        '历史表并集与去结论列')

s = rep(s,
        "        var nums=[],labels=[];\n"
        "        for(var j=arr.length-1;j>=0;j--){\n"
        "            var v=parseFloat(arr[j].d.__tbScore);\n"
        "            if(isFinite(v)){nums.push(v);labels.push(__mda5_antibodyTime(arr[j].t));}\n"
        "        }\n"
        "        if(nums.length>=2){\n"
        "            TBKit.chart.line('#mda5_antibodyChart',{labels:labels,series:[{name:en?'Validity trend':'有效性趋势',data:nums}]});\n"
        "        }",
        "        try{ var __cd=document.querySelector('#mda5_antibodyChart'); if(__cd) __cd.innerHTML=''; }catch(e){}",
        '去有效性趋势')

# 快照 keys 含 __mda5Ver，历史表与比较需排除
s = rep(s,
        "    var snap=__mda5_antibodySnap();\n"
        "    var keys=Object.keys(snap);",
        "    var snap=__mda5_antibodySnap();\n"
        "    var keys=Object.keys(snap).filter(function(k){return k!=='__mda5Ver';});",
        'keys 去版本键')

# ---- 卡3：语言切换后按当前输入重绘 ----
s = rep(s,
        "function __mda5_antibodyBoot(){ try{ __mda5_antibodyPresets(); }catch(e){} }",
        "window.addEventListener('toolbox:langchange', function(){ try{ calc(); }catch(e){} });\n"
        "function __mda5_antibodyBoot(){ try{ __mda5_antibodyPresets(); }catch(e){} }",
        '语言切换重绘')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('MDA5-B262 done')
