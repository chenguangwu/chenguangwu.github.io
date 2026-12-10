# -*- coding: utf-8 -*-
"""第283批 calc-angle-2
- 单次观测辅助图/标题不再显示 s=0.00″（两模式都标注样本不足）
- 格式/精度/次数下拉变更即清空辅助结果并使导出失效（输入签名比对）
- FAQ/JSON-LD/算例限差统一为经验式 6×仪器精度+6″（DJ2→18″，DJ6→42″），不再称 13″
标记 CA283
"""
import io

p = 'tools/surveying/calc-angle-2.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)

# 1) FAQ 与算例
rep('"text": "依仪器等级，DJ2 一般 2C 互差 ≤13″、半测回差 ≤9″，具体看规范。"',
    '"text": "本页按经验式给出 2C 互差参考限差 ≈ 6×仪器标称精度(″)+6″（DJ2 约 18″、DJ6 约 42″），仅供自查，不等于规范验收；正式控制测量须按项目规定的等级与 GB 50026-2020 执行。"', 'jsonld faq')
rep('<div class="dd-ex-body">盘左 120°00′10″、盘右 300°00′20″ → 2C=120°00′10″−(300°00′20″−180°)=120°00′10″−120°00′20″=−10″，限差 ±13″（DJ2）合格。</div>',
    '<div class="dd-ex-body">盘左 120°00′10″、盘右 300°00′20″ → 2C=120°00′10″−(300°00′20″−180°)=120°00′10″−120°00′20″=−10″，本页经验参考限差 ±18″（DJ2，6×2″+6″）→ 参考合格（非规范验收）。</div>', 'example')
rep('<dt>限差多少？</dt><dd>依仪器等级，DJ2 一般 2C 互差 ≤13″、半测回差 ≤9″，具体看规范。</dd>',
    '<dt>限差多少？</dt><dd>本页不绑定具体规范：2C 互差参考限差取 6×仪器标称精度(″)+6″（DJ2 约 18″、DJ6 约 42″），仅作自查提示；正式验收按项目等级与 GB 50026-2020 执行。</dd>', 'visible faq')
rep('// 限差：方向法 2C互差一般为 仪器精度×... 经验取 2C互差限差 = prec*8 秒（DJ6约18"，DJ2约13"）这里用 prec 相关',
    '// 限差：方向法 2C 互差经验参考限差 = 6×仪器标称精度(″)+6″（DJ2→18″、DJ6→42″），非规范验收', 'comment')

# 2) 输入签名与失效
rep("var __caExtrasMode=null;",
"""var __caExtrasMode=null, __caExtrasSig='';
function __caSig(){
  function v(id){var e=document.getElementById(id);return e?String(e.value||''):'';}
  return [__caActive(),v('dirData'),v('fmtDir'),v('precDir'),v('repData'),v('fmtRep'),v('precRep'),v('repN')].join('|');
}
function __caInvalidate(){
  __caClearExtras();
  var __en=(typeof TBKit!=='undefined'&&TBKit.util&&TBKit.util.isEn)?TBKit.util.isEn():false;
  var msg='<p style="color:var(--text-muted);text-align:center;">'+(__en?'Inputs or format changed. Recalculate before viewing or exporting results.':'参数或格式已修改，请重新计算后再查看或导出结果。')+'</p>';
  ['dirRes','repRes'].forEach(function(id){var e=document.getElementById(id);if(e)e.innerHTML=msg;});
}""", 'sig helpers')

rep("""function __caExport(){
  if(typeof TBKit==='undefined')return;
  if(__caExtrasMode===null){
    var __en=(typeof TBKit!=='undefined'&&TBKit.util.isEn());
    ToolBox.showToast(__en?'No valid result for the current mode to export.':'当前模式无有效结果，无法导出。','warning');
    return;
  }""",
"""function __caExport(){
  if(typeof TBKit==='undefined')return;
  if(__caExtrasMode===null||__caSig()!==__caExtrasSig){
    var __en=(typeof TBKit!=='undefined'&&TBKit.util.isEn());
    ToolBox.showToast(__caExtrasMode===null?(__en?'No valid result for the current mode to export.':'当前模式无有效结果，无法导出。'):(__en?'Inputs changed; recalculate before exporting.':'输入已修改，请重新计算后再导出。'),'warning');
    return;
  }""", 'export guard')

# 3) 单次观测守卫
rep("""            title=__caL('Repetition residuals (n='+vals.length+', s='+sd.toFixed(2)+'″)','复测法各次残差（n='+vals.length+'，s='+sd.toFixed(2)+'″）');""",
"""            if(vals.length<2){
                title=__caL('Repetition residuals (n=1; sample SD not available with a single reading)','复测法各次残差（n=1：仅一次读数，样本标准差不可计算）');
            }else{
                title=__caL('Repetition residuals (n='+vals.length+', s='+sd.toFixed(2)+'″)','复测法各次残差（n='+vals.length+'，s='+sd.toFixed(2)+'″）');
            }""", 'rep title guard')

rep("""            title=__caL('2C discrepancy per set (s='+sdD.toFixed(2)+'″)','方向法各测回 2C 互差（s='+sdD.toFixed(2)+'″）');""",
"""            if(means.length<2){
                title=__caL('2C discrepancy per set (1 set; between-set SD not available)','方向法各测回 2C 互差（仅 1 测回：测回间标准差不可计算）');
            }else{
                title=__caL('2C discrepancy per set (s='+sdD.toFixed(2)+'″)','方向法各测回 2C 互差（s='+sdD.toFixed(2)+'″）');
            }""", 'dir title guard')

# 4) 记录签名
rep("            __caExtrasMode='dir';", "            __caExtrasMode='dir'; __caExtrasSig=__caSig();", 'set sig dir')
rep("        __caExtrasMode='rep';", "        __caExtrasMode='rep'; __caExtrasSig=__caSig();", 'set sig rep')

# 5) 下拉/次数变更监听
rep("""document.getElementById('dirData').addEventListener('input',function(){ __caClearExtras(); });""",
"""document.getElementById('dirData').addEventListener('input',function(){ __caClearExtras(); });""", 'noop dir')

rep("""document.getElementById('repData').addEventListener('input',function(){ __caClearExtras(); });
""",
"""document.getElementById('repData').addEventListener('input',function(){ __caClearExtras(); });
['fmtDir','fmtRep','precDir','precRep','repN'].forEach(function(id){var el=document.getElementById(id); if(el) el.addEventListener('change',function(){ __caInvalidate(); });});
""", 'change listeners')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('CA283 done')
