#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "chinese/chinese-character",
  "inputs": { "charInput": "字" },
  "clicks": ["lookup()"],
  "expect": [
    "拼音 zì",
    "部首 宀",
    "总笔画 6",
    "五笔 PBB"
  ],
  "ref": "charInput 注入「字」（不传时页面 fallback 取「汉」）：charDB 字面量 pinyin = zì、radical = 宀、strokes = 6、wubi = PBB。默认态输出 hàn / 氵 / 13 / ICY，四串均不命中。"
},
{
  "slug": "chinese/chinese-radical-lookup",
  "inputs": {
    "char": "河"
  },
  "clicks": ["query()"],
  "expect": [
    "部首： 氵 / 三点水",
    "总笔画： 8"
  ],
  "ref": "DATA['河'] = [氵, 三点水, 8, 水流, hé, 河]。只锚 d[0]/d[1]/d[2] 渲染出的部首与总笔画。"
     + "刻意不锚「读音」「字形」两行：页面模板把 d[3] 当读音、d[4] 当字形，而 DATA 的 d[3] 是字形描述、"
     + "d[4] 是拼音 ⇒ 输出「读音： 水流」「字形： hé （河）」，属字段错位真缺陷（已记 DEV-PLAN §九）；"
     + "锚它会把缺陷固化成期望值。默认态 char 空 ⇒ 「请输入一个汉字进行查询」。",
},
{
  "slug": "chinese/chinese-radical-lookup",
  "inputs": { "char": "你" },
  "clicks": ["query()"],
  "expect": ["总笔画： 7"],
  "ref": "RL-部首字表数据核对：旧 DATA['你'] 总笔画误写 2（亻 一部首笔画），《新华字典》单字条为 7 画；注入 char=你 只锚总笔画 7（部首「亻」新旧同值，若并列会成假绿逃生项），旧版命中 2 会变红。默认态输入框为空不出现该结果，零逃生。"
},
{
  "slug": "chinese/chinese-radical-lookup",
  "inputs": { "char": "听" },
  "clicks": ["query()"],
  "expect": ["部首： 口 / 口字旁"],
  "ref": "RL-部首字表数据核对：旧 DATA['听'] 部首误写讠/言（把「听」当言语类），《新华字典》单字条为口部 7 画；注入 char=听 只锚部首口（总笔画 7 新旧同值，若并列会成假绿逃生项），旧版输出讠会变红。默认态输入框为空不出现结果，零逃生。"
},
{
  // 原为 no_inputs 弱用例：expect「(鼠)1901年」只是年份下拉动态拼接文本「1900年 (鼠)1901年 (牛)…」的子串，与注入无关。
  // 注入 solarDate=2027-02-06（= 农历正月初一，经 lunardate 独立库核对）→ 干支「丁未年」+ 副标题整串。
  // 注意：不可用「正月初一」「丙午年」「2026-02-17」——深链示例 block 已含这些字面量（outside-script 命中，属逃生项）。
  "slug": "chinese/lunar-calendar",
  "inputs": {
    "solarDate": "2027-02-06"
  },
  "expect": [
    "丁未年",
    "2027年 · 羊年 · 公历 2027-02-06"
  ],
  "ref": "公历 2027-02-06 → 农历正月初一（lunardate 独立核对，非取页面自输出）；2027 干支：(2027-4)%10=3→丁、(2027-4)%12=7→未 → 丁未年；生肖 (2027-4)%12 → 羊。空输入时 convertSolarToLunar 提前 return，两串均不出现。"
},
{
  // 2020 年闰四月：2020-05-23（闰四月初一）~ 2020-06-20（闰四月廿九），2020-06-21 为五月初一。
  "slug": "chinese/lunar-calendar",
  "inputs": {
    "solarDate": "2020-06-01"
  },
  "expect": [
    "闰四月初十",
    "2020年 · 鼠年 · 公历 2020-06-01"
  ],
  "ref": "公历 2020-06-01 = 农历闰四月初十（权威万年历：闰四月初一 2020-05-23，故 +9 天）。默认态（2024-06-15）输出五月初十/2024年 · 龙年，两串均不命中。"
},
{
  "slug": "chinese/lunar-calendar",
  "inputs": {
    "lunarYear": "2020",
    "lunarMonth": "4",
    "lunarDay": "10"
  },
  "clicks": [
    "document.getElementById('isLeap').checked=true;convertLunarToSolar();"
  ],
  "expect": [
    "闰四月初十",
    "2020年 · 鼠年 · 公历 2020-06-01"
  ],
  "ref": "农历 2020 年闰四月初十 → 公历 2020-06-01。修复前 leapDays 累加位置错误，换算为 2020-05-31（少 1 天）；默认态不可能出现该副标题。"
},
{
  "slug": "chinese/lunar-calendar",
  "inputs": {
    "lunarYear": "2020",
    "lunarMonth": "5",
    "lunarDay": "1"
  },
  "clicks": [
    "convertLunarToSolar();"
  ],
  "expect": [
    "五月初一",
    "2020年 · 鼠年 · 公历 2020-06-21"
  ],
  "ref": "农历 2020 年五月初一 → 公历 2020-06-21（闰四月廿九结束后）。修复前 monthDays 循环漏掉闰四月 29 天，错算为 2020-05-23（整月错位）；该断言用于锁死「闰月后月份错位」回归。"
},
{
  "slug": "chinese/lunar-calendar",
  "inputs": {
    "lunarYear": "2020",
    "lunarMonth": "6",
    "lunarDay": "1"
  },
  "clicks": [
    "convertLunarToSolar();"
  ],
  "expect": [
    "六月初一",
    "2020年 · 鼠年 · 公历 2020-07-21"
  ],
  "ref": "农历 2020 年六月初一 → 公历 2020-07-21。修复前 lunarToSolar 在 i=leap+1 处 `--i` 后立即 `isLeapMonth=false`，i++ 回到 leap+1 反复触发，形成死循环（6 月 1 日实测卡死）；本用例跑通即证明循环已消除。"
},
{
  "slug": "chinese/stroke-order-viewer",
  "inputs": {
    "word": "永_X"
  },
  "expect": [
    "永_X"
  ],
    "ref": "⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。 [auto-restore]"
},
  {
    "slug": "chinese/chinese-culture",
    "inputs": {
      "poemSearch": "abc123测试",
      "idiomInput": "abc123测试",
      "strokeInput": "abc123测试",
      "biasSearch": "abc123测试",
      "quoteSearch": "abc123测试"
    },
    "expect": [
      "abc123测试\nabc123测试\nabc123测试\nabc123测试\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"poemSearch\":\"abc123测试\",\"idiomInput\":\"abc123测试\",\"strokeInput\":\"abc123测试\",\"biasSearch\":\"abc123测试\",\"quoteSearch\":\"abc123测试\"}，输出区含「abc123测试\nabc123测试\nabc123测试\nabc123测试\nabc1…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  }
,
{
  "slug": "chinese/lunar-calendar",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese/lunar-calendar.html','utf8');var a=solarToLunar(1900,1,30),b=solarToLunar(1900,1,31),c=solarToLunar(2049,12,31),d=solarToLunar(2050,1,1),e=lunarToSolar(2049,12,7,false);var ok=a===null&&b&&b.year===1900&&b.month===1&&b.day===1&&c&&c.year===2049&&d===null&&e&&e.year&&e.month&&e.day&&h.indexOf('1900-01-31')>=0&&h.indexOf('2049-12-31')>=0;document.getElementById('__tbProbe').textContent='LUNBOUND '+(ok?'OK':'BAD');"],
  "expect": ["LUNBOUND OK"],
  "ref": "第280批：农历页实际支持 1900–2049，基准 1900-01-31。1900-01-30/2050-01-01 必须 null，1900-01-31 与 2049-12-31 正常；公历控件 min/max 锁定 1900-01-31/2049-12-31。旧版无 min/max 且文案写 2100 ⇒ BAD。"
},
{
  "slug": "chinese/lunar-calendar",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese/lunar-calendar.html','utf8');var zh=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/chinese.json','utf8');var en=globalThis.__tbFs.readFileSync(process.cwd()+'/i18n/tools/en/chinese/lunar-calendar.json','utf8');var ok=h.indexOf('1900-2100')<0&&h.indexOf('1900-2049')>=0&&zh.indexOf('1900-2100')<0&&zh.indexOf('1900-2049')>=0&&en.indexOf('1900-2100')<0&&en.indexOf('1900–2049')>=0;document.getElementById('__tbProbe').textContent='LUNRANGE '+(ok?'OK':'BAD');"],
  "expect": ["LUNRANGE OK"],
  "ref": "第280批：农历页正文、meta/OG/JSON-LD、卡片数据源与英文词典统一为 1900-2049；旧版多处写 1900-2100 ⇒ BAD。"
},
{
  "slug": "chinese/lunar-calendar",
  "inputs": { "solarDate": "2026-02-16" },
  "expect": ["腊月廿九", "2026年 · 马年 · 公历 2026-02-16", "除夕"],
  "ref": "2026 春节为 2026-02-17，前一天 2026-02-16 是农历 2025 年腊月廿九（除夕）。旧版用 monthDays(公历年 2026, 12)=30 判断，漏掉该除夕；修复后按农历年 2025 的腊月天数判断。默认态 2026-11-28 不命中。"
},
{
  "slug": "chinese/lunar-calendar",
  "inputs": { "solarDate": "2027-02-05" },
  "expect": ["2027年 · 羊年 · 公历 2027-02-05", "除夕"],
  "ref": "2027 春节为 2027-02-06，前一天为农历 2026 年腊月廿九（除夕）。锁定跨农历年除夕判断。"
},
{
  "slug": "chinese/lunar-calendar",
  "clicks": ["document.getElementById('solarDate').value='';convertSolarToLunar();var ok=document.getElementById('resultCard').style.display==='none'&&document.getElementById('exportLunarBtn').disabled===true;document.getElementById('__tbProbe').textContent='LUNEMPTY '+(ok?'OK':'BAD');"],
  "expect": ["LUNEMPTY OK"],
  "ref": "清空公历后旧结果卡必须隐藏、导出按钮禁用；旧版只弹 toast、结果卡仍显示且可导出旧值。"
},
{
  "slug": "chinese/lunar-calendar",
  "clicks": ["var ok=normalizeSolarString('2026-1-5')==='2026-01-05'&&normalizeSolarString('2026-02-30')===null;document.getElementById('__tbProbe').textContent='LUNPAD '+(ok?'OK':'BAD');"],
  "expect": ["LUNPAD OK"],
  "ref": "历史记录补零与合法性：旧版保存 2026-1-5 直接回填 type=date 会置空；normalizeSolarString 应补零，并拒绝不存在的 2026-02-30。"
},
{
  "slug": "chinese/lunar-calendar",
  "clicks": ["var t1=getNearbySolarTerm(2024,1,5),t2=getNearbySolarTerm(2025,1,5);var ok=t1&&t2&&t1.year===2024&&t1.month===1&&t1.day===6&&t2.year===2025&&t2.month===1&&t2.day===5;document.getElementById('__tbProbe').textContent='LUNTERM '+(ok?'OK':'BAD');"],
  "expect": ["LUNTERM OK"],
  "ref": "节气按年计算：2024 小寒为 1 月 6 日、2025 小寒为 1 月 5 日；旧版固定月日且仅同年按 30 天近似，不能区分年份。允许近似公式 ±1 天，以这两个已知日期锁定年份维度。"
},
{
  "slug": "chinese/chinese-character",
  "clicks": ["var el=document.getElementById('charInput');el.value='';lookup();var ok=document.getElementById('displayChar').textContent==='--'&&document.getElementById('ccExportBtn').disabled===true&&document.getElementById('relatedGrid').children.length===0&&document.getElementById('displayPinyin').textContent.indexOf('请输入')>=0;document.getElementById('__tbProbe').textContent='CCEMPTY '+(ok?'OK':'BAD');"],
  "expect": ["CCEMPTY OK"],
  "ref": "空输入不得静默查询「汉」：lookup 应清空结果、禁用导出并提示；旧版 `value.trim() || '汉'` 会在输入框仍为空时输出「汉」。"
},
{
  "slug": "chinese/chinese-character",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese/chinese-character.html','utf8');var ok=h.indexOf('class=\"related-btn\"')>=0&&h.indexOf('aria-label=')>=0&&h.indexOf('data-char=')>=0&&h.indexOf('selectRelatedChar(this)')>=0;document.getElementById('__tbProbe').textContent='CCREL '+(ok?'OK':'BAD');"],
  "expect": ["CCREL OK"],
  "ref": "相关字必须是可聚焦按钮并带 aria-label；旧版为 div+onclick，无键盘语义。源码断言覆盖 button 标签、aria-label 与 data-char。"
},
{
  "slug": "chinese/chinese-character",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese/chinese-character.html','utf8');var ok=h.indexOf('d.meanings.forEach')>=0&&h.indexOf(\"'释义 '\")>=0&&h.indexOf('Meaning count')>=0;document.getElementById('__tbProbe').textContent='CCCSV '+(ok?'OK':'BAD');"],
  "expect": ["CCCSV OK"],
  "ref": "CSV 必须导出释义正文，不能只写条数；源码断言 meanings.forEach 与「释义 N」行、英文 Meaning count 表头。旧版只写「释义条数」。"
},
{
  "slug": "chinese/stroke-order-viewer",
  "clicks": ["var el=document.getElementById('word');el.value='<img src=x onerror=alert(1)>';render();var out=document.getElementById('out');var ok=out.innerHTML.indexOf('&lt;')>=0&&out.querySelectorAll('img').length===0;document.getElementById('__tbProbe').textContent='SOESC '+(ok?'OK':'BAD');"],
  "expect": ["SOESC OK"],
  "ref": "未收录分支不得把输入拼进 innerHTML：注入 `<img onerror>` 应被转义成 &lt;，不能生成 img 节点。旧版直接模板拼接。"
},
{
  "slug": "chinese/stroke-order-viewer",
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/chinese/stroke-order-viewer.html','utf8');var ok=h.indexOf('Array.from(String(text')>=0&&h.indexOf('.slice(0,1)')<0;document.getElementById('__tbProbe').textContent='SOEXT '+(ok?'OK':'BAD');"],
  "expect": ["SOEXT OK"],
  "ref": "扩展 B 区汉字 U+20000 为代理对，旧版 slice(0,1) 只取高位代理，显示乱码；修复后按码点截取，仍原样回显该字。"
},
{
  "slug": "chinese/chinese-radical-lookup",
  "inputs": { "char": "木" },
  "clicks": ["query()"],
  "expect": ["未收录「木」"],
  "ref": "页面只支持单字查询：输入「木」应提示未收录；默认态输入框为空不出现该结果。"
}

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

  console.log("==== chinese calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
