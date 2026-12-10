# -*- coding: utf-8 -*-
"""第258批：简易呼吸器（bag-valve-mask）5 卡幂等补丁。

用法：python scripts/apply_bvm_batch258.py
标记：BVM-B258（重复运行不产生第二次写入）
"""
import io
import json
import sys

HTML = 'tools/clinical-nursing/bag-valve-mask.html'
DEEP = 'i18n/tools/content_deepdive.json'


def rep(s, old, new, tag):
    if new in s:
        print('skip(already):', tag)
        return s
    if old not in s:
        raise SystemExit('MISS: ' + tag)
    print('patch:', tag)
    return s.replace(old, new, 1)


s = io.open(HTML, encoding='utf-8').read()

# --- 卡1：声明式预设（无回调）换成显式宿主，由 __bag_valve_maskPresets 带场景回调渲染 ---
old_preset_start = s.find('<div data-tb="preset" data-tb-presets=')
if old_preset_start != -1:
    old_preset_end = s.find('</div>', old_preset_start) + len('</div>')
    s = s[:old_preset_start] + '<div id="bag_valve_maskPresets" style="margin:8px 0;"></div>' + s[old_preset_end:]
    print('patch: 声明式预设 -> 显式宿主 #bag_valve_maskPresets')
else:
    print('skip(already): 声明式预设已移除')

# --- 卡1/2：CPR 预设补 cprMode，避免预设后仍停留在 30:2 模式 ---
s = rep(s,
        "values:{ageGroup:'adult', bagSize:'adult', scenario:'cpr'}}",
        "values:{ageGroup:'adult', bagSize:'adult', scenario:'cpr', cprMode:'advanced'}}",
        'preset adult cprMode')
s = rep(s,
        '"values":{"ageGroup":"child","bagSize":"child","scenario":"cpr"}}',
        '"values":{"ageGroup":"child","bagSize":"child","scenario":"cpr","cprMode":"advanced"}}',
        'preset child cprMode')
s = rep(s,
        '"values":{"ageGroup":"infant","bagSize":"infant","scenario":"cpr"}}',
        '"values":{"ageGroup":"infant","bagSize":"infant","scenario":"cpr","cprMode":"advanced"}}',
        'preset infant cprMode')

# --- 卡2：比例/模式文案按语言生成 ---
s = rep(s,
        "    ratio:noAdv?'30:2（未建立高级气道）':(currentScenario==='cpr'?'连续通气（不计算 30:2）':cfg.ratio),",
        "    ratio:noAdv?'30:2（未建立高级气道）':(currentScenario==='cpr'?'连续通气（不计算 30:2）':cfg.ratio),\n"
        "    ratioEn:noAdv?'30:2 (no advanced airway)':(currentScenario==='cpr'?'Continuous ventilation (no 30:2)':cfg.ratio),",
        'ratioEn 字段')

# 复制结果英文分支用英文比例
s = rep(s,
        "Compression-ventilation ratio: '+a.ratio+",
        "Compression-ventilation ratio: '+(a.ratioEn||a.ratio)+",
        'copyResult 英文比例')

# 历史结果文本英文分支
s = rep(s,
        "ratio '+a.ratio+'; bag/age '",
        "ratio '+(a.ratioEn||a.ratio)+'; bag/age '",
        '__bag_valve_maskResText 英文比例')

# __EMR_SUM 带英文比例
s = rep(s,
        "ratio:a.ratio,desc:a.desc};",
        "ratio:a.ratio,ratioEn:a.ratioEn,desc:a.desc};",
        '__EMR_SUM.ratioEn')

# --- 卡3：护理摘要场景名按实际气道状态生成 ---
s = rep(s,
        "  var scz={cpr:'心肺复苏（CPR，按高级气道建立后口径）',rescue:'急救通气',transport:'转运通气',apnea:'呼吸暂停'};\n"
        "  var sce={cpr:'cardiac arrest (CPR, assumes an advanced airway)',rescue:'rescue ventilation',transport:'transport ventilation',apnea:'apnoea'};",
        "  var cprNoAdv=(s.mode==='none');\n"
        "  var scz={cpr:(cprNoAdv?'心肺复苏（CPR，未建立高级气道，30:2 按压通气）':'心肺复苏（CPR，已建立高级气道，连续通气）'),rescue:'急救通气',transport:'转运通气',apnea:'呼吸暂停'};\n"
        "  var sce={cpr:(cprNoAdv?'cardiac arrest (CPR, no advanced airway; 30:2 compressions-ventilations)':'cardiac arrest (CPR, advanced airway in place; continuous ventilation)'),rescue:'rescue ventilation',transport:'transport ventilation',apnea:'apnoea'};\n"
        "  var ageEn={adult:'an adult',child:'a child',infant:'an infant'}[s.age]||s.age;",
        '护理摘要场景名按气道状态')

# 英文提示里的年龄改为英文措辞
s = rep(s,
        "he='CPR ventilation with an advanced airway: for '+s.age+', '",
        "he='CPR ventilation with an advanced airway: for '+ageEn+', '",
        '英文提示年龄(CPR)')
s = rep(s,
        "he='Rescue ventilation: for '+s.age+', '",
        "he='Rescue ventilation: for '+ageEn+', '",
        '英文提示年龄(rescue)')
s = rep(s,
        "he='Transport ventilation: for '+s.age+', '",
        "he='Transport ventilation: for '+ageEn+', '",
        '英文提示年龄(transport)')
s = rep(s,
        "he='Apnoea ventilation: for '+s.age+', '",
        "he='Apnoea ventilation: for '+ageEn+', '",
        '英文提示年龄(apnea)')

# 英文结果行用英文比例
s = rep(s,
        "compression-ventilation ratio '+s.ratio+', bag '",
        "'compression-ventilation ratio '+(s.ratioEn||s.ratio)+', bag '",
        '护理摘要英文比例')

# --- 卡4：旧记录缺场景时明确提示并要求确认 ---
s = rep(s,
        '    <div id="bag_valve_maskHist"></div>',
        '    <div id="bag_valve_maskHist"></div>\n'
        '    <div class="tip-box tip-warn" id="bagSceneWarn" style="display:none;margin-top:8px;"></div>',
        '历史缺场景提示容器')

s = rep(s,
        "                if(d.__scenario){\n"
        "                    currentScenario=d.__scenario;",
        "                if(d.__scenario){\n"
        "                    window.__bagSceneUnconfirmed=false;\n"
        "                    var __sw0=document.getElementById('bagSceneWarn'); if(__sw0){__sw0.textContent='';__sw0.style.display='none';}\n"
        "                    currentScenario=d.__scenario;",
        '回放清缺失标记')

s = rep(s,
        "                for(var k in d){\n"
        "                    if(k==='__scenario'||k==='__tbEmpty') continue;",
        "                if(!d.__scenario){\n"
        "                    window.__bagSceneUnconfirmed=true;\n"
        "                    var __sw=document.getElementById('bagSceneWarn');\n"
        "                    if(__sw){\n"
        "                        var __scnT={cpr:'CPR心肺复苏',rescue:'急救通气',transport:'转运通气',apnea:'呼吸暂停'}[currentScenario]||currentScenario;\n"
        "                        __sw.textContent=__emrEn()\n"
        "                            ?('This saved record has no ventilation scene (older version); it was recalculated with the current scene \"'+__scnT+'\". Confirm the scene before citing the result.')\n"
        "                            :('该历史记录未保存通气场景（旧版本记录），已按当前场景「'+__scnT+'」重算；引用该结果前请先确认场景。');\n"
        "                        __sw.style.display='';\n"
        "                    }\n"
        "                }\n"
        "                for(var k in d){\n"
        "                    if(k==='__scenario'||k==='__tbEmpty') continue;",
        '回放缺场景提示')

# 未确认场景前不写历史
s = rep(s,
        "    if (__bag_valve_mask_skip) return;",
        "    if (__bag_valve_mask_skip) return;\n"
        "    if (window.__bagSceneUnconfirmed) return;",
        '未确认场景不记账')

# 手动切场景即视为已确认
s = rep(s,
        "function selectScenario(scenario, btn){\n"
        "  currentScenario = scenario;",
        "function selectScenario(scenario, btn){\n"
        "  currentScenario = scenario;\n"
        "  window.__bagSceneUnconfirmed=false;\n"
        "  var __swc=document.getElementById('bagSceneWarn'); if(__swc){__swc.textContent='';__swc.style.display='none';}",
        'selectScenario 清缺失标记')

# 复制时带未确认提示
s = rep(s,
        "  ToolBox.copyText(text, i18nText('msg628'));",
        "  if(window.__bagSceneUnconfirmed){ text += (en?'\\nNote: this result comes from a saved record without a ventilation scene; confirm the scene before use.':'\\n注意：当前结果来自缺少通气场景的旧记录回放，确认场景前不得引用。'); }\n"
        "  ToolBox.copyText(text, i18nText('msg628'));",
        '复制未确认提示')

# --- 卡2：英文说明补未建立高级气道口径 ---
s = rep(s,
        "    '呼吸暂停患者：10-12次/分':'Apnea: 10–12 breaths/min'",
        "    '呼吸暂停患者：10-12次/分':'Apnea: 10–12 breaths/min',\n"
        "    '未建立高级气道：按压 30 次后给予 2 次通气；本页不提供连续通气节拍':'No advanced airway: give 2 breaths after every 30 compressions; this page does not provide a continuous ventilation rhythm in this mode.'",
        '__bagDescEn 未建气道')

# --- 卡5：文案矛盾（按压与通气同时进行） ---
s = rep(s,
        '注意：避免过度通气！过度通气会导致胸内压升高、回心血量减少、心输出量下降。CPR时按压与通气不可同时进行。',
        '注意：避免过度通气！过度通气会导致胸内压升高、回心血量减少、心输出量下降。CPR 中「30:2 按压通气周期」与「高级气道建立后的连续通气」互斥，不可同时按两种模式执行；按压间歇送气是 30:2 周期的一部分，不等同于同时进行。',
        '按压通气互斥文案')

io.open(HTML, 'w', encoding='utf-8', newline='').write(s)

# --- 卡5：深度解析算例改为按气道状态表述 ---
d = json.load(io.open(DEEP, encoding='utf-8'))
key = 'clinical-nursing/bag-valve-mask'
node = d.get(key)
if node and node.get('examples'):
    body = node['examples'][0].get('body', '')
    want = ('输入患者类别=成人、CPR 气道状态=已建立高级气道，工具给出连续通气 10 次/分（每 6 秒 1 次）、'
            '每次挤压约 1 秒；若改选未建立高级气道，则只提示 30:2 按压通气周期，不提供连续通气节拍。'
            '两种模式互斥，不得同时执行。')
    if body != want:
        node['examples'][0]['body'] = want
        out = json.dumps(d, ensure_ascii=False, indent=1).replace('\n', '\r\n')
        with io.open(DEEP, 'w', encoding='utf-8', newline='') as f:
            f.write(out)
        print('patch: 深度解析算例按气道状态')
    else:
        print('skip(already): 深度解析算例')
else:
    raise SystemExit('MISS: deepdive node')

print('BVM-B258 done')
