# -*- coding: utf-8 -*-
"""第281批 AKI KDIGO 分期
- calc() 全量双语
- 新增尿量观察完整性勾选（uoComplete），未确认时尿量依据为条件性
- finalStage>0 且另一指标未评估时提示资料不完整、不能排除更重分期
- 预设显式清空所有字段；FAQ 354→353.6 并去掉未采集的儿童条件
- 英文标题/简介占位修正
标记 AKI281
"""
import io

p = 'tools/nephrology/jixingshensunshang-kdigo-fenqi.html'
s = io.open(p, encoding='utf-8').read()

def rep(a, b, tag):
    global s
    if b in s:
        print('skip', tag); return
    if a not in s:
        raise SystemExit('MISS ' + tag)
    s = s.replace(a, b, 1); print('ok', tag)

# 1) 观察完整性勾选
rep("""      <div>
        <label for="uo24">近 24 小时尿量 (mL)</label>""",
"""      <div>
        <label><input type="checkbox" id="uoComplete" onchange="calc()"> 已确认尿量观察连续完整（无漏记、时段不重叠）</label>
      </div>
      <div>
        <label for="uo24">近 24 小时尿量 (mL)</label>""", 'uoComplete checkbox')

# 2) 英文占位
rep('<meta name="title-en" content="Jixingshensunshang Kdigo Fenqi">', '<meta name="title-en" content="Acute Kidney Injury (KDIGO Staging)">', 'title-en')
rep('<h2 data-zh="🏠 急性肾损伤（KDIGO 分期）">Jixingshensunshang Kdigo Fenqi</h2>', '<h2 data-zh="🏠 急性肾损伤（KDIGO 分期）">Acute Kidney Injury (KDIGO Staging)</h2>', 'h2 en')
rep('data-zh="依据 KDIGO 标准，通过血肌酐变化倍数与尿量评估急性肾损伤分期（1/2/3 期）。">Jixingshensunsha',
    'data-zh="依据 KDIGO 标准，通过血肌酐变化倍数与尿量评估急性肾损伤分期（1/2/3 期）。">Stage acute kidney injury (1/2/3) by KDIGO from serum creatinine change and urine output.', 'intro en')

# 3) FAQ
rep('<dd>比值≥3.0 或升高≥354µmol/L 或 RRT 或&lt;18 且急性降 50%→3 期。</dd>',
    '<dd>血肌酐升至基线 ≥3.0 倍，或血肌酐 ≥353.6 μmol/L，或本次 AKI 新启动 RRT → 3 期；本页未采集儿童 eGFR 快速下降条件。</dd>', 'faq 3 stage')
rep('<dd>比值≥3.0 或升高≥354µmol/L 或 RRT 或&lt;18 且急性降 50%→3 期。</dd>',
    '<dd>血肌酐升至基线 ≥3.0 倍，或血肌酐 ≥353.6 μmol/L，或本次 AKI 新启动 RRT → 3 期；本页未采集儿童 eGFR 快速下降条件。</dd>', 'faq 3 stage jsonld')
rep('"text": "比值≥3.0 或升高≥354µmol/L 或 RRT 或<18 且急性降 50%→3 期。"',
    '"text": "血肌酐升至基线 ≥3.0 倍，或血肌酐 ≥353.6 μmol/L，或本次 AKI 新启动 RRT → 3 期；本页未采集儿童 eGFR 快速下降条件。"', 'jsonld faq')

# 4) 预设：显式清空所有字段
rep("""    TBKit.preset.bar('#jixingshensunshang_kdigo_fenqiPresets',[{label:'默认参数',labelEn:'Default',values:{'baseline':'80', 'current':'180', 'weight':'70', 'rrt':'no'}},
  {"label":"AKI 1 期","labelEn":"AKI stage 1","values":{"baseline":80,"current":130,"weight":70,"hours":"24","rrt":"no"}},
  {"label":"AKI 2 期","labelEn":"AKI stage 2","values":{"baseline":80,"current":200,"weight":70,"hours":"24","rrt":"no"}},
  {"label":"AKI 3 期 无尿需 RRT","labelEn":"AKI stage 3 anuria on RRT","values":{"baseline":80,"current":400,"weight":70,"uo6":0,"uo12":5,"uo24":10,"rrt":"yes"}}],function(){ calc(); });""",
"""    function __blank(){return {'baseline':'','current':'','weight':'','hours':'','uo6':'','uo12':'','uo24':'','rrt':'','uoComplete':false};}
    function __pv(o){var b=__blank(); for(var k in o) b[k]=o[k]; return b;}
    TBKit.preset.bar('#jixingshensunshang_kdigo_fenqiPresets',[
      {label:'默认参数',labelEn:'Default',values:__pv({'baseline':'80','current':'180','weight':'70','rrt':'no'})},
      {label:'AKI 1 期',labelEn:'AKI stage 1',values:__pv({'baseline':80,'current':130,'weight':70,'hours':'24','rrt':'no'})},
      {label:'AKI 2 期',labelEn:'AKI stage 2',values:__pv({'baseline':80,'current':200,'weight':70,'hours':'24','rrt':'no'})},
      {label:'AKI 3 期 无尿需 RRT',labelEn:'AKI stage 3 anuria on RRT',values:__pv({'baseline':80,'current':400,'weight':70,'uo6':0,'uo12':0,'uo24':10,'rrt':'yes','uoComplete':true})}
    ],function(){ calc(); });""", 'presets')

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('AKI281 part1 done')
