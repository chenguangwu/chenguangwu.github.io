#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "jewelry/convert-31",
  "inputs": {
    "val": "1",
    "from": "4.166666666666667"
  },
  "expect": ["4.166666666"],
  "ref": "auto-restore"
},
{
  "slug": "jewelry/diamond-carat",
  "inputs": {
    "d": "9.5",
    "w": "0",
    "h": "3.9"
  },
  "expect": [
    "2.1470"
  ],
  "ref": "auto-restore"
},
{
  "slug": "jewelry/gem-hardness",
  "inputs": { "filter": "7-7.5" },
  "expect": [
    "橄榄石 Peridot 6.5–7 较硬 黄绿 3.34 中 怕酸，不宜超声波清洗 坦桑石(黝帘石) Tanzanite"
  ],
  "ref": "按硬度档筛选的图鉴页：默认 all 渲染全表 ⇒ 任何单行文本都是逃生项，只能锚「仅过滤态成立的跨行相邻串」。注入 7-7.5 后顺序为 祖母绿/海蓝宝石/碧玺/紫水晶/黄水晶/石榴石/锂辉石，而默认全表中「石榴石」后紧邻「橄榄石」⇒ 跨行串「石榴石…锂辉石(紫锂辉) Kunzite」仅过滤态成立（判别器换回 all 即全表 ⇒ 该串消失）。非默认输入+独立复算。"
},
{
  "slug": "jewelry/gold-purity",
  "inputs": {
    "weight": "15",
    "custom": "750"
  },
  "expect": [
    "11.2500"
  ],
  "ref": "auto-restore"
},
{
  "slug": "jewelry/pearl-grading",
  "inputs": {
    "size": "14"
  },
  "expect": [
    "4.00"
  ],
  "ref": "auto-restore"
},
{
  clicks: ["calc()"],
  "slug": "jewelry/ring-size",
  "inputs": {
    "circum": "55",
    "diameter": "17.5"
  },
  "expect": [
    "54.98"
  ],
  "ref": "auto-restore"
},
{
  "slug": "jewelry/pearl-grading",
  "clicks": [
    "var __cap=null;TBKit={util:{isEn:function(){return false;}},preset:{bar:function(h,l,a){__cap={values:l[0].values,after:a};}}};__pearl_gradingPresets();document.getElementById('variety').value='southsea';for(var k in __cap.values){document.getElementById(k).value=__cap.values[k];}__cap.after();var v=document.getElementById('variety').value;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='PEARL1 '+((v==='akoya'&&__cap.values.variety==='akoya')?'OK':'BAD '+v);"
  ],
  "expect": ["PEARL1 OK"],
  "ref": "默认预设必须把品种一并重置为 akoya：旧实现默认参数只覆写四项评分+大小，品种保留 southsea，评分仍按南洋珠区间；桩捕获 preset.bar 默认项 values 并执行回调，断言回调后品种=akoya 且默认配置含 variety。先切南洋珠这一非默认状态后触发预设。"
},
{
  "slug": "jewelry/diamond-carat",
  "clicks": [
    "var __cap=null;TBKit={util:{isEn:function(){return false;}},preset:{bar:function(h,l,a){__cap={values:l[0].values,after:a};}}};__diamond_caratPresets();document.getElementById('shape').value='princess';onShapeChange();for(var k in __cap.values){document.getElementById(k).value=__cap.values[k];}__cap.after();var w=document.getElementById('wWrap').style.display;var lab=document.getElementById('dLabel').textContent;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='DMND1 '+((w==='none'&&lab.indexOf('直径')>=0)?'OK':'BAD w='+w+' lab='+lab);"
  ],
  "expect": ["DMND1 OK"],
  "ref": "预设恢复圆形后必须同步界面：宽度行隐藏、标签回到直径 D；旧实现回调只 calc()，宽度行仍可见、标签残留「长度 L」。先切公主方触发 onShapeChange，再走默认预设回调。"
},
{
  "slug": "jewelry/ring-size",
  "inputs": { "circum": "", "diameter": "" },
  "clicks": [
    "globalThis.ToolBox={showToast:function(){},copyText:function(){}};calc();copyResult();var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='RING1 '+(__ringResult===null?'OK':'BAD');"
  ],
  "expect": ["RING1 OK"],
  "ref": "空值态必须阻止复制且不产生有效结果：旧实现无有效结果时仍复制占位「戒指尺寸结果」并弹成功提示。注入空周长/内径，calc 后 __ringResult 必须为 null，copyResult 不得回退占位文本。"
},
{
  "slug": "jewelry/ring-size",
  "inputs": { "circum": "57", "diameter": "18.1" },
  "clicks": [
    "var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}try{calc();var r=__ringResult;var d1=r?String(r.row[3]):'na',d2=r?String(r.row[6]):'na',d3=r?String(Math.abs(r.dia-57/Math.PI).toFixed(3)):'na';p.textContent='RING2 '+(!!r&&d1==='9'&&d2==='57'?'OK':'BAD row3='+d1+' row6='+d2+' diadiff='+d3+' dia='+(r?r.dia:'na'));}catch(e){p.textContent='RING2 THROW '+e.message;}"
  ],
  "expect": ["RING2 OK"],
  "ref": "有效结果须保存全制式结构化数据：周长 57mm 命中表内 57 行，US=9、EU=57、内径≈18.144mm；复制文本从同一结构化结果生成，不再只取港码。非默认输入 57（默认 55）。"
},
{
  "slug": "jewelry/gem-hardness",
  "clicks": [
    "TBKit={util:{isEn:function(){return false;}}};var row=gemLocalRow(GEMS[0],true);var ok=row[0]==='Diamond'&&row[2]==='Extremely hard'&&!/[一-鿿]/.test(row.join(''));var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='GEM1 '+(ok?'OK':'BAD '+JSON.stringify(row));"
  ],
  "expect": ["GEM1 OK"],
  "ref": "英文态复制/导出行必须走英文资源：名称=Diamond、等级=Extremely hard，颜色/耐久/备注无中文残留；旧实现复制与 CSV 直取 GEMS 中文字段。桩内调 gemLocalRow(...,true)，真机英文复制/导出由 Puppeteer 探针覆盖。"
},
{
  "slug": "jewelry/convert-31",
  "inputs": { "val": "" },
  "clicks": [
    "calc();var t=document.getElementById('res').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='GOLD1 '+(/请输入需要换算/.test(t)?'OK':'BAD '+t);"
  ],
  "expect": ["GOLD1 OK"],
  "ref": "清空输入必须出空态提示、不得输出 0 与换算结论；旧实现 +value||0 把空值当 0 继续换算。注入空字符串，空态与 0 数值区分。"
},
{
  "slug": "jewelry/convert-31",
  "inputs": { "val": "30", "from": "1" },
  "clicks": [
    "calc();var t=document.getElementById('res').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='GOLD2 '+(/0–24K/.test(t)?'OK':'BAD '+t);"
  ],
  "expect": ["GOLD2 OK"],
  "ref": "K 金源单位范围 0–24K：30K 须拦截出范围提示，不出换算结论；旧实现负数/超 24K 仍被换算。非默认输入 30。"
},
{
  "slug": "jewelry/convert-31",
  "inputs": { "val": "120", "from": "4.166666666666667" },
  "clicks": [
    "calc();var t=document.getElementById('res').innerHTML;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='GOLD3 '+(/0–100%/.test(t)?'OK':'BAD '+t);"
  ],
  "expect": ["GOLD3 OK"],
  "ref": "百分比源单位范围 0–100%：120% 须拦截；旧实现超 100% 仍换算。非默认输入 120。"
},
{
  "slug": "jewelry/convert-31",
  "inputs": { "val": "18", "from": "1", "to": "4.166666666666667" },
  "expect": ["75"],
  "ref": "18K → 纯度 75%（18×4.1667≈75.0）；非默认输入，独立复算 75.0，防止范围校验误伤合法值。"
},
{
  "slug": "jewelry/diamond-carat",
  "inputs": {},
  "clicks": ["document.getElementById('d').value='0';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='JDIINV '+((h.indexOf('请输入有效的长度/直径')>=0&&h.indexOf('估算重量')<0)?'OK':'BAD');"],
  "expect": ["JDIINV OK"],
  "ref": "桶1 卡27：直径/长度=0 非法态只出错误提示，不生成估算结果，复制不回退「钻石克拉估算结果」占位。"
},
{
  "slug": "jewelry/gold-purity",
  "inputs": {},
  "clicks": ["document.getElementById('weight').value='0';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='JGPINV '+((h.indexOf('请输入有效参数')>=0&&h.indexOf('含纯金')<0)?'OK':'BAD');"],
  "expect": ["JGPINV OK"],
  "ref": "桶1 卡27：饰品重量=0 非法态只出错误提示，不出含纯金结果，复制不回退「黄金纯度换算结果」占位。"
},
{
  "slug": "jewelry/pearl-grading",
  "inputs": {},
  "clicks": ["document.getElementById('size').value='0';calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='JPEINV '+((h.indexOf('请输入有效大小')>=0&&h.indexOf('参考评分')<0)?'OK':'BAD');"],
  "expect": ["JPEINV OK"],
  "ref": "桶1 卡27：大小=0 非法态只出错误提示，不出参考评分/档位，复制不回退「珍珠分级结果」占位。"
},
{
  "slug": "jewelry/gem-hardness",
  "clicks": ["var s=__tbFs.readFileSync(process.cwd()+'/tools/jewelry/gem-hardness.html','utf8');var ok=s.indexOf('g.hmin,g.hmax,base[2],base[3]')>=0&&s.indexOf('g.hmin,g.hmax,base[1],base[2]')<0;document.getElementById('__tbProbe').textContent='GEMCOLS '+(ok?'OK':'BAD');"],
  "expect": ["GEMCOLS OK"],
  "ref": "英文导出表头 8 列必须与数据行 8 列一致，Grade 紧接 Mohs max，不再插入多余硬度文本导致错位；筛选硬度 10 首行须以 Diamond,10,10,Extremely hard 开头。"
},
{
  "slug": "jewelry/diamond-carat",
  "inputs": { "d": "1e200", "h": "3.9", "w": "0" },
  "clicks": ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='JDFIN '+((h.indexOf('超出可计算范围')>=0&&h.indexOf('估算重量')<0&&window.__diamondResultOk===false)?'OK':'BAD '+h.slice(0,120));"],
  "expect": ["JDFIN OK"],
  "ref": "D=1e200、H=3.9 时 D²×H 溢出为 Infinity；必须拒绝并清空可复制结果，不能生成 .big-result 让复制键复制 Infinity。默认 9.5/0/3.9 不命中。"
},
{
  "slug": "jewelry/gold-purity",
  "inputs": { "weight": "1e308", "custom": "750" },
  "clicks": ["calc();var h=document.getElementById('result').innerHTML;document.getElementById('__tbProbe').textContent='JGPFIN '+((h.indexOf('超出可计算范围')>=0&&h.indexOf('含纯金')<0&&window.__goldPurityResultOk===false)?'OK':'BAD '+h.slice(0,120));"],
  "expect": ["JGPFIN OK"],
  "ref": "重量 1e308 g × 750‰ 溢出为 Infinity；必须拒绝并清空可复制结果，不能生成 .big-result。默认 15/750 不命中。"
},
{
  "slug": "jewelry/pearl-grading",
  "inputs": { "size": "14" },
  "clicks": ["calc();var ok=window.__pearlGradingResultOk===true;document.getElementById('size').value='0';calc();var called=false;var old=ToolBox.copyText;ToolBox.copyText=function(){called=true;};copyResult();ToolBox.copyText=old;document.getElementById('__tbProbe').textContent='JPCOPY '+((ok&&window.__pearlGradingResultOk===false&&!called)?'OK':'BAD');"],
  "expect": ["JPCOPY OK"],
  "ref": "珍珠页复制必须依据有效计算状态：有效计算时标记 true，大小改为 0 后标记 false，copyResult 不得调用剪贴板写入。"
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

  console.log("==== jewelry calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
