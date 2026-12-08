#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "fengshui/birthday-analysis",
  "inputs": {
    "birthDate": "1990-01-01",
    "birthHour": "1"
  },
  "expect": [
    "时柱 己丑"
  ],
  "ref": "1990-01-01 01:00（丑时）：年柱己巳、月柱丙子、日柱丙寅、时柱己丑（丙日丑时干为己）；五行金 0、木 1、水 1、火 3、土 3 ⇒ 缺金（两态皆缺金，「五行缺金」不可作第二锚，判别器已判逃生项，故只保留时柱锚）。默认 birthHour=0（子时）时柱为戊子，锚不命中。原期望「(0)」是默认态也存在的碎片，判别力 0、触发逃生项，已替换。"
},
{
  "slug": "fengshui/birthday-analysis",
  "inputs": {
    "birthDate": "2024-06-01",
    "birthHour": "0"
  },
  "clicks": ["analyze();"],
  "expect": ["丙申"],
  "ref": "时区回归：2024-06-01 按 UTC 日期序数（基准 1900-01-31 甲辰）日差 45412 ⇒ 日柱丙申。旧实现 new Date('2024-06-01') 按 UTC 午夜解析再读本地年月日，UTC-5 时区会读成 5 月 31 日、日差 45411，日柱偏移；本用例锁定民用日期直解析 + UTC 序数日差，不随浏览器时区漂移。"
},
{
  "slug": "fengshui/birthday-analysis",
  "inputs": {
    "birthDate": ""
  },
  "clicks": ["analyze();"],
  "expect": ["请选择出生日期"],
  "ref": "空日期守卫：清空出生日期后排盘必须在结果区内联提示「请选择出生日期」，不得沿用旧四柱结果；旧实现只 toast 后 return，旧结果残留。"
},
{
  "slug": "fengshui/fengshui-calculator",
  "inputs": { "angleInput": "999" },
  "clicks": ["onAngleInput();"],
  "expect": ["请输入 0–360 之间的角度。"],
  "ref": "越界 999 修复前被 parseFloat+clamp 静默改写为 360 并回填输入框、出正西结论；修复后：输入框保留 999 不改写，结论区显示范围错误，保存被守卫拦截。"
},
{
  "slug": "fengshui/fengshui-calculator",
  "inputs": { "angleInput": "" },
  "clicks": ["onAngleInput();"],
  "expect": ["请输入朝向角度。"],
  "ref": "空值修复前 parseFloat('')||0 按 0° 出正北结论；修复后：空态只显示提示，不出 0° 结论。"
},
{
  "slug": "fengshui/fengshui-calculator",
  "inputs": { "angleInput": "45", "angleSlider": "45" },
  "clicks": ["onAngleInput();"],
  "expect": ["东北方向 · 45.0°", "艮卦"],
  "ref": "45° 有效输入：东北、艮卦、土；滑块/下拉/文本框同步同一有效值。"
},
{
  "slug": "fengshui/fengshui-calculator",
  "inputs": { "angleInput": "360" },
  "clicks": ["onAngleInput();"],
  "expect": ["正北方向 · 360.0°"],
  "ref": "360° 是合法边界（非越界），应正常出正北结论。"
},
{
  "slug": "fengshui/fengshui-guide",
  "inputs": {},
  "clicks": [
    "setTab('办公');"
  ],
  "expect": [
    "办公桌方位",
    "座位禁忌"
  ],
  "ref": "（2026-09-24 曾记为 setTab 报错 ⇒ 不可注入，本批次推翻）KB 有 5 个 tab（基础/住宅/财位/煞气/办公），默认 currentTab='基础' 只渲染该 tab ⇒ 其它 tab 的条目名是排他串，不必受「顺序保持型筛选」限制。setTab(k) 只改顶层 currentTab 后 renderTabs()+render()，均只用 getElementById，harness 下不抛错（旧判「报错」应为误记）。注意 tabBar 按钮文本里**常驻全部 5 个标题**，故「办公风水」类纯标题串默认态也命中、不可当锚；改用只属于该 tab 的条目名。旧锚「是研究环境与人类居住关系的学问」是「基础」tab 的常驻正文，默认态必命中，判别力 0，已弃。"
},
{
  "slug": "fengshui/fengshui-guide",
  "inputs": { "searchInput": "bedroom" },
  "clicks": ["setTab('住宅');render();"],
  "expect": ["卧室风水"],
  "ref": "英文别名检索：bedroom 命中「卧室风水」。修复前过滤器只匹配中文 name/desc，英文别名无任何命中；修复后名称/描述/别名、中英双语统一不区分大小写匹配。"
},
{
  "slug": "fengshui/fengshui-guide",
  "inputs": { "searchInput": "BEAM" },
  "clicks": ["setTab('处理');render();"],
  "expect": ["横梁压顶"],
  "ref": "大小写不敏感：大写 BEAM 经 toLowerCase 命中别名 beam/overhead beam。修复前 includes 大小写敏感且无别名，大写英文检索无结果。"
},
{
  "slug": "fengshui/good-day-selector",
  "inputs": {
    "startDate": "2026-10-01"
  },
  "clicks": [
    "selectActivity('wedding');findGoodDays();"
  ],
  "expect": [
    "未来30天（建除十二神）",
    "2026-10-15 周四 ✅ 宜 💒 婚嫁 📅 壬戌日 · 十二神：建神 · 冲龙"
  ],
  "ref": "date 输入 + 顶层 currentActivity 状态：inputs 写 startDate=2026-10-01、clicks 调 selectActivity('wedding') 置 currentActivity 后 findGoodDays() 渲染 30 天吉凶结果区；默认态（无 startDate）findGoodDays 早返回 toast、结果区为空，故「未来30天（建除十二神）」为排他锚点（已双态核验默认态无此串）。"
     + "日柱锚：以独立 JDN 口径 (JDN+49)%60 交叉核算三条自洽锚点——1949-10-01 甲子、2000-01-01 戊午、2024-01-01 甲子；据此 2026-10-15 为壬戌日（日序 58），酉月建除得「建神」。修复前整体少 40 天，该日错排为壬午日、收神，卡片串整体不同。",
},
{
  // 日柱基准交叉验证：2024-01-01 为甲子日（与 1949-10-01 甲子、2000-01-01 戊午 同一 JDN 口径）。
  "slug": "fengshui/good-day-selector",
  "inputs": {
    "startDate": "2024-01-01"
  },
  "clicks": [
    "selectActivity('travel');findGoodDays();"
  ],
  "expect": [
    "2024-01-01 周一 ✅ 宜 ✈️ 出行 📅 甲子日 · 十二神：建神 · 冲马"
  ],
  "ref": "2024-01-01 = 甲子日（JDN 口径与 2000-01-01 戊午、1949-10-01 甲子 三锚点自洽）。建除十二神以月建为「建」起算：该日属子月（大雪 2023-12-07 至小寒 2024-01-05），日支子与月建子同支 ⇒ 建神（原断言写「除神」是按错位的月建起算，已更正）。默认态结果区为空，不命中。"
},
{
  "slug": "fengshui/good-day-selector",
  "inputs": { "startDate": "2024-01-01" },
  "clicks": ["selectActivity('travel');findGoodDays();selectActivity('move');"],
  "expect": ["🏠 搬家 · 起始 2024-01-01"],
  "ref": "活动变更自动重算：先按出行查询出结果，再切到搬家；修复前 selectActivity 只改高亮、旧出行结果残留，可能被误读为搬家结果。修复后已有结果时切换活动自动重算，结果头标明实际活动与起始日期。"
},
{
  "slug": "fengshui/good-day-selector",
  "inputs": { "startDate": "2024-01-01" },
  "clicks": ["findGoodDays();document.getElementById('startDate').value='';__fsOnDateInput();"],
  "expect": ["请选择起始日期"],
  "ref": "起始日期清空后旧结果必须失效：修复前日期变更不联动，旧 30 天结果残留；修复后已有结果时日期输入变更自动重算，空日期由守卫拦截并在结果区内联提示，不出旧结论。"
},
{
  "slug": "fengshui/zodiac-lookup",
  "inputs": { "birthYear": "1990" },
  "clicks": ["lookup();"],
  "expect": ["马", "地支五行:火"],
  "ref": "1990 属马（午），地支午、五行火；结果标签为「地支五行」（非六十甲子纳音）。"
},
{
  "slug": "fengshui/zodiac-lookup",
  "inputs": { "birthYear": "1990.5" },
  "clicks": ["lookup();"],
  "expect": ["请输入整数年份，不要填写小数或文字"],
  "ref": "小数年份 1990.5 修复前：索引取小数位得 undefined 抛 TypeError、旧马结果沿用；修复后：内联错误提示，不沿用旧结果。"
},
{
  "slug": "fengshui/zodiac-lookup",
  "inputs": { "birthYear": "" },
  "clicks": ["lookup();"],
  "expect": ["请输入出生年份。"],
  "ref": "空值修复前：toast 后旧结果保留；修复后：结果区显示持久内联错误，历史/导出被守卫拦截。"
},
{
  "slug": "fengshui/zodiac-lookup",
  "inputs": { "birthYear": "2985" },
  "clicks": ["lookup();"],
  "expect": ["请输入 1900–2100 之间的年份"],
  "ref": "越界 2985 修复前沿用旧结果；修复后内联范围错误。原弱用例「2985」输入回显已替换。"
},
{
  "slug": "fengshui/zodiac-lookup",
  "inputs": { "birthYear": "2000" },
  "clicks": ["lookup();"],
  "expect": ["龙", "地支五行:土"],
  "ref": "2000 属龙（辰），地支辰、五行土；非默认输入锚点。"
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

  console.log("==== fengshui calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
