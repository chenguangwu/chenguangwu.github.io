# -*- coding: utf-8 -*-
"""第260批：免疫性血小板减少（itp-immune）导出与历史表 2 卡幂等补丁。

用法：python scripts/apply_itp_batch260.py
标记：ITP-B260
"""
import io

HTML = 'tools/rheumatology/itp-immune.html'


def rep(s, old, new, tag):
    if new in s:
        print('skip(already):', tag)
        return s
    if old not in s:
        raise SystemExit('MISS: ' + tag)
    print('patch:', tag)
    return s.replace(old, new, 1)


s = io.open(HTML, encoding='utf-8').read()

# --- 导出按钮拆分为「当前评估」与「历史记录」 ---
s = rep(s,
        '<button class="btn" type="button" onclick="__itp_immuneExport()">导出明细 CSV</button>',
        '<button class="btn" type="button" onclick="__itp_immuneExportCurrent()">导出当前评估 CSV</button>'
        '<button class="btn" type="button" onclick="__itp_immuneExport()">导出历史 CSV（最近 10 条）</button>',
        '导出按钮拆分')

# --- 历史表：稳定并集表头、去掉通过/未通过与有效性趋势 ---
s = rep(s,
        "        var arr=TBKit.history.list().slice(0,10);\n"
        "        var head=[en?'Time':'时间'].concat(keys).concat([en?'Verdict':'结论',rk]);\n"
        "        var rows=arr.map(function(it){\n"
        "            var row=[__itp_immuneTime(it.t)];\n"
        "            for(var i=0;i<keys.length;i++){var v=it.d[keys[i]];row.push(v==null?'':v);}\n"
        "            var sc=parseFloat(it.d.__tbScore);\n"
        "            row.push(isFinite(sc)?(sc>=1?(en?'Pass':'通过'):(en?'Fail':'未通过')):'-');\n"
        "            var r=it.d[rk];row.push(r==null?'':r);\n"
        "            return row;\n"
        "        });",
        "        var arr=TBKit.history.list().slice(0,10);\n"
        "        // 稳定表头：取全部记录字段的并集（含当前快照键），旧记录缺项标「未记录」，不再随当前输入改列\n"
        "        var cols=[]; var __seen={};\n"
        "        function __pushCol(k){ if(k==='__tbScore'||k===rk||__seen[k]) return; __seen[k]=1; cols.push(k); }\n"
        "        keys.forEach(__pushCol);\n"
        "        arr.forEach(function(it){ Object.keys(it.d||{}).forEach(__pushCol); });\n"
        "        var missTxt=en?'— (not recorded)':'—（未记录）';\n"
        "        var head=[en?'Time':'时间'].concat(cols).concat([rk]);\n"
        "        var rows=arr.map(function(it){\n"
        "            var row=[__itp_immuneTime(it.t)];\n"
        "            for(var i=0;i<cols.length;i++){var v=(it.d||{})[cols[i]];row.push(v==null?missTxt:v);}\n"
        "            var r=it.d[rk];row.push(r==null?'':r);\n"
        "            return row;\n"
        "        });",
        '历史表稳定表头+去结论列')

s = rep(s,
        "        var nums=[],labels=[];\n"
        "        for(var j=arr.length-1;j>=0;j--){\n"
        "            var v=parseFloat(arr[j].d.__tbScore);\n"
        "            if(isFinite(v)){nums.push(v);labels.push(__itp_immuneTime(arr[j].t));}\n"
        "        }\n"
        "        if(nums.length>=2){\n"
        "            TBKit.chart.line('#itp_immuneChart',{labels:labels,series:[{name:en?'Validity trend':'有效性趋势',data:nums}]});\n"
        "        }",
        "        // 不再渲染「有效性趋势」：0/1 通过标记不是临床指标，易被误读为疗效趋势\n"
        "        try{ var __cd=document.querySelector('#itp_immuneChart'); if(__cd) __cd.innerHTML=''; }catch(e){}",
        '移除有效性趋势图')

# --- 当前评估导出 + 历史导出（含防抖冲刷） ---
old_export = """function __itp_immuneExport(){
    if (typeof TBKit === 'undefined') return;
    try{
        var box=document.querySelector('#itp_immuneTable');
        if(!box||!box.querySelector('tr')){
            var snap=__itp_immuneSnap(); var keys=Object.keys(snap);
            var en=(TBKit.util&&TBKit.util.isEn())?true:false;
            __itp_immuneRender(keys,en?'Result':'结果',en);
        }
    }catch(e){}
    try { TBKit.util.exportTable('#itp_immuneTable','itp-immune.csv'); } catch(e){}
}"""
new_export = """function __itp_immuneFlush(){
    try{ __itp_immune_last=0; __itp_immuneExtras(); }catch(e){}
}
var __itp_immuneLabelMap={plt:{zh:'血小板计数 (×10⁹/L)',en:'Platelet count (×10⁹/L)'},duration:{zh:'病程',en:'Disease course'},age:{zh:'年龄组',en:'Age group'},activity:{zh:'活动状态',en:'Activity level'},paig:{zh:'血小板相关IgG(PAIgG)阳性',en:'PAIgG positive'},ana:{zh:'ANA阳性',en:'ANA positive'},antiphospholipid:{zh:'抗磷脂抗体阳性',en:'Antiphospholipid antibody positive'},hpinfection:{zh:'幽门螺杆菌(Hp)阳性',en:'H. pylori positive'},hiv:{zh:'HIV/HCV阳性',en:'HIV/HCV positive'},cns:{zh:'颅内出血',en:'Intracranial bleeding'},gi:{zh:'消化道出血',en:'GI bleeding'},mucosal:{zh:'黏膜出血',en:'Mucosal bleeding'},petechiae:{zh:'皮肤瘀点',en:'Petechiae'},menorrhagia:{zh:'月经过多',en:'Menorrhagia'}};
function __itp_immuneLabel(k,en){
    try{
        var l=document.querySelector('label[for="'+k+'"]');
        var t=l?(l.textContent||'').replace(/\\s+/g,' ').trim():'';
        if(t) return t.replace(/[：:]$/, '');
        var el=document.getElementById(k);
        if(el&&el.closest){ var p=el.closest('label'); if(p){ t=(p.textContent||'').replace(/\\s+/g,' ').trim(); if(t) return t.replace(/[：:]$/, ''); } }
    }catch(e){}
    var m=__itp_immuneLabelMap[k];
    return m?(en?m.en:m.zh):k;
}
function __itp_immuneExportCurrent(){
    // 当前评估导出：直接取当前输入 + 当前结果，不受 1 秒历史防抖影响，也不混入历史行
    if (typeof TBKit === 'undefined') return;
    try{
        var en=(TBKit.util&&TBKit.util.isEn())?true:false;
        var snap=__itp_immuneSnap();
        var res=__itp_immuneResText()||'';
        var esc=function(x){ return String(x==null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); };
        var rows=[];
        for(var k in snap){
            if(!Object.prototype.hasOwnProperty.call(snap,k)) continue;
            var raw=snap[k];
            var val=(raw==='1'||raw==='0')?(raw==='1'?(en?'Yes':'是'):(en?'No':'否')):raw;
            rows.push([__itp_immuneLabel(k,en),val]);
        }
        if(res) rows.push([en?'Result':'结果',res]);
        var box=document.getElementById('itp_currentTable');
        if(!box){ box=document.createElement('div'); box.id='itp_currentTable'; box.style.display='none'; document.body.appendChild(box); }
        var html='<table><thead><tr><th>'+(en?'Item':'项目')+'</th><th>'+(en?'Value':'值')+'</th></tr></thead><tbody>';
        for(var i=0;i<rows.length;i++){ html+='<tr><td>'+esc(rows[i][0])+'</td><td>'+esc(rows[i][1])+'</td></tr>'; }
        html+='</tbody></table>';
        box.innerHTML=html;
        TBKit.util.exportTable('#itp_currentTable','itp-immune-current.csv');
    }catch(e){}
}
function __itp_immuneExport(){
    if (typeof TBKit === 'undefined') return;
    try{
        __itp_immuneFlush();
        var snap=__itp_immuneSnap(); var keys=Object.keys(snap);
        var en=(TBKit.util&&TBKit.util.isEn())?true:false;
        __itp_immuneRender(keys,en?'Result':'结果',en);
    }catch(e){}
    try { TBKit.util.exportTable('#itp_immuneTable','itp-immune-history.csv'); } catch(e){}
}"""
s = rep(s, old_export, new_export, '当前/历史导出分离')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)
print('ITP-B260 done')
