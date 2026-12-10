#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "chinese-cook/cutting-sizes",
  "inputs": {
    "cut": "ding"
  },
  "expect": [
    "参考尺寸： 6-8 mm",
    "形状特征： 立方小粒"
  ],
  "ref": "独立复算：切法「丁」⇒ 参考尺寸 6–8 mm、形状 立方小粒；页面已从“标准尺寸”改为经验参考，不再暗示统一国标。⚠ 原 expect 'ding' 为切法选择值回显（零判别力）；默认切法为其他刀法，输出条目不同 ⇒ 无逃生（已双态实测）。"
},
{
  "slug": "chinese-cook/estimate-16",
  "inputs": {
    "v1": "150",
    "v2": "20"
  },
  "expect": [
    "30.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "chinese-cook/ingredient-substitute",
  "inputs": {
    "search": "zzzqx"
  },
  "expect": [
    "的替代方案，请尝试其他关键词或查看下方速查表"
  ],
  "ref": "关键词过滤型：inputs 写 search=zzzqx ⇒ oninput=doSearch() ⇒ matched.length===0 ⇒ result 区渲染「未找到\"zzzqx\"的替代方案，请尝试其他关键词或查看下方速查表。」。锚点避开内层引号（防 extractCases 转义歧义）。默认态 kw 空 ⇒ showAll() 全量 14 条、blob 无该串（已双态核验）。"
},
{
  "slug": "chinese-cook/oil-temp",
  "inputs": {
    "temp": "5"
  },
  "expect": [
    "筷子周围气泡较多有声响"
  ],
  "ref": "auto-restore"
},
{
  "slug": "chinese-cook/sauce-ratio",
  "inputs": {
    "spoons": "5"
  },
  "expect": [
    "15.00"
  ],
  "ref": "auto-restore"
},
{
  "slug": "chinese-cook/wok-heat",
  "clicks": ["window.__rows=null;window.TBKit=Object.assign(window.TBKit||{},{util:{isEn:function(){return false},exportCsv:function(f,r){window.__rows=r;}}});document.getElementById('heat').value='wang';__wok_heatExport();var r=window.__rows||[];document.getElementById('__tbProbe').textContent=(r.length===8?'W1':'W0')+((r[0]&&String(r[0][1]).indexOf('旺火')>=0)?'W2':'W0')+((r[6]&&String(r[6][1]).length>0)?'W3':'W0')"],
  "expect": ["W1W2W3"],
  "ref": "炒锅火候导出（p4j）：导出内容改为当前选中火候的完整八行档案（火候/燃气灶/电热源/温度/适用烹饪/代表菜品/特征/注意），不再导出与当前选择无关的历史表格。"
},
{
  "slug": "chinese-cook/wok-heat",
  "inputs": {
    "heat": "wang"
  },
  "expect": [
    "火力猛、升温快"
  ],
  "ref": "火候详情卡按 HEATS[heat] 渲染：注入 wang（旺火）⇒ 代表菜品「爆炒腰花、清炒时蔬」、火焰「高出锅底，色白亮」、温度「高温」。原注入 zhong 与页面默认 selected 相同 ⇒ 零判别力；且原锚「爆炒腰花、清炒时蔬」虽在旺火面板命中，但页面顶部四火候对照表静态含该词 ⇒ 撞默认态。改锚旺火面板专属特征说明「火力猛、升温快」（中火面板为「火力适中，均匀受热便于上色」，默认态不含）。"
}
,
{
  "slug": "chinese-cook/estimate-16",
  "inputs": {"v1": "", "v2": ""},
  "clicks": ["calc()"],
  "expect": ["请填写两项数值后再计算。"],
  "ref": "空态：两项清空后不再按 0 计算，改为提示；默认 500/20 ⇒ 100.00，不命中。"
},

  { slug: "chinese-cook/estimate-16", inputs: { v1: "200", v2: "15" },
    expect: ["200 的 15% = 30.00"],
    ref: "第827批：中文态「求部分值」不再硬编码英文 of；200×15%=30.00，默认 100/20=20.00 不含该串。" },
  { slug: "chinese-cook/estimate-16", inputs: { v1: "10", v2: "0" },
    clicks: ["m='percent';calc();"],
    expect: ["整体值为 0，不能作为分母计算百分比，请修改「整体」"],
    ref: "第827批：求百分比模式分母是「整体」(v2)；整体为 0 时旧提示误指「百分比为 0」。现明确指整体，默认模式不会出现该串。" },
  { slug: "chinese-cook/estimate-16", inputs: { v1: "0", v2: "10" },
    clicks: ["m='change';calc();"],
    expect: ["原值为 0，无法计算增长率，请修改「原值」"],
    ref: "第827批：增长率模式原值(v1)为 0 时旧提示误称「整体值为 0」；现按当前字段指向原值。"
  },
{
    "slug": "chinese-cook/sauce-ratio",
    "inputs": {"sauce":"tangcu","spoons":"0.001"},
    "expect": ["0.0030 勺","0.045 ml","用量过小"],
    "ref": "第866批：基准 0.001 勺时糖 3×0.001=0.003 勺，旧实现显示 0.00 勺；现按 2 位有效数字显示 0.0030，并提示用量过小建议放大或改用克/毫升。"
  },
  {
    "slug": "chinese-cook/sauce-ratio",
    "inputs": {"sauce":"tangcu","spoons":"3"},
    "expect": ["糖9.00 勺","糖3:醋3:酱油1:料酒1:水2","tangcu = 3:3:1:1:2"],
    "ref": "第866批：公式、表格与 SAUCES 实际预设统一为糖:醋:酱油:料酒:水=3:3:1:1:2。"
  },
  {
    "slug": "chinese-cook/ingredient-substitute",
    "inputs": {"search":"butter"},
    "clicks": ["doSearch();"],
    "expect": ["黄油","0.8:1","植物油"],
    "ref": "第866批：英文别名 butter 可命中黄油；植物油替代比例统一为按体积 0.8:1，并标注起酥/打发不适用。"
  },
  {
    "slug": "chinese-cook/ingredient-substitute",
    "inputs": {"search":"heavy cream"},
    "clicks": ["doSearch();"],
    "expect": ["淡奶油","牛奶+融化黄油","不可打发"],
    "ref": "第866批：补淡奶油条目及牛奶+黄油替代，注明仅煮制/烘焙面糊、不可打发。"
  },{
  "slug": "chinese-cook/ingredient-substitute",
  "inputs": {"search":"butter"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/ingredient-substitute.html','utf8');var seg=h.slice(h.indexOf('function doSearch(){'),h.indexOf('function renderCard(it){'));var ok=seg.indexOf('Infinity')<0&&seg.indexOf('NaN')<0&&seg.indexOf('无效值')<0&&seg.indexOf('No substitution found')>=0&&seg.indexOf('未找到')>=0;document.getElementById('__tbProbe').textContent='TXT '+ (ok?'OK':'BAD');"],
  "expect": ["TXT OK"],
  "ref": "搜索反馈只做文本处理：doSearch 源码不得出现 Infinity/NaN/“无效值”数值异常检查，且中英文未命中提示都存在；Infinity/NaN 作搜索词时按普通文本处理，由源码守卫覆盖，避免桩把文本输入转成数值。"
},
{
  "slug": "chinese-cook/estimate-16",
  "inputs": {"v1":"100"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/estimate-16.html','utf8');var ok=h.indexOf('role=\"tablist\"')>=0&&h.indexOf('role=\"tab\"')>=0&&h.indexOf('aria-selected=\"true\"')>=0&&h.indexOf('onkeydown=\"tabKey(event)\"')>=0&&h.indexOf('tabKey')>=0&&h.indexOf(\"part:['Whole','Percentage (%)']\")>=0;document.getElementById('__tbProbe').textContent='TAB '+(ok?'OK':'BAD');"],
  "expect": ["TAB OK"],
  "ref": "三个模式须为原生按钮/tab，含 role=tablist/tab、aria-selected 与方向键处理；英文标签 Whole/Percentage 随模式切换。桩无布局事件，用源码守卫，真机覆盖键盘。"
},
{
  "slug": "chinese-cook/oil-temp",
  "inputs": {},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/oil-temp.html','utf8');var ok=h.indexOf('约180-210℃')>=0&&h.indexOf('≥220℃')>=0&&h.indexOf('冒烟是风险信号')>=0&&h.indexOf('240-280℃')<0&&h.indexOf('190-230℃')<0&&h.indexOf('略有青烟')<0;document.getElementById('__tbProbe').textContent='OIL '+(ok?'OK':'BAD');"],
  "expect": ["OIL OK"],
  "ref": "油温档位统一为约120–150/150–180/180–210/≥220℃；删除240–280℃、190–230℃宽泛区间与“略有青烟”识别特征，冒烟改为风险信号。"
},
{
  "slug": "chinese-cook/sauce-ratio",
  "inputs": {"sauce":"tangcu","spoons":"3","spoonMl":"20"},
  "clicks": ["calc();"],
  "expect": ["每勺容量： 20 ml","糖： 9.00 勺（约 180.0 ml）","按平勺体积估算"],
  "ref": "自定义每勺20ml：糖=3×3=9勺，体积=9×20=180ml；不再固定15ml，固体仅作体积近似。"
},
{
  "slug": "chinese-cook/wok-heat",
  "inputs": {"heat":"wang"},
  "clicks": ["showHeat();"],
  "expect": ["燃气灶：","电热源：","电磁炉：爆炒/最大功率档","不以火焰高度为准"],
  "ref": "旺火同时给燃气与电热源操作，不再只说“火焰高出锅底”；电热源给出电磁炉档位与判断边界。"
},
{
  "slug": "chinese-cook/cutting-sizes",
  "inputs": {"cut":"ding"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/cutting-sizes.html','utf8');var ok=h.indexOf('nameEn')>=0&&h.indexOf('sizeEn')>=0&&h.indexOf('Reference size')>=0&&h.indexOf('不是统一国家标准')>=0;document.getElementById('__tbProbe').textContent='CUTEN '+(ok?'OK':'BAD');"],
  "expect": ["CUTEN OK"],
  "ref": "切配页数据具备英文名称/尺寸/用途/菜名，复制按当前语言生成；页面明确经验参考、非统一国标。"
}
  ,{ slug: "chinese-cook/sauce-ratio", inputs: { sauce: "tangcu", spoons: "2", spoonMl: "20" }, clicks: ["calc();var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/sauce-ratio.html','utf8');document.getElementById('__tbProbe').textContent='SAUCE '+((h.indexOf(\"unitEn=spoonMl===15?'tbsp':'spoon'\")>=0&&h.indexOf(\"1 '+(en?unitEn\")>=0)?'OK':'BAD');"], expect: ["2 勺", "SAUCE OK"], ref: "复核失败：自定义 20 ml 勺仍标 tbsp；改为中性 spoon，只有 15 ml 才用 tbsp。" },
  {
    slug: "chinese-cook/estimate-16",
    inputs: { v1: "100", v2: "40" },
    clicks: ["m='reduce';calc();"],
    expect: ["40.00%", "2.50"],
    ref: "第15波·卡5：收汁估算模式直出剩余百分比与浓缩倍数。后量40÷前量100=40.00%，倍数=100÷40=2.50；默认 part 模式 100/20=20.00 不含这两串（非默认输入）。"
  },
  {
    slug: "chinese-cook/estimate-16",
    inputs: { v1: "0", v2: "10" },
    clicks: ["m='reduce';calc();"],
    expect: ["收汁前量为 0，不能作为分母"],
    ref: "第15波·卡5：收汁模式前量为 0 时按分母非法守卫提示，不输出倍数；0 本身是合法输入，此处仅因作分母而拦截。"
  },
  {
    slug: "chinese-cook/estimate-16",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/estimate-16.html','utf8');var ok=h.indexOf('rec.__tbMode=m')>=0&&h.indexOf(\"switchMode(rm\")>=0&&h.indexOf('__tbMode')>=0;document.getElementById('__tbProbe').textContent='HISTMODE '+(ok?'OK':'BAD');"],
    expect: ["HISTMODE OK"],
    ref: "第15波·卡4：历史记录保存模式标识，回放先 switchMode 同步 tab/标签/aria 再恢复输入；旧记录缺模式时提示回放可能不一致。"
  },
  {
    slug: "chinese-cook/estimate-16",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/estimate-16.html','utf8');var ok=h.indexOf('estimate-16-detail.csv')>=0&&h.indexOf('exportTable')<0&&h.indexOf('modeMap')>=0;document.getElementById('__tbProbe').textContent='ESTEXP '+(ok?'OK':'BAD');"],
    expect: ["ESTEXP OK"],
    ref: "第15波·卡4：当前明细由有效结果快照生成（模式+输入+结果），不再导出节流历史表；历史列表仅在历史页签查看。"
  },
  {
    slug: "chinese-cook/ingredient-substitute",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/ingredient-substitute.html','utf8');var ok=h.indexOf('__currentMatched')>=0&&h.indexOf('ingredient-substitute-detail.csv')>=0&&h.indexOf('exportTable')<0;document.getElementById('__tbProbe').textContent='SUBEXP '+(ok?'OK':'BAD');"],
    expect: ["SUBEXP OK"],
    ref: "第15波·卡6：明细导出由当前检索明细 __currentMatched 生成（食材/分类/替代项/比例/注意事项），不再读节流历史表；无结果时提示且不导出旧历史。"
  },
  {
    slug: "chinese-cook/oil-temp",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/oil-temp.html','utf8');var ok=h.indexOf('90–120')<0&&h.indexOf('190–240')<0&&h.indexOf('170–190')<0&&h.indexOf('约120–150℃')>=0&&h.indexOf('约150–180℃')>=0;document.getElementById('__tbProbe').textContent='OILREF '+(ok?'OK':'BAD');"],
    expect: ["OILREF OK"],
    ref: "第15波·卡1：引据表与动态/FAQ 同源口径：三四成120–150、五六成150–180、七八成180–210、九十成≥220；旧 90–120/190–240/170–190 冲突区间不得残留。"
  },
  {
    slug: "chinese-cook/cutting-sizes",
    inputs: {},
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese-cook/cutting-sizes.html','utf8');var ok=h.indexOf('宽3-5mm')<0&&h.indexOf('2–5 mm')>=0&&h.indexOf('细丝 2–3')>=0;document.getElementById('__tbProbe').textContent='CUTSIZ '+(ok?'OK':'BAD');"],
    expect: ["CUTSIZ OK"],
    ref: "第15波·卡3：丝口径统一为宽2–5mm（细丝2–3、粗丝4–5），长约4–6cm；旧 3-5mm 单一区间与 0.2–0.3cm 引据不再冲突。"
  },
  {
    slug: "chinese-cook/sauce-ratio",
    inputs: { spoons: "0" },
    clicks: ["calc();var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};__sauce_ratioExport();document.getElementById('__tbProbe').textContent='SAUCEXP '+(calls.length===1&&calls[0]==='toast'?'OK':'BAD '+calls.join('|'));"],
    expect: ["SAUCEXP OK"],
    ref: "本批卡：勺数非法（0）后导出明细 CSV 必须拒绝，不调 exportTable，仅给无效提示；旧实现导出由限频历史拼成的辅助表。"
  },
  {
    slug: "chinese-cook/oil-temp",
    inputs: {},
    clicks: ["document.getElementById('result').innerHTML='';var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};__oil_tempExport();document.getElementById('__tbProbe').textContent='OILEXP '+(calls.length===1&&calls[0]==='toast'?'OK':'BAD '+calls.join('|'));"],
    expect: ["OILEXP OK"],
    ref: "本批卡：当前结果为空时导出明细 CSV 必须拒绝，不调 exportTable；旧实现可导出历史表。"
  },
  {
    slug: "chinese-cook/cutting-sizes",
    inputs: {},
    clicks: ["document.getElementById('result').innerHTML='';var calls=[];globalThis.TBKit={util:{isEn:function(){return false;},toast:function(){calls.push('toast');},exportTable:function(){calls.push('table');}},history:{list:function(){return [];},last:function(){return null;}},matrix:{table:function(){}}};__cutting_sizesExport();document.getElementById('__tbProbe').textContent='CUTEXP '+(calls.length===1&&calls[0]==='toast'?'OK':'BAD '+calls.join('|'));"],
    expect: ["CUTEXP OK"],
    ref: "本批卡：当前结果为空时导出明细 CSV 必须拒绝，不调 exportTable；旧实现可导出截取结果文本拼成的历史表。"
  },
];
async function main() {
  const only = process.argv.slice(2);
  const cases = only.length ? CASES.filter((c) => only.some((o) => c.slug.endsWith("/" + o) || c.slug === o)) : CASES;
  let pass = 0; const fails = [];
  for (const c of cases) {
    try {
      const r = await runCase(c);
      if (r.ok) { pass++; }
      else {
        fails.push(c.slug);
        console.log("❌ " + c.slug + "  " + (r.why || "no expect match"));
        if (r.errs && r.errs.length) console.log("     errs: " + JSON.stringify(r.errs));
        if (r.sample) console.log("     got: " + String(r.sample).slice(0, 300));
      }
    } catch (e) {
      fails.push(c.slug);
      console.log("❌ " + c.slug + "  THROWN: " + ((e && e.message) ? e.message : String(e)));
    }
  }

  console.log("==== chinese-cook calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
