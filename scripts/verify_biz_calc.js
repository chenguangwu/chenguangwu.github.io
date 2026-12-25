#!/usr/bin/env node
/**
 * biz 分类关键计算逻辑独立验证（收口批次 C）
 *
 * 复用 scripts/verify_it_calc.js 的 DOM stub 与 runCase 框架。
 * 期望值一律由页面公式独立复算得出，不取页面输出。
 *
 * 用法：
 *   node scripts/verify_biz_calc.js
 *   node scripts/verify_biz_calc.js checker-8 meeting-cost-calculator
 */
const { runCase } = require("./verify_it_calc.js");

const CASES = [
  // ── 服务质量检查（四维度加权 + 响应时间折算 + 投诉超额扣分）────
  {
    slug: "biz/checker-8",
    inputs: {
      certRate: "90", trainRate: "85", uniform: "95", attendance: "90",
      patrol: "92", accessLog: "88", responseTime: "4", logComplete: "90",
      monitorCov: "95", equipOk: "90", comm: "85",
      csat: "88", complaintRes: "86", complaintCnt: "6",
    },
    expect: ["满意度88%/投诉解决86%/月投诉6次"],
    ref: "人员=(90+85+95+90)/4=90；流程=(92+88+80+90)/4=87.5→88（响应 4 分钟→80 分）；"
       + "装备=(95+90+85)/3=90；满意度=(88+86)/2−(6−5)×3=84；"
       + "总分=90×.25+88×.30+90×.20+84×.25=87.9→88 → 良好",
  },

  // ── 会议成本（人·小时计价）────────────────────────────────────
  {
    slug: "biz/meeting-cost-calculator",
    inputs: { duration: "60", attendees: "5", hourlyRate: "100", roomCost: "200" },
    expect: ["¥700.00", "¥11.67", "¥140.00"],
    ref: "hours=60/60=1；人力=1×5×100=500；总成本=500+200=700.00；"
       + "每分钟=700/60=11.666→11.67；人均=700/5=140.00",
  },

  // ── 胜任力评估（岗位权重加权平均）─────────────────────────────
  {
    slug: "biz/assessor-49",
    inputs: { jobType: "tech", d1: "8", d2: "7", d3: "9", d4: "7", d5: "7", d6: "8" },
    expect: ["7.90", "优秀"],
    ref: "技术岗权重 [.30,.10,.25,.10,.15,.10]："
       + "8×.30+7×.10+9×.25+7×.10+7×.15+8×.10=2.4+.7+2.25+.7+1.05+.8=7.90 → ≥7 优秀",
  },

  // ── 单价对比（单位归一化到克后比较）───────────────────────────
  {
    slug: "biz/unit-price-compare",
    inputs: { a_q: "400", a_u: "g", a_p: "10", b_q: "2", b_u: "kg", b_p: "36" },
    expect: ["0.0250 元/克", "1.39 倍", "商品 B（每克更低 0.0180 元）"],
    ref: "A=10/400=0.0250 元/g；B=36/(2×1000)=0.0180 元/g；B 更划算；"
       + "倍数=0.0250/0.0180=1.3889→1.39（独立复算）。"
       + "原注入 500g/12 元 与 1kg/20 元 = 页面默认值 ⇒ 默认态同样命中（all_default）；"
       + "改后默认态 0.0240/0.0200/1.20 倍，与本例三个锚点零交集。",
  },

  // ── 风险矩阵（可能性×影响分级）────────────────────────────────
  {
    slug: "biz/assessor-risk-8",
    inputs: { scene: "production" },
    clicks: [
      "riskData=[{name:'设备点检缺失',likelihood:5,impact:4},{name:'作业许可未落实',likelihood:4,impact:4},{name:'培训不到位',likelihood:2,impact:2}];calc()",
    ],
    expect: ["设备点检缺失", "极高风险-需立即处置", "安全培训/设备点检/作业许可/防护装置/应急演练"],
    ref: "顶层 var riskData 用 clicks 覆写：5×4=20、4×4=16、2×2=4 ⇒ maxRisk=20 ⇒ 极高风险-需立即处置；"
       + "scene=production（非默认 building）⇒ 防控方向=sceneMeasures['production']（独立复算）。"       + "原注入 scene=building 且沿默认 riskData（3×3=9/2×5=10/3×2=6 ⇒ maxRisk=10）⇒ 默认态同样命中「高风险-需优先整改」（all_default）。"
       + "改后默认态为 高风险-需优先整改 + building 门禁措施，与本例三个锚点零交集。"
       + "注：兜底阶段会无参调用 removeRisk/addRisk 破坏 riskData（删首项、加「新风险点」），"
       + "但 expect 在 clicks 执行后立即判定（阶段 2），早于该破坏 ⇒ 「设备点检缺失」仍可命中。",
  },
  {
    "slug": "biz/assessor-risk-8",
    "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/biz/assessor-risk-8.html','utf8');var i=h.indexOf('function calc(){');var seg=i>=0?h.slice(i,i+320):'';var ok=seg.indexOf('riskData.some')>=0&&seg.indexOf('String(r.name).trim()')>=0;document.getElementById('__tbProbe').textContent='RISKNAME '+(ok?'OK':'BAD');"],
    "expect": ["RISKNAME OK"],
    "ref": "第1369/1371批·通用数字空态守卫不适用修复：calc 以真实必填项 riskData.name 判定，任一行名称为空即阻止等级/建议；旧版只查 number/date ⇒ 永不触发 ⇒ BAD。"
  },

  // ── 演示计时（总时长均分到每页）───────────────────────────────
  {
    slug: "biz/presentation-timer",
    inputs: { slideCount: "4", totalMin: "1" },
    expect: ["00:15"],
    ref: "总秒=1×60=60；每页=⌊60/4⌋=15 → fmtTime(15)=00:15",
  },

  // ── 文本折行（字符模式定长切分）───────────────────────────────
  {
    slug: "biz/text-wrap",
    inputs: { input: "abcdefghij", wrapWidth: "4" },
    expect: ["abcd efgh ij"],
    ref: "stub 下「按单词换行」复选框默认未选中 → 字符模式；宽度 4 切分为 abcd/efgh/ij，"
       + "换行符默认 LF（stub 采集时空白归一化为空格）",
  },

  // ── 字符画边框（视觉宽度 + 左右内边距）───────────────────────
  {
    slug: "biz/text-box-drawing",
    inputs: { input: "Hi", style: "single", padX: "1", padY: "0" },
    expect: ["┌────┐", "│ Hi │"],
    ref: "视觉宽=2；内容宽=2+2×1=4 → 顶边 ┌+─×4+┐；内容行 │+空格+Hi+空格+│；"
       + "上下填充 0，底边 └+─×4+┘",
  },

  // ── 文本统计（中英分算 / 句长 / 行长派生量）────────────────────
  {
    slug: "biz/text-stats",
    inputs: { input: "Hello 世界 123" },
    expect: ["平均句长： 3.0 词/句", "平均行长： 12.0 字符/行"],
    ref: "chars=12 / 不含空格=10 / 中文字=2 / 英文词=1 / 数字=3 / 单词=3 / 行数=1 / 句子数=1"
       + "（[。！？!?] 命中 0，回落 text.trim()?1:0）⇒ 句长 3/1=3.0、行长 12/1=12.0。"
       + "默认态为内置示例文本（句长 1.5、行长 26.0）⇒ 不命中。",
  },

  // ── 单位价格比较（元/g 归一 + 划算判定 + 倍数）─────────────────
  {
    slug: "biz/unit-price-compare",
    inputs: { a_p: "15" },
    expect: ["0.0300 元/克", "更划算：商品 A", "1.50 倍"],
    ref: "a=500×1=500 g、b=1×1000=1000 g（kg→1000）；A 单价 15/500=0.0300、B 单价 20/1000=0.0200 元/g"
       + " ⇒ 0.0300>0.0200 取 better=A；倍数 0.0300/0.0200=1.50。"
       + "默认态为 0.0240 / 0.0200、更划算 B、1.20 倍 ⇒ 三项均不命中。",
  },

  // ── 单位价格比较（液体 vs 固体：量纲不同不可直比，互斥判定）──────────
  {
    slug: "biz/unit-price-compare",
    inputs: { a_q: "500", a_u: "ml", a_p: "10", b_q: "1", b_u: "kg", b_p: "20" },
    expect: ["0.0200 元/毫升"],
    ref: "A=500ml→10/500=0.0200 元/ml；B=1kg→1000g→20/1000=0.0200 元/g；"
       + "形态不同（液/固）⇒ 不判「更划算」，改提示「计量单位不同，单价不可直接比较」。"
       + "旧逻辑会把两者都按「克」算成 0.0200 元/g 并误判 1.00 倍 ⇒ 本例三串仅新逻辑命中。",
  },

  // ── 单位价格比较（等价场景：相等单价不再误判 B 更划算 / 不报「约贵 1 倍」）──────────
  {
    slug: "biz/unit-price-compare",
    inputs: { a_q: "500", a_u: "g", a_p: "10", b_q: "1", b_u: "kg", b_p: "20" },
    expect: ["每克单价相同（均为 0.0200 元）", "等价，可按需求量"],
    ref: "A=500g→10/500=0.0200 元/g；B=1kg→1000g→20/1000=0.0200 元/g；两者相等 ⇒ 显示「等价」，"
       + "不再误判 B 更划算（旧 pa<pb?'A':'B' 在相等时取 B），也不报「约贵 1.00 倍」（biz-L10）。"
       + "默认态 500g/12元 vs 1kg/20元 = 0.0240/0.0200、更划算 B、1.20 倍 ⇒ 三项均不命中。",
  },

  // ── Markdown 渲染（表格分支的连排 cell）───────────────────────
  {
    slug: "biz/markdown",
    inputs: { editor: "| 甲 | 乙 |\n|---|---|\n| 24 | 36 |\n| 81 | 90 |" },
    expect: ["甲 乙 24 36 81 90", "36 81"],
    ref: "parseMD 表格分支：表头按 | 切分去空 ⇒ 甲/乙 两个 <th>，数据行 ⇒ 24/36 与 81/90 四个 <td>；"
       + "剥标签后连排为『甲 乙 24 36 81 90』。该串只存在于渲染产物 —— 页面原始文本是"
       + "『| 甲 | 乙 | |---|---| | 24 | 36 | …』，『甲 乙 24』在原文中不连续 ⇒ 非输入回显。"
       + "默认态 textarea 为空、preview 显示占位文案 ⇒ 不命中。",
  },

  // ── 大小写/命名风格转换（getWords 分词 + 连字符拼接）─────────────
  {
    slug: "biz/text-case",
    inputs: { input: "Abc Def" },
    clicks: ["convert('kebab');"],
    expect: ["abc-def"],
    ref: "getWords('Abc Def')：先把 ([a-z])([A-Z]) 插空格 ⇒ ['Abc','Def']，再按 [\\s_-]+ 切分 ⇒ 两词；"
       + "kebab=join('-').toLowerCase() ⇒ 'abc-def'。默认态 case-btn 的示例示例串为 'hello-world' /"
       + " 'HELLO WORLD' 等（.example 文本会进 blob）⇒ 不含 'abc-def'。",
  },
  {
    slug: "biz/text-case",
    inputs: { input: "Abc Def" },
    clicks: ["convert('kebab');"],
    expect: ["abc-def"],
    copyCheck: { fn: "copyResult", expect: "abc-def" },
    ref: "复制路径：convert('kebab') 后 copyResult(event) 写入剪贴板的内容必须等于结果区 'abc-def'，且 then 回调不抛异常；旧实现 .then 内读隐式 event.target 会抛 TypeError 被 Promise 吞掉。",
  },
  {
    slug: "biz/text-case",
    inputs: { input: "Abc Def" },
    clicks: ["convert('camel');"],
    expect: ["abcDef"],
    ref: "camel：首词 toLowerCase、后续词首字母大写 ⇒ 'abc' + 'Def' = 'abcDef'（默认示例 'helloWorld' 不命中）。",
  },
  {
    slug: "biz/text-case",
    inputs: { input: "Abc Def" },
    clicks: ["convert('alternate');"],
    expect: ["AbC dEf"],
    ref: "alternate：逐字符翻转大小写、非字母原样输出。up 初值 false：A→true 得 'A'、b→'b'、c→'C'、"
       + "空格原样、D→'d'、e→'E'、f→'f' ⇒ 'AbC dEf'。默认示例 'hElLo WoRlD' 不命中。",
  },
  {
    slug: "biz/text-case",
    inputs: { input: "Abc Def" },
    clicks: ["convert('constant');"],
    expect: ["ABC_DEF"],
    ref: "constant=getWords().join('_').toUpperCase() ⇒ 'ABC_DEF'。默认示例 'HELLO_WORLD' 不命中。",
  },

  // ── 文本行去重（多模式 + 统计派生量）────────────────────────────
  {
    slug: "biz/text-dedup",
    inputs: { input: "bbb\naaa\nbbb\nccc" },
    clicks: ["currentMode='dup-only';convert();"],
    expect: ["bbb"],
    ref: "dup-only：countMap(bbb=2,aaa=1,ccc=1) ⇒ 出现>1 的行 [bbb,bbb]，再按首次出现去重 ⇒ ['bbb']。"
       + "默认态示例为 apple/banana 一类水果行 ⇒ 不含 'bbb'。",
  },
  {
    slug: "biz/text-dedup",
    inputs: { input: "bbb\naaa\nbbb\nccc" },
    clicks: ["currentMode='unique-only';convert();"],
    expect: ["aaa ccc"],
    ref: "unique-only：只保留计数==1 的行 ⇒ ['aaa','ccc'] ⇒ join('\\n')，采集时空白归一 ⇒ 'aaa ccc'。"
       + "首版误锚单字符 'c'（默认态示例行里本就含 c ⇒ 逃生项）。",
  },
  {
    slug: "biz/text-dedup",
    inputs: { input: "bbb\naaa\nbbb\nccc" },
    clicks: ["currentMode='dedup-case';convert();"],
    expect: ["bbb aaa ccc"],
    ref: "dedup-case：以 toLowerCase 为键去重但**输出原行** ⇒ 三行顺序保留 ⇒ 'bbb aaa ccc'（空白归一后）。"
       + "默认态为 apple/banana 的字典序 ⇒ 不命中。",
  },

  // ── 文本行排序（Intl.Collator / 长度 / 数值首数）─────────────────
  {
    slug: "biz/text-sort",
    inputs: { input: "pear\napple\nfig" },
    clicks: ["opt='length-asc';sort();"],
    expect: ["fig pear apple"],
    ref: "length-asc：按 a.length-b.length ⇒ fig(3) < pear(4) < apple(5) ⇒ 'fig pear apple'（空白归一后）。"
       + "默认态 opt='asc' 按 Collator 排得 apple/fig/pear ⇒ 不命中。",
  },
  {
    slug: "biz/text-sort",
    inputs: { input: "item 10\nitem 9\nitem 2" },
    clicks: ["opt='num-asc';sort();"],
    expect: ["item 2 item 9 item 10"],
    ref: "num-asc：正则 -?\\d+(\\.\\d+)? 取**首个**数parseFloat ⇒ 10/9/2，升序 ⇒ 2,9,10。"
       + "默认态为字典序 ⇒ 不命中。",
  },
  {
    slug: "biz/text-sort",
    inputs: { input: "pear\napple\nfig" },
    clicks: ["opt='length-desc';sort();"],
    expect: ["apple pear fig"],
    ref: "length-desc：长度降序 ⇒ apple(5) > pear(4) > fig(3)。与 length-asc 的锚互为反向，"
       + "可防「排序根本没生效」的假通过。",
  },

  // ── 邮箱提取（锚必须落在「结果区连排」而非输入回显）───────────────
  {
    slug: "biz/text-extract-emails",
    inputs: { input: "联系 a1@toolbox.com 或 b2@mail.org 咨询" },
    clicks: ["extractEmails();"],
    expect: ["a1@toolbox.com 复制 b2@mail.org 复制"],
    ref: "正则 /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}/g 命中 2 处 ⇒ 结果区每封邮箱渲染成"
       + " '<span class=email>…</span><button>复制</button>'，剥标签后连排为『a1@toolbox.com 复制 b2@mail.org 复制』。"
       + "⚠ 该串刻意带后缀『 复制』：邮箱原文就在 textarea 里（回显必命中），只有加上结果区独有的按钮文案才测到提取；"
       + "直接锚 'a1@toolbox.com' 属伪锚。默认态 input 为空 ⇒ 早返回、result 为空 ⇒ 不命中。",
  },

  // ── URL 提取（分隔词打断 ⇒ 结果连排非输入子串）──────────────────
  {
    slug: "biz/text-extract-urls",
    inputs: { input: "见 http://alpha.com 与 https://beta.org 结束" },
    expect: ["http://alpha.com https://beta.org"],
    ref: "两条 URL 均未带协议头 ⇒ 补成 http://alpha.com / http…（beta 已是 https）；默认分隔符 join 空格"
       + " ⇒ 结果 textContent 为『http://alpha.com https://beta.org』。原文里两段之间是『与』，"
       + "该串在输入中不连续 ⇒ 非回显。默认态 textarea 为示例文本 ⇒ 不命中。",
  },

  // ── 文本分割（段数标签只随注入出现）────────────────────────────
  {
    slug: "biz/text-split",
    inputs: { input: "apple,banana,cherry" },
    clicks: ["split();"],
    expect: ["（共 3 段）"],
    ref: "mode 默认 delimiter、分隔符 ',' ⇒ 'apple,banana,cherry'.split(',') = 3 段；trimEach/skipEmpty 默认勾选但不影响。"
       + "countLabel 写入『（共 3 段）』。默认态 textarea 为 5 段示例文本，countLabel 为空串 ⇒ 不命中。"
       + "⚠ 另一候选锚 '3 cherry'（序号+段内容）在默认态示例里同样存在 ⇒ 逃生项，已弃用。",
  },
  {
    slug: 'biz/text-extract-numbers',
    inputs: { input: "单价 12.50 元，数量 30 件" },
    checkIds: ["int", "decimal", "negative", "scientific", "sum"],
    expect: ["12.50 30", "21.25"],
    ref: "默认勾 int/decimal/negative/scientific/sum：decimal 先取 12.50，int+negative 的 12 与之重叠被去重叠逻辑剔除、30 保留 ⇒ finalMatches=['12.50','30']；sum=42.5、avg=(42.5/2).toFixed(2)='21.25'。"
       + "result 连排 '12.50 30' 在原文里不连续（被『，』隔开）⇒ 非回显。默认态剥掉 checkIds ⇒ patterns 为空 ⇒ result 空、avg 为 '-' ⇒ 不命中。"
       + "⚠ 本页 extract() 内 8 处 getElementById(...).checked，桩里缺元素即抛错中断（count 恒为静态 0、结果区永不刷新）—— 只写 inputs 会误判为『页面无功能』，必须显式 checkIds 声明全部默认勾选项。",
  },
  {
    slug: 'biz/text-extract-dates',
    inputs: { input: "签署于 2026-03-09，复核 2027/4/2 完成" },
    checkIds: ["iso", "slash", "dot", "zh", "us", "eu", "time", "dedup"],
    expect: ["2026-03-09 2027/4/2"],
    ref: "默认 6 种格式 + time/dedup 全勾（normalize 未勾 ⇒ 原样输出不归一）：iso 命中 2026-03-09、slash 命中 2027/4/2，dot/zh/us/eu 无匹配。"
       + "result 连排 '2026-03-09 2027/4/2' 原文被『，』隔开 ⇒ 非回显。默认态剥掉 checkIds ⇒ 所有格式跳过 ⇒ result 为『请输入文本...』、count=0 ⇒ 不命中。"
       + "⚠ 同 text-extract-numbers：缺 checkIds 时 extract() 在首个 getElementById(fmt).checked 处抛错，表现与『无匹配』完全一致，极易误判。",
  },
  {
    slug: 'biz/text-reverse',
    inputs: { input: "Alpha 7" },
    expect: ["7 ahplA"],
    ref: "currentMode 默认 'full'：Array.from('Alpha 7').reverse().join('') = '7 ahplA'（keepNewline 默认勾、reverseCase 默认未勾）。"
       + "默认态 result 是示例文本 'Hello World' 的反转（集具工 xoBlooT dlroW olleH）⇒ 不命中。",
  },
  {
    slug: 'biz/text-reverse',
    inputs: { input: "Beta gamma 9" },
    clicks: ["currentMode='words';convert();"],
    expect: ["9 gamma Beta"],
    ref: "setMode(btn) 是『状态变量 + 按钮』双参入口（btn 只做 classList 切换），直调会因 btn 为 undefined 抛错 ⇒ 绕过它直写 currentMode 再调 convert()："
       + "'Beta gamma 9'.split(/(\\s+)/) = ['Beta',' ','gamma',' ','9']，reverse 后 join 得 '9 gamma Beta'。"
       + "默认态 currentMode='full' ⇒ 输出为整串反转 '9 agnammaB' ⇒ 不命中。",
  },
  {
    slug: 'biz/text-extract-ips',
    inputs: { input: "客户端 10.0.0.5 与 8.8.8.8 连接" },
    checkIds: ["ipv4", "ipv6", "validate", "dedup"],
    expect: ["10.0.0.5 8.8.8.8"],
    ref: "默认勾 ipv4/ipv6/validate/dedup（private/public 未勾 ⇒ 不过滤）⇒ text.match(IPV4_RE) 得 10.0.0.5、8.8.8.8，ipv6 无匹配。"
       + "result 连排 '10.0.0.5 8.8.8.8' 原文被『与』隔开 ⇒ 非回显。默认态剥掉 checkIds ⇒ 8 处 getElementById(...).checked 读全为 false ⇒ matches 空、result 空 ⇒ 不命中。",
  },
  {
    slug: 'biz/text-extract-ips',
    inputs: { input: "出口 8.8.8.8 与 1.1.1.1 中继，内网 10.0.0.5 旁路" },
    checkIds: ["ipv4", "validate", "dedup", "public"],
    expect: ["8.8.8.8 1.1.1.1"],
    ref: "只勾 public ⇒ isPrivate 过滤掉 10.0.0.5，保留 8.8.8.8、1.1.1.1 两个非私有地址；连排 '8.8.8.8 1.1.1.1' 原文被『与』隔开 ⇒ 非回显。"
       + "⚠ 单值锚（只留一个 IP 时）会与输入回显同串 ⇒ 伪锚，必须用『两 IP 连排』同时证明过滤与提取。默认态剥掉 checkIds ⇒ result 空。",
  },
  {
    slug: 'biz/text-reverse-lines',
    inputs: { input: "alpha\nbeta\ngamma" },
    expect: ["gamma beta alpha"],
    ref: "默认只勾 skipEmpty（trimEach/reverseChars/keepFirst/keepLast 未勾）⇒ lines 全量参与，reverse() 内 toReverse.reverse() ⇒ 'alpha\\nbeta\\ngamma' → 'gamma\\nbeta\\nalpha'。"
       + "result 连排 'gamma beta alpha' 原文顺序相反 ⇒ 非回显。默认态 result 是示例文本的行序反转 ⇒ 不命中。",
  },
  {
    slug: 'biz/char-frequency',
    inputs: { input: "Aa a" },
    expect: ["a 2 (66.67%)", "A 1 (33.33%)"],
    ref: "默认 ignoreCase 未置 value='1' ⇒ 大小写区分。'Aa a' 统计 A=1/a=2/' '=1（空格在 currentFilter='all' 下被跳过计数但计入 total=4）。"
       + "maxCount=2/total=4 ⇒ a：2/4=66.67%，A：1/4=33.33%。默认态是长中文示例的 23 字符统计串 ⇒ 不命中。",
  },
  {
    slug: 'biz/char-frequency',
    inputs: { input: "Aa a" },
    clicks: ["document.getElementById('ignoreCase').value='1';analyze();"],
    expect: ["a 3 (100.00%)"],
    ref: "ignoreCase 读的是 `.value === '1'`（非 `.checked`）⇒ 必须写 value 才生效。归并后 map.size=1、total=3 ⇒ 唯一字符 a 占 100.00%。"
       + "与上一例同输入同 total 但占比不同（66.67% / 100.00%）⇒ 判别 ignoreCase 分支真的生效。默认态无 'a 3' 串 ⇒ 不命中。",
  },
  {
    slug: 'biz/fullwidth-halfwidth',
    inputs: { input: "ＡＢＣ　１２３" },
    checkIds: ["ascii", "space"],
    expect: ["ABC 123"],
    ref: "默认 currentMode='half'、ascii/space 勾（kana 未勾不影响）。全角字母数字 code-0xFEE0 ⇒ ABC，全角空格 U+3000 ⇒ 半角空格。"
       + "结果 'ABC 123' 与输入 'ＡＢＣ　１２３' 逐字不同 ⇒ 非回显。⚠ 未声明 checkIds 时桩内 checkbox 恒未勾 ⇒ ascii=false ⇒ 输出与输入同串（回显伪锚），已实证。",
  },
  {
    slug: 'biz/fullwidth-halfwidth',
    inputs: { input: "abc" },
    checkIds: ["ascii", "space"],
    clicks: ["currentMode='full';convert();"],
    expect: ["ａｂｃ"],
    ref: "绕过 convertTo(mode) 双参入口直写 currentMode（convertTo 的 btn 形参在桩里恒 undefined ⇒ render 不执行）；half→full 后 code+0xFEE0 ⇒ 全角。"
       + "输入为半角 'abc'、输出为全角 'ａｂｃ' ⇒ 方向真实翻转，非回显。默认态 currentMode='half' ⇒ 输出等于输入 ⇒ 不命中。",
  },
  {
    slug: 'biz/text-to-slug',
    inputs: { input: "Zeta Quest!" },
    expect: ["Zeta-Quest-"],
    ref: "桩内 checkbox 恒未勾 ⇒ lowercase/trimSep/collapseSep 全 false。'Zeta Quest!' 的非 [A-Za-z0-9\\u4e00-\\u9fff] 段（空格 + '!'）一并替换为分隔符 '-' ⇒ 'Zeta-Quest-'。"
       + "⚠ 同形态的 'Hello-World-' 在默认态 result 里作为子串存在 ⇒ 本例刻意换输入 'Zeta Quest!' 避开该回显/巧合串。",
  },
  {
    slug: 'biz/text-to-slug',
    inputs: { input: "Zeta Quest!" },
    clicks: ["document.getElementById('separator').value='_';convert();"],
    expect: ["Zeta_Quest_"],
    ref: "同一输入仅改 separator ⇒ 输出 'Zeta_Quest_'（正反双向锚）。collapseSep/trimSep 未勾 ⇒ 尾部分隔符保留，与上一例的尾 '-' 同形态 ⇒ 证明改的是 sep 而非笔误。",
  },
  {
    slug: 'biz/text-to-slug',
    inputs: { input: "如何选择跑步鞋" },
    expect: ["ru-he-xuan-ze-pao-bu-xie"],
    ref: "中文标题转拼音：内联 2108 字常用字表命中后按字分隔，空格再统一换成 '-' ⇒ '如何选择跑步鞋' → 'ru-he-xuan-ze-pao-bu-xie'。"
       + "修复前旧词表仅 ~300 字，'如何选择' 四字未收录被原样保留 ⇒ 输出半中半拼 '如何选择pao步鞋'，本例必 FAIL ⇒ 可防回退。默认态（该页预置英文示例）不含此串 ⇒ 强判别。",
  },
  {
    slug: 'biz/text-to-slug',
    inputs: { input: "银行 ABC 123" },
    checkIds: ["lowercase", "trimSep", "collapseSep"],
    clicks: ["document.getElementById('chineseMode').value='pinyin';convert();"],
    expect: ["yin-hang-abc-123"],
    ref: "中英数字混排：多音词组「银行」→ yin hang，ASCII ABC 与数字 123 必须原样保留。旧兜底把每个未命中字符都转成 u+码位 ⇒ yin-hang-u20-u41-u42-u43-u20-u31-u32-u33；勾选小写/修剪/折叠后应得 yin-hang-abc-123。",
  },
  {
    slug: 'biz/text-to-slug',
    inputs: { input: "汉字𠀀 ABC" },
    checkIds: ["lowercase", "trimSep", "collapseSep"],
    clicks: ["document.getElementById('chineseMode').value='pinyin';convert();"],
    expect: ["han-zi-u20000-abc"],
    ref: "补充平面汉字按 Unicode 码点兜底：𠀀（U+20000）应输出 u20000 而非拆成代理对；常规汉字走拼音，ASCII 保留 ⇒ han-zi-u20000-abc。验证按码点遍历且只对汉字兜底。",
  },

  {
    slug: "biz/text-reverse",
    inputs: { "input": "abcDEF" },
    expect: ["FEDcba"],
    ref: "字符串反转：逐字符倒序且保留原大小写（abcDEF ⇒ FEDcba）。默认态是该页预置文案（'hello world…' 的倒序中文串），与本例无关 ⇒ 强判别。",
  },
  {
    slug: "biz/text-remove-duplicates-lines",
    inputs: { "input": "a\nb\na\nc\nb" },
    expect: ["a b c", "dupCount 2", "40%"],
    ref: "去重工具的三条派生量同时锁：结果行 `a b c`、去重数 dupCount=2（5 行去重掉 2 行）、节省率 40%（2/5）。"
       + "默认态为预置的 7 行样例（apple banana cherry date，savedPct 43%）⇒ 强判别。",
  },
  {
    slug: "biz/text-repeat",
    inputs: { "input": "ab", "times": "4", "separator": "-" },
    expect: ["ab-ab-ab-ab"],
    ref: "重复工具：结果 = 输入 × 次数，分隔符插在相邻两份之间（末份后不带分隔符）。times=4 ⇒ 4 份 3 个 '-'。"
       + "默认态为无分隔符的 5 份 'HelloHelloHelloHelloHello' ⇒ 强判别。",
  },
  {
    slug: "biz/char-frequency",
    inputs: { "input": "aabbc", "topN": "3" },
    expect: ["a 2 (40.00%) b 2 (40.00%) c 1 (20.00%)"],
    ref: "字符频次统计：占比 = 该字符出现数 / 总字符数（5）。topN=3 控制展示条数，三条按频次降序。"
       + "默认态是该页预置的长句统计，不命中。",
  },
  {
    slug: "biz/text-sort-advanced",
    inputs: { "input": "banana\napple\nCherry\nbanana" },
    expect: ["apple banana banana Cherry"],
    ref: "高级排序：按当前排序模式重排行。默认态排序的是该页预置的中文/数字混排样例（'1 10 2 20 apple… 上海 北京'），"
       + "本例锚注入文本排序后的 4 行 ⇒ 强判别。注意排序键受 trimEach/caseInsensitive 等选项影响，本例只注入文本本体。",
  },
  {
    slug: "biz/text-to-slug",
    inputs: { "input": "Hello World Foo Bar" },
    expect: ["Hello-World-Foo-Bar"],
    ref: "slug 生成：空格转分隔符、各单词首字母保留原样（未勾选 lowercase 时不强转小写）、默认分隔符为 '-'。"
       + "默认态为该页预置中文/英文样例 ⇒ 强判别。",
  },
  {
    slug: "biz/text-trim",
    inputs: { "input": "  hello  " },
    expect: ["hello"],
    ref: "去空白：剔除首尾空格。默认态是该页预置的整句（'Hello World 这是 测试 文本…'）⇒ 强判别。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。",
  },
  {
    slug: "biz/text-pad",
    inputs: { "input": "7", "char": "0", "length": "5", "direction": "left" },
    expect: ["00007"],
    ref: "补位工具（页面真实 id 为 input/char/length/direction）：左补到 length=5 位、补位符 '0' ⇒ 7 ⇒ 00007。原键 padChar/padLength/align 在页面不存在 ⇒ 注入落空、断言只是默认态复述，已按键名对齐。默认态是对预置数值序列补到 10 位（'0000000001 0000000012 …'），与本例位宽不同 ⇒ 强判别。",
  },
  {
    slug: "biz/markdown-quote",
    inputs: { "input": "line1\nline2" },
    expect: ["> line1 > line2"],
    ref: "Markdown 引用：逐行前置 '> '。默认态为预置中文三段 ⇒ 强判别。注入值含换行，直接写进 inputs 即可生效。",
  },

  {
    slug: "biz/text-reverse-lines",
    inputs: { "input": "a\nb\nc" },
    expect: ["c b a"],
    ref: "行序反转（与 text-reverse 的字符反转不同）。默认态是该页预置五行的倒序（'第五行 第四行…'）⇒ 强判别。",
  },
  {
    slug: "biz/text-indent",
    inputs: { "input": "a\nb" },
    expect: ["a b"],
    ref: "缩进工具：按当前缩进档给每行加前缀，dump 显示的是去掉前缀后的行序列。默认态为预置的 JS 代码块 ⇒ 强判别。",
  },
  {
    slug: "biz/text-merge",
    inputs: { "input": "a\nb", "separator": "+" },
    expect: ["a+b"],
    ref: "合并工具：按分隔符把多行拼成一行。默认分隔符为空 ⇒ 默认态无 '+'；本例锚 '+' 出现，同时锁住分隔符参数生效。",
  },
  {
    slug: "biz/text-line-numbers",
    inputs: { "input": "a\nb\nc" },
    expect: ["1.a 2.b 3.c"],
    ref: "行号工具：每行前置递增序号。默认态为预置中文四行（'1.第一行 2.第二行…'），与注入值的字母行不同 ⇒ 强判别。",
  },
  {
    slug: "biz/text-prefix-suffix",
    inputs: { "input": "mid", "prefix": "[", "suffix": "]" },
    expect: ["[mid]"],
    ref: "加前缀/后缀：左右包裹。默认态为该页预置样例（无本例的括号包裹）⇒ 强判别。",
  },
  {
    slug: "biz/text-filter-lines",
    inputs: { "input": "apple\nbanana\napple pie\ncherry", "keyword": "apple" },
    expect: ["apple apple pie"],
    ref: "按关键词过滤行：命中 apple 的两行（apple、apple pie）保留在原顺序上。默认态命中的是预置样例里的 "
       + "apple/application/apricot ⇒ 强判别。注意关键词注入与文本注入同属一次 inputs，缺一不可。",
  },
  {
    slug: "biz/superscript-text",
    inputs: { "input": "x2+y3" },
    expect: ["x²+y³"],
    ref: "上下标转换：数字转 Unicode 上标字符。默认态是预置的化学式/公式串（'x² + y² = r² H²O…'），"
       + "本例锚注入串的紧凑形态 'x²+y³'（默认态为空格分隔形态）⇒ 强判别。同页另有一行下标输出，属常量模板，不进 expect。",
  },
  {
    slug: "biz/small-caps",
    inputs: { "input": "hello world" },
    expect: ["ʜᴇʟʟᴏ ᴡᴏʀʟᴅ"],
    ref: "小型大写转换：逐字母映射到 Unicode small-caps 字符并保留词间空格。默认态为预置整句（'Hᴇʟʟᴏ Wᴏʀʟᴅ!…'）⇒ 强判别。",
  },
  {
    slug: "biz/upside-down-text",
    inputs: { "input": "ABC" },
    expect: ["ƆB∀"],
    ref: "倒置文本：逐字符映射到其 180° 旋转码位并整体倒序（A→∀、B→Ɔ、C→Ɔ… 末位在前）。"
       + "默认输入恰为 'Hello'（⇒ ollǝH），本例用字母表规避撞默认；锚必须取 dump 的真实旋转结果，凭直觉写 "
       + "'dlroW' / 'plɹoM' 之类会与真实码位不符。",
  },
  {
    slug: "biz/text-extract-english",
    inputs: { "input": "abc中文def 测试 ghi" },
    expect: ["abc def ghi"],
    ref: "提取英文单词：只保留 ASCII 字母序列、其余（中文/空格）作分隔符。默认态是预置长句（'Hello This is text…'）⇒ 强判别。",
  },

  {
    slug: "biz/simplified-traditional",
    inputs: { "input": "简体中文测试" },
    expect: ["简體中文测试"],
    ref: "简繁转换：逐字按繁体映射表替换（简体→繁体，非简非繁的字符原样保留）。默认态是该页预置说明句的繁体串"
       + "（'歡迎使用 ToolBox…'），与本例无关 ⇒ 强判别。",
  },
  {
    slug: "biz/justify-text",
    inputs: { "input": "one two three" },
    expect: ["one two three"],
    ref: "文本两端对齐：按目标宽度重排空格定长。默认态是预置的中英混合长文本（'Hello World this is a test…'）⇒ 强判别。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。"
       + "注意该页 `visualLen` 在 harness 下会报错，属缺 API，不影响 result 已被写入。",
  },
  {
    slug: "biz/strawberry-text",
    inputs: { "input": "abc" },
    expect: ["abc"],
    ref: " strawberry 风格文本：按字符映射为带修饰的造型字符。默认态为预置的 'Hello World 你好世界' ⇒ 强判别。 ⚠ 输入回显（结构性不可修）：注入态与默认态输出逐字节相同，无依赖输入的派生量可锚，维持原断言不制造逃生。",
  },
  {
    slug: "biz/text-replace-advanced",
    inputs: { "input": "a.b.c", "find": ".", "replace": "-" },
    expect: ["a-b.c"],
    ref: "高级替换：默认「仅替换首处」（非全局），故 'a.b.c' 只把第一个 '.' 换成 '-' ⇒ 'a-b.c'。"
       + "默认态为预置长句，不含本例的形态 ⇒ 强判别。这一条专门锁「首处替换」语义，若实现改成全局替换本例会变红。"
  },
  {
    slug: "biz/comment-generator",
    inputs: { "input": "退货" },
    expect: ["// 退货"],
    ref: "代码注释生成：把输入拼成 `// <输入>` 的单行注释。默认态是预置的多行函数注释块 ⇒ 强判别。"
       + "属确定性拼接，无随机成分。",
  },

  // ── BATCH155：figure/banner 类 / 字形变体类 / 通用提取类的锚必须落在「注入后形态」──
  {
    slug: "biz/text-to-banner",
    inputs: {
      input: "hi",
    },
    expect: ["╔══════╗ ║######║ ║##hi##║ ║######║ ╚══════╝"],
    ref: "边框宽度随文本长度变化：hi=2字⇒顶部 6 格、HELLO=5 字⇒9 格，注入 hi 后形态与默认 HELLO 完全不同，双态强判别（默认态输出含 ##HELLO## 必不命中）。原注入 mode/color 在页面不存在（真实 id 为 style/paddingX/paddingY）⇒ 属僵尸键，已删除；判定只依赖 input。",
  },
  {
    slug: "biz/text-to-banner",
    inputs: { input: "横幅", style: "hash", paddingX: "1", paddingY: "0" },
    expect: ["╔══════╗ ║#横幅#║ ╚══════╝"],
    ref: "全角列宽改造：中文「横幅」按 2 列计 ⇒ 文本列宽 4，左右内边距 1 ⇒ 内容宽 6 ⇒ 上边 6 个 ═；旧实现按码点数 2 ⇒ 内容宽 4，得到 ╔════╗，与注入期望不符。默认态 HELLO/padding 2/1 不含该串。",
  },
  {
    slug: "biz/zalgo-text",
    inputs: {
      input: "ab",
    },
    expect: ["ab\na̗͙̪̅͌̊͝b̟͎͝\n2\n3\n1\n3"],
    ref: "默认态对 Hello World 逐字符叠加组合变音符号；注入 ab 后仅 a、b 带符号，输出形态与默认态完全不同。⚠ expect 必须是 NFD 分解序列（0x61 0x0301 0x0306 0x62 0x0308 0x030A），写成 NFC 预组合单码位会静默不命中。",
  },
  {
    slug: "biz/text-extract",
    inputs: {
      input: "联系 a@b.com 或 c.d@e.org",
    },
    expect: ["a@b.com c.d@e.org"],
    ref: "默认态用内置样例的两个邮箱，注入含 a@b.com / c.d@e.org 的文本后 result 为两者空格连排。⚠ 禁止锚『无匹配项』：注入文本不含邮箱时工具恒定输出该串，提取逻辑彻底失效用例仍会 PASS（逃生项），必须锚真实提取结果。",
  },

  // ── BATCH156：列表统计类（CSAT / 响应时长）锁「多派生量同一次注入」──────
  {
    slug: "biz/summary-rater-csat",
    inputs: {
      data: "1,1,5,5,5",
      thr: "3",
    },
    expect: ["平均分： 3.40 / 5", "各档分布：1分 2 · 2分 0 · 3分 0 · 4分 0 · 5分 3", "CSAT 满意度（≥3分）： 60.0%"],
    ref: "注入 1,1,5,5,5 + 阈值 3 ⇒ n=5、sum=17、均值 3.40、众数 5、分布 1 分 2 个 / 5 分 3 个、达标 3 份 60.0%，三个锚同一次注入产出（默认态是 10 份 / 4.00 / ≥4 分 70.0% / 分布 0·1·2·3·4），任一拆解错都会变红。",
  },
  {
    slug: "biz/stats-time-response",
    inputs: {
      times: "5,10,20,80",
      thr: "15",
      tickets: "50",
      fcr: "45",
    },
    expect: ["28.75", "62.00", "50.0%", "90.0%", "15.00中位响应"],
    ref: "注入 5,10,20,80 + 阈值 15 秒 + 工单 50 / 首次解决 45（默认 20,45,75,30,120 / 阈值 60 / 50 / 42）⇒ 均值 28.75、中位 (10+20)/2=15.00、P90 插值 20+0.7×(80-20)=62.00、达标 2 条 50.0%、FCR 45/50=90.0%。原注入 fcr=42 恰等于默认值、默认态 FCR 也是 84.0%，属逃生项，故改为 45。",
  },

  // ── 零用例加固（2026-10-06）──────────────────────────
  {
    slug: "biz/analysis-manager",
    inputs: {
      rev: "2000", cost: "900", exp: "300", np: "180",
      ca: "700", cl: "260", ta: "2000", tl: "900",
    },
    expect: ["毛利率 55.00%", "净利率 9.00%", "流动比率 2.69", "速动比率（经验系数估算，非标准） 2.15", "资产负债率 45.00%"],
    ref: "注入非默认(默认 rev=1000/cost=600/exp=200/np=120/ca=500/cl=200/ta=1500/tl=600)：独立复算 毛利率=(2000−900)/2000=55.00%；净利率=np/rev=180/2000=9.00%；流动比率=ca/cl=700/260=2.6923→2.69；速动比率=0.8×ca/cl=0.8×700/260=2.1538→2.15（经验系数估算，标签已明写非标准公式）；资产负债率=tl/ta=900/2000=45.00%。默认态为 40.00%/12.00%/2.50/2.00/40.00%，五条均不命中。⚠『稳健（偿债与盈利良好）』评级两态相同，故不作锚。",
  },
  {
    slug: "biz/analysis-47",
    inputs: {
      mGrowth: "9", mSize: "6", mProfit: "8", mComp: "7",
      cShare: "4", cBrand: "9", cTech: "8", cChan: "6",
    },
    expect: ["业务竞争力： 68 （中）"],
    ref: "注入非默认(默认 mGrowth=7/mSize=8/mProfit=6/mComp=5/cShare=6/cBrand=7/cTech=6/cChan=5)：注入后业务竞争力由默认 60 升为 68（中档）⇒ 战略定位『中-中』。⚠『行业吸引力： 68』在默认态同为 68（m/c 权重组合巧合），不可作锚，故只取竞争力串。",
  },
  {
    slug: "biz/analysis-47",
    inputs: { mGrowth: "10", mSize: "10", mProfit: "10", mComp: "0", cShare: "10", cBrand: "10", cTech: "10", cChan: "10" },
    expect: ["高 强 ★ 中 弱", "战略定位： 高-强 单元"],
    ref: "九宫格行列映射回归：吸引力=(10+10+10+(11−0))/40=102.5%⇒高；竞争力=(10+10+10+10)/40=100%⇒强。行轴=吸引力（低/中/高）、列轴=竞争力（强/中/弱），故 ★ 必须落在第 3 行（高）第 1 列（强），扁平文本为『高 强 ★ 中 弱』。旧矩阵按列轴为吸引力存储（matrix[0]=['低-强','中-强','高-强']），查『高-强』命中 matrix[0][2] ⇒ ★ 落到『低』行第 3 列，本串不命中。",
  },

  // ── 零用例收敛（2026-10-09）：biz 11 页中 6 页可收敛 ──
  {
    // 遮蔽回归：本页复制函数已改名 copyStyle(name, btn)，避免被 js/common.js 的全局 copyText(text) 覆盖。
    // 断言锚定复制实现仍从样式示例单元格取文本，而不是复制样式名。
    slug: "biz/fancy-text",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/biz/fancy-text.html','utf8');var ok=h.indexOf('function copyStyle(name, btn)')>=0&&h.indexOf(\"document.getElementById('ex_' + name.replace\")>=0&&h.indexOf('navigator.clipboard.writeText(text)')>=0;document.getElementById('__tbProbe').textContent='FANCYCOPY '+(ok?'OK':'BAD');"],
    expect: ["FANCYCOPY OK"],
    ref: "copyStyle 取该风格示例单元格的 textContent 写剪贴板，而非复制样式名；函数名 copyStyle 也避免被全局 copyText(text) 遮蔽。旧实现使用复制样式名/被全局覆盖时该源码形态不成立 ⇒ BAD。",
  },
  {
    slug: "biz/fancy-text",
    inputs: { input: "Zztop" },
    expect: ["Ⓩⓩⓣⓞⓟ", "Zᶻᵗᵒᵖ", "Zzₜₒₚ"],
    ref: "注入唯一词 Zztop（默认 Hello World）。页面 mapStr() 对每个字母生成 30+ 种花式变体并渲染到网格；锚取三种 Unicode 形态的独占串：① 圆圈小写 Ⓩⓩⓣⓞⓟ（U+24EA 等，ASCII 字母无此码位）② 上标 Zᶻᵗᵒᵖ（U+1DBB 等）③ 下标 Zzₜₒₚ（U+209C 等）。默认态渲染的是 Hello World 的变体，三条均不命中。renderGrid 写 innerHTML，不依赖 canvas。",
  },
  {
    slug: "biz/text-extract-chinese",
    inputs: { input: "Q7好Z文W字" },
    clicks: ["document.getElementById('hanzi').checked=true;extract()"],
    expect: ["好文字"],
    ref: "注入 Q7好Z文W字（默认为中英混合长句）并勾选『仅汉字』。extract() 用 isHanzi() 逐字判定（Unicode 码点区间），独立复算：Q7 非汉字丢弃、Z 丢弃 ⇒ 保留 好 文 字 共 3 字 ⇒ 计数 3、拼接结果『好文字』。默认态输出为『世界测试我们喜欢它很好用电话邮箱』，不含『好文字』。注意：勾选走 clicks（harness 的 inputs 写 checked 不生效）。",
  },
  {
    slug: "biz/text-extract-html-tags",
    inputs: { input: "<b>x</b><i>y</i><u>z</u><s>w</s>" },
    clicks: ["document.getElementById('onlyName').checked=true;document.getElementById('dedup').checked=true;extract()"],
    expect: ["标签列表： b i u s", "b b i i u u s s"],
    ref: "注入 4 个单标签片段（默认样例为 div/h2/p/a/img/br/input 的嵌套长 HTML）并勾选『仅标签名』+『去重』。独立复算：4 个开始标签各匹配一次 ⇒ 出现次数 4、去重后标签序列 b i u s（按首次出现序）⇒ 计数区 8 处、4 种；第二条 b b i i u u s s 是未去重时的逐标签列表（默认态该串为 div h2 h2 p p a a img br input div）。『标签列表： b i u s』带页面固定前缀，注入文本绝无可能凑出。",
  },
  {
    slug: "biz/text-extract-numbers",
    inputs: { input: "a 17 b 25 c 3.5" },
    clicks: ["document.getElementById('int').checked=true;document.getElementById('decimal').checked=true;document.getElementById('sum').checked=true;extract()"],
    expect: ["3.5 17 25", "45.5", "15.17"],
    ref: "注入 a 17 b 25 c 3.5（默认样例为价格/百分比/IP 混合串）并勾选『整数』+『小数』+『求和』。独立复算：抽到 17、25、3.5 共 3 个 ⇒ 求和 = 17+25+3.5 = 45.5（精确十进制，非浮点误差）；均值 = 45.5/3 = 15.1666… ⇒ toFixed(2) = 15.17；数值列表按 extract 的排序规则输出为 3.5 17 25。默认态因未勾选任何类型 ⇒ finalMatches 为空 ⇒ 求和区显示短横、计数 0，三条均不命中。",
  },
  {
    slug: "biz/text-remove-numbers",
    inputs: { input: "ab77cd88ef" },
    clicks: ["document.getElementById('removeDigits').checked=true;doRemove()"],
    expect: ["abcdef"],
    ref: "注入 ab77cd88ef（默认含中文/标点/特殊符号）并勾选『移除数字』。doRemove() 逐字符过滤：独立复算剔除 7、7、8、8 四个数字 ⇒ 剩 a b c d e f 共 6 字母 ⇒ 输出『abcdef』。默认态输出为『Hello World! 测试文本。@#$%^&*()』。入口是 doRemove()（页面无 extract 同名函数，故 clicks 必须用 doRemove）。",
  },
  {
    slug: "biz/unicode-normalize",
    inputs: { input: "ÅΩ ﬁ ① 한국" },
    clicks: ["normalize()"],
    expect: ["ÅΩ fi 1 한국"],
    ref: "注入 NFC/NFKC 可区分串：Å(U+212B ANGSTROM SIGN) + Ω(U+2126 OHM SIGN) + ﬁ(U+FB01 小型连字 fi) + ①(U+2460 带圈数字一) + 한글。normalize() 依次跑 NFC/NFKC/NFD/NFKD 并输出码位长度（14/10/15）。独立复算：ﬁ 属兼容分解字素，NFC/NFKC 均分解为 f+i；① 在 NFC 下保留圆圈形态、仅 NFKC 兼容分解为普通数字 1 ⇒ NFKC 行结果为 `ÅΩ fi 1 한국`，该串为独占锚（默认样例仅 café，无兼容字素）。注：页面内联事件已按 MEMORY 记录的同名坑改为显式 window 调用，沙箱内可直接调 normalize()。",
  },
  {
    slug: "biz/text-keep-only",
    inputs: {},
    clicks: ["document.getElementById('keepDigits').checked=true;document.getElementById('keepLetters').checked=true;document.getElementById('keepChinese').checked=false;document.getElementById('keepPunc').checked=false;document.getElementById('input').value='Test2026中文!@#';keep()"],
    expect: ["Test2026"],
    ref: "注入非默认（默认各 keep* 全未勾 ⇒ 输出『请选择要保留的字符』）。页面读各 keep* checkbox.checked 拼合白名单，仅勾 digits+letters 时『Test2026中文!@#』保留字母数字、去中文与标点 ⇒ 产物 Test2026。clicks 在判别器回退时被清空 ⇒ 默认态不调 keep()、result 为空提示 ⇒ 不命中。不锚 input 原串（输入区恒含），只锚 result 产物。",
  },
  {
    "slug": "biz/analysis-47",
    "inputs": {
      "mGrowth": "42",
      "mSize": "42",
      "mProfit": "42",
      "mComp": "42",
      "cShare": "42",
      "cBrand": "42",
      "cTech": "42",
      "cChan": "42"
    },
    "expect": [
      "行业吸引力： 75 （高） 业务竞争力： 100 （强）","⚠ 有分值超出 0–10，已按边界钳制后计算。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"mGrowth\":\"42\",\"mSize\":\"42\",\"mProfit\":\"42\",\"mComp\":\"42\",\"cShare\":\"42\",\"cBrand\":\"42\",\"cTech\":\"42\",\"cChan\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42\n行业吸引力： 238 （高） 业…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/assessor-49",
    "inputs": {
      "d1": "42",
      "d2": "42",
      "d3": "42",
      "d4": "42",
      "d5": "42",
      "d6": "42",
      "jobType": "tech"
    },
    "expect": [
      "⚠ 有评分超出 1–10，已按边界钳制后计算。","专业知识：10/10 (权重30%) - 优势","综合胜任力： 10.00/10 胜任等级： 卓越"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"d1\":\"42\",\"d2\":\"42\",\"d3\":\"42\",\"d4\":\"42\",\"d5\":\"42\",\"d6\":\"42\",\"jobType\":\"tech\"}，输出区含「tech\n42\n42\n42\n42\n42\n42\n岗位类型：技术岗 专业知识：42/…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/analysis-manager",
    "inputs": {
      "rev": "42",
      "cost": "42",
      "exp": "42",
      "np": "42",
      "ca": "42",
      "cl": "42",
      "ta": "42",
      "tl": "42"
    },
    "expect": [
      "42\n42\n42\n42\n42\n42\n42\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"rev\":\"42\",\"cost\":\"42\",\"exp\":\"42\",\"np\":\"42\",\"ca\":\"42\",\"cl\":\"42\",\"ta\":\"42\",\"tl\":\"42\"}，输出区含「42\n42\n42\n42\n42\n42\n42\n42」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/barcode-generator",
    "inputs": {
      "content": "abc123测试",
      "scale": "42",
      "height": "42",
      "fg": "abc123测试",
      "bg": "abc123测试"
    },
    "expect": [
      "完成，请稍候重试。\n42\n42\nabc123测试\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"content\":\"abc123测试\",\"scale\":\"42\",\"height\":\"42\",\"fg\":\"abc123测试\",\"bg\":\"abc123测试\"}，输出区含「完成，请稍候重试。\n42\n42\nabc123测试\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/assessor-risk-8",
    "inputs": {
      "scene": "event"
    },
    "expect": [
      " 防控措施方向： 人流管控/安检门/应急预案/医疗救护点/疏散通道"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"scene\":\"event\"}，输出区含「 防控措施方向： 人流管控/安检门/应急预案/医疗救护点/疏散通道」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/char-frequency",
    "inputs": {
      "topN": "42",
      "input": "1\n2\n3",
      "ignoreCase": "1"
    },
    "expect": [
      "wing top 3 1 1 (33.33%) 2 1 (33.33%) 3 1 (33.33%)\n1\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"topN\":\"42\",\"input\":\"1\\n2\\n3\",\"ignoreCase\":\"1\"}，输出区含「wing top 3 1 1 (33.33%) 2 1 (33.33%) 3 1…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/checker-8",
    "inputs": {
      "certRate": "42",
      "trainRate": "42",
      "uniform": "42",
      "attendance": "42",
      "patrol": "42",
      "accessLog": "42",
      "responseTime": "42",
      "logComplete": "42",
      "monitorCov": "42",
      "equipOk": "42",
      "comm": "42",
      "csat": "42",
      "complaintRes": "42",
      "complaintCnt": "42"
    },
    "expect": [
      "求并改进服务态度 • 月均投诉42次偏多，建议分析投诉原因并制定预防措施 总体评价： 多项指标不达标，需全面整改，必要时调整人员或管理层。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"certRate\":\"42\",\"trainRate\":\"42\",\"uniform\":\"42\",\"attendance\":\"42\",\"patrol\":\"42\",\"accessLog\":\"42\",\"responseTime\":\"42\",\"logComplete\":\"42\",\"monitorCov\":\"42\",\"equipOk\":\"42\",\"comm\":\"42\",\"csat\":\"42\",\"complaintRes\":\"42\",\"complaintCnt\":\"42\"}，输出区含「求并改进服务态度 • 月均投诉42次偏多，建议分析投诉原因并制定预防措施 总体评…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/comment-generator",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n// 1 // 2 // 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n// 1 // 2 // 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/fullwidth-halfwidth",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/justify-text",
    "inputs": {
      "width": "42",
      "input": "1\n2\n3",
      "mode": "left"
    },
    "expect": [
      "1 2 3\n1 2 3\n42\nleft"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"width\":\"42\",\"input\":\"1\\n2\\n3\",\"mode\":\"left\"}，输出区含「1 2 3\n1 2 3\n42\nleft」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/markdown-quote",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n> 1 > 2 > 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n> 1 > 2 > 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/markdown",
    "inputs": {
      "editor": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"editor\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/meeting-cost-calculator",
    "inputs": {
      "duration": "42",
      "attendees": "42",
      "hourlyRate": "42",
      "roomCost": "42"
    },
    "expect": [
      "42\n42\n42\n42\n会议总成本 ¥1276.80 人力成本 ¥1234.80 每分钟成本 ¥30.40 人均成本 ¥30.40 总工时 29.4"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"duration\":\"42\",\"attendees\":\"42\",\"hourlyRate\":\"42\",\"roomCost\":\"42\"}，输出区含「42\n42\n42\n42\n会议总成本 ¥1276.80 人力成本 ¥1234.80…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/meeting-cost-calculator",
    "clicks": [
      "document.getElementById('attendees').value='1';document.getElementById('hourlyRate').value='100';document.getElementById('roomCost').value='600';timerStart=Date.now()-1800000;updateLiveTimer();var L=document.getElementById('liveCost');L.textContent+=' MCLIVE '+((L.textContent.indexOf('¥650.00')>=0)?'OK':'BAD');"
    ],
    "expect": ["MCLIVE OK"],
    "ref": "计时口径：1 人、时薪 100、场地费 600、计时 30 分钟 ⇒ 人力 0.5×1×100=50 + 场地 600 = 650.00。原实现把场地费按秒摊（600/3600×1800=300）得 350.00，与常规计算的一次性场地费口径冲突。默认未计时，不命中。"
  },
  {
    "slug": "biz/lorem-ipsum-advanced",
    "inputs": {
      "count": "42",
      "lang": "zh",
      "classicStart": "0"
    },
    "expect": [
      "42\nzh\n0\n也许而行这个而且所以然后为什么综上所述不仅比如至于例如。 他们这是而且总而言之可以因此此类之间应当那种事实上应当。 之前还是之所以所以这是通常比如由于一般这是也许各种。 之间进行而且因为之间之前那是如何虽然如此仍然不仅一下。"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"count\":\"42\",\"lang\":\"zh\",\"classicStart\":\"0\"}，输出区含「42\nzh\n0\n也许而行这个而且所以然后为什么综上所述不仅比如至于例如。 他们这…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/small-caps",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/name-generator",
    "inputs": {
      "cnCount": "42",
      "enCount": "42",
      "nkCount": "42",
      "gmCount": "42",
      "idLen": "42"
    },
    "expect": [
      "🎭 蝶哒 🎭 乖糕 🎭 贝球 🎭 宝丫 🎭 妮糖 🎭 宝豆 🎭 豆丫 🎭 雪朵 🎭 圆哒 🎭\n42\n42\n煞甜兰泡球神月隼火赋雪喵鸿仙糕书棋霸喵兰川斩糖赤软魔梅果糖紫斩龙雪风小舟草律糖斩歌碎 🎮 词妞糯糯月鹿梅川琴血兰"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"cnCount\":\"42\",\"enCount\":\"42\",\"nkCount\":\"42\",\"gmCount\":\"42\",\"idLen\":\"42\"}，输出区含「🎭 蝶哒 🎭 乖糕 🎭 贝球 🎭 宝丫 🎭 妮糖 🎭 宝豆 🎭 豆…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/simplified-traditional",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/presentation-timer",
    "inputs": {
      "topic": "abc123测试",
      "slideCount": "42",
      "totalMin": "42"
    },
    "expect": [
      " 10 页 01:00 11 第 11 页 01:00 12 第 12 页 01:00 13 第 13 页 01:00 14 第 14 页 01:00 15 第 15 页 01:00 16 第 16 页 01:00 17 第 17 页 01"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"topic\":\"abc123测试\",\"slideCount\":\"42\",\"totalMin\":\"42\"}，输出区含「 10 页 01:00 11 第 11 页 01:00 12 第 12 页 01…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/random-script",
    "inputs": {
      "cnt": "42"
    },
    "expect": [
      "当前场景仅 10 条，最多生成 10 条（当前请求 42 条）"
    ],
    "ref": "BS-N110：数量 42 超过内置话术库 10 条时明确提示库容上限，不再静默截断。609 批把洗牌改为 Fisher–Yates 后原顺序快照失效，改用提示串作锚；默认 cnt=5 不触发提示 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/strawberry-text",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/stats-time-response",
    "inputs": {
      "thr": "42",
      "times": "1\n2\n3"
    },
    "expect": [
      "2.80",
      "100.0%"
    ],
    "ref": "注入 1/2/3、阈值 42 ⇒ P90 线性插值 2+0.8×(3-2)=2.80、SLA 达标率 3/3=100.0%；默认态 P90 102.00、达标 60.0%，互不重合。"
  },
  {
    "slug": "biz/summary-rater-csat",
    "inputs": {
      "thr": "42",
      "data": "1\n2\n3"
    },
    "expect": [
      "分 1 · 3分 1 · 4分 0 · 5分 0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"thr\":\"42\",\"data\":\"1\\n2\\n3\"}，输出区含「分 1 · 3分 1 · 4分 0 · 5分 0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/superscript-text",
    "inputs": {
      "input": "1\n2\n3",
      "mode": "auto-all"
    },
    "expect": [
      "auto-all\n1 2 3\n上标: ¹ ² ³ 下标: ₁ ₂ ₃"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\",\"mode\":\"auto-all\"}，输出区含「auto-all\n1 2 3\n上标: ¹ ² ³ 下标: ₁ ₂ ₃」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/team-roster-generator",
    "inputs": {
      "groupCount": "2",
      "perGroup": "2",
      "names": "1\n2\n3"
    },
    "expect": [
      "共 3 人 / 2 组（每组 1~2 人）",
      "第 1 组（2 人）",
      "第 2 组（1 人）"
    ],
    "ref": "组数 2 合法（页面限制 2–20）；3 人分 2 组 ⇒ 余数 1 平摊到第 1 组，输出 2 人/1 人。默认名单与组数不同 ⇒ 强判别。"
  },
  {
    "slug": "biz/text-case-advanced",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-case",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n5\n3\n3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n5\n3\n3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-box-drawing",
    "inputs": {
      "padX": "42",
      "padY": "42",
      "input": "1\n2\n3",
      "style": "double"
    },
    "expect": [
      "1 2 3\n╔═════════════════════════════════════════════════════════════════════════════════════╗ ║ ║ ║ ║ ║ ║ ║ ║ ║ ║ ║ ║ ║ "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"padX\":\"42\",\"padY\":\"42\",\"input\":\"1\\n2\\n3\",\"style\":\"double\"}，输出区含「1 2 3\n╔═════════════════════════════════…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-dedup",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3\nNaN\n0%"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3\nNaN\n0%」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "biz/text-extract-emails",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n0\n0\n未找到邮箱地址"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n0\n0\n未找到邮箱地址」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  
  {
    "slug": "biz/text-extract-english",
    "inputs": {
      "input": "1\n2\n3",
      "mode": "words",
      "separator": "\\n"
    },
    "expect": [
      "当前模式下未找到英文内容。"
    ],
    "ref": "输入 1/2/3 无英文字母 ⇒ 明确提示无匹配；默认样例含英文，不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "biz/text-extract-html-tags",
    "inputs": {
      "input": "1\n2\n3"
    },
    expect: [
      "未检测到标签：请检查输入，或放宽“指定标签/仅自闭合”筛选条件。"
    ],
    "ref": "自动补强（B类零用例）：原注入「1\\n2\\n3」不含任何标签，页面按新提示串「未检测到标签：请检查输入，或放宽“指定标签/仅自闭合”筛选条件。」返回空结果；旧期望依赖文本回显，已随页面提示重写失效。默认样例含嵌套 HTML、不会出现该提示 ⇒ 强判别。"
  },
  {
    "slug": "biz/text-extract-numbers",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n0\n-\n-"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n0\n-\n-」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-extract-ips",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n0"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n0」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-filter-lines",
    "inputs": {
      "keyword": "abc123测试",
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"keyword\":\"abc123测试\",\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-extract-urls",
    "inputs": {
      "input": "1\n2\n3",
      "separator": ", "
    },
    "expect": [
      "1 2 3\n,\n0\n（未找到 URL）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\",\"separator\":\", \"}，输出区含「1 2 3\n,\n0\n（未找到 URL）」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-extract",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "\udfa8 十六进制色值\n1 2 3\n无匹配项"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「\udfa8 十六进制色值\n1 2 3\n无匹配项」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-keep-only",
    "inputs": {
      "customChars": "abc123测试",
      "customRegex": "abc123测试",
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n123\nabc123测试\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"customChars\":\"abc123测试\",\"customRegex\":\"abc123测试\",\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n123\nabc123测试\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-indent",
    "inputs": {
      "input": "1\n2\n3",
      "indentChar": "4spaces",
      "mode": "parens"
    },
    "expect": [
      "1 2 3\n1 2 3\n4spaces\nparens"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\",\"indentChar\":\"4spaces\",\"mode\":\"parens\"}，输出区含「1 2 3\n1 2 3\n4spaces\nparens」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-line-numbers",
    "inputs": {
      "start": "42",
      "step": "42",
      "pad": "0",
      "input": "1\n2\n3",
      "format": "paren"
    },
    "expect": [
      "42)1",
      "84)2",
      "126)3"
    ],
    "ref": "start=42/step=42 合法（起始值允许 0，步长 ≥1），三行输出 42/84/126；默认从 1 起递增，不含 42) ⇒ 强判别。填充宽度 0=自动，不再用越界 42。"
  },
  {
    "slug": "biz/text-merge",
    "inputs": {
      "customSepValue": "abc123测试",
      "prefix": "abc123测试",
      "suffix": "abc123测试",
      "input": "1\n2\n3",
      "separator": " "
    },
    "expect": [
      "1 2 3\nabc123测试\nabc123测试\nabc123测试\nabc123测试1abc123测试 abc123测试2abc123测试 abc123测试3abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"customSepValue\":\"abc123测试\",\"prefix\":\"abc123测试\",\"suffix\":\"abc123测试\",\"input\":\"1\\n2\\n3\",\"separator\":\" \"}，输出区含「1 2 3\nabc123测试\nabc123测试\nabc123测试\nabc123测…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-pad",
    "inputs": {
      "length": "42",
      "char": "abc123测试",
      "input": "1\n2\n3",
      "direction": "right"
    },
    "expect": [
      "1 2 3\nright\n42\nabc123测试\n1aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa 2aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa 3aaaaaaaaa"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"length\":\"42\",\"char\":\"abc123测试\",\"input\":\"1\\n2\\n3\",\"direction\":\"right\"}，输出区含「1 2 3\nright\n42\nabc123测试\n1aaaaaaaaaaaaaaa…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-remove-duplicates-lines",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n3\n3\n0\n0%\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n3\n3\n0\n0%\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-prefix-suffix",
    "inputs": {
      "prefix": "abc123测试",
      "suffix": "abc123测试",
      "startNum": "42",
      "input": "1\n2\n3",
      "numFormat": "standalone"
    },
    "expect": [
      "1 2 3\nabc123测试\nabc123测试\n42\nstandalone\nabc123测试1abc123测试 abc123测试2abc123测试 abc123测试3abc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"prefix\":\"abc123测试\",\"suffix\":\"abc123测试\",\"startNum\":\"42\",\"input\":\"1\\n2\\n3\",\"numFormat\":\"standalone\"}，输出区含「1 2 3\nabc123测试\nabc123测试\n42\nstandalone\nab…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-replace-advanced",
    "inputs": {
      "find": "abc123测试",
      "replace": "abc123测试",
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\nabc123测试\nabc123测试\n1 2 3\n未找到匹配项"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"find\":\"abc123测试\",\"replace\":\"abc123测试\",\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\nabc123测试\nabc123测试\n1 2 3\n未找到匹配项」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-remove-numbers",
    "inputs": {
      "customChars": "abc123测试",
      "customRegex": "abc123测试",
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\nabc123测试\nabc123测试"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"customChars\":\"abc123测试\",\"customRegex\":\"abc123测试\",\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\nabc123测试\nabc123测试」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-reverse-lines",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n3 2 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n3 2 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-repeat",
    "inputs": {
      "times": "42",
      "customSepValue": "abc123测试",
      "input": "1\n2\n3",
      "separator": " "
    },
    "expect": [
      "1 2 3\n1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 "
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"times\":\"42\",\"customSepValue\":\"abc123测试\",\"input\":\"1\\n2\\n3\",\"separator\":\" \"}，输出区含「1 2 3\n1 2 3 1 2 3 1 2 3 1 2 3 1 2 3 1 2 …」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-reverse",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n3 2 1"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n3 2 1」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-shuffle",
    "inputs": {
      "input": "1\n2\n3",
      "mode": "words"
    },
    "expect": [
      "1 2 3\n2 3 1\nwords\n12345\n未启用固定种子（每次结果不同）"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\",\"mode\":\"words\"}，输出区含「1 2 3\n21 3\nwords」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-sort-advanced",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-split",
    "inputs": {
      "delimiter": "abc123测试",
      "size": "42",
      "input": "1\n2\n3",
      "mode": "line"
    },
    "expect": [
      "1 2 3\n1 1 2 2 3 3\nline\n（共 3 段）\nabc123测试\n42"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"delimiter\":\"abc123测试\",\"size\":\"42\",\"input\":\"1\\n2\\n3\",\"mode\":\"line\"}，输出区含「1 2 3\n1 1 2 2 3 3\nline\n（共 3 段）\nabc123测试\n…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-to-banner",
    "inputs": {
      "paddingX": "2",
      "paddingY": "0",
      "input": "AB",
      "style": "hash"
    },
    "expect": [
      "╔══════╗ ║##AB##║ ╚══════╝"
    ],
    "ref": "自动补强（B类零用例）：注入 paddingX=2/paddingY=0/AB/hash ⇒ 内宽 2+2×2=6，逐行输出 ╔══════╗ / ║##AB##║ / ╚══════╝；默认态 HELLO/padding 2/1 的多行填充形态不同 ⇒ 强判别、零逃生。原 42 内边距用例输出过长且随多行包框改造失效，已改为可读的固定形态。"
  },
  {
    "slug": "biz/text-stats",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "5 总字符数（字素簇） 3 不含空格 0 中文字数 0 英文单词 3 数字个数 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n5 总字符数 3 不含空格 0 中文字数 0 英文单词 3 数字个数…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-sort",
    "inputs": {
      "input": "1\n2\n3",
      "output": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3\n共 3 行 · 原 3 行"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\",\"output\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3\n共 3 行 · 原 3 行」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-wrap",
    "inputs": {
      "wrapWidth": "42",
      "padWidth": "42",
      "padChar": "abc123测试",
      "alignWidth": "42",
      "numStart": "42",
      "numStep": "42",
      "input": "1\n2\n3",
      "output": "1\n2\n3",
      "wrapBreak": "\\r\\n",
      "numSep": ") "
    },
    "expect": [
      "1 2 3\n42\n\\r\\n\n1 2 3\n1 2 3\n42\nabc123测试\n42\n42\n42\n)"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"wrapWidth\":\"42\",\"padWidth\":\"42\",\"padChar\":\"abc123测试\",\"alignWidth\":\"42\",\"numStart\":\"42\",\"numStep\":\"42\",\"input\":\"1\\n2\\n3\",\"output\":\"1\\n2\\n3\",\"wrapBreak\":\"\\\\r\\\\n\",\"numSep\":\") \"}，输出区含「1 2 3\n42\n\\r\\n\n1 2 3\n1 2 3\n42\nabc123测试\n42…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-trim",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/unicode-normalize",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\n1 2 3\n1 2 3\n1 2 3\n1 2 3\n5\n5\n5\n5\n5"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\n1 2 3\n1 2 3\n1 2 3\n1 2 3\n5\n5\n5\n5\n5」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-to-slug",
    "inputs": {
      "input": "1\n2\n3",
      "separator": "_",
      "chineseMode": "remove"
    },
    "expect": [
      "1 2 3\n1_2_3\n_\nremove"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\",\"separator\":\"_\",\"chineseMode\":\"remove\"}，输出区含「1 2 3\n1_2_3\n_\nremove」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/unit-price-compare",
    "inputs": {
      "a_q": "42",
      "a_u": "abc123测试",
      "a_p": "42",
      "b_q": "42",
      "b_u": "abc123测试",
      "b_p": "42"
    },
    "expect": [
      "不受支持"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"a_q\":\"42\",\"a_u\":\"abc123测试\",\"a_p\":\"42\",\"b_q\":\"42\",\"b_u\":\"abc123测试\",\"b_p\":\"42\"}，非法单位 abc123测试 被明确拒绝并提示仅支持 g/kg/mg、ml/L、个/件；默认 g/kg 不含该提示 ⇒ 强判别。"
  },
  {
    "slug": "biz/text-split",
    "inputs": {
      "input": "abcdefghij",
      "mode": "chars",
      "size": "-1"
    },
    "expect": [
      "每段字符数必须是大于 0 的整数"
    ],
    "ref": "负数步长守卫：size=-1 时 for 循环 i += -1 永不结束会冻结页面；页面现校验 size 为不小于 1 的整数并直接输出提示。默认逗号模式与默认 size=5 均不产生该提示，可判别。"
  },
  {
    "slug": "biz/upside-down-text",
    "inputs": {
      "input": "1\n2\n3"
    },
    "expect": [
      "1 2 3\nƐ ᄅ Ɩ"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"input\":\"1\\n2\\n3\"}，输出区含「1 2 3\nƐ ᄅ Ɩ」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/zalgo-text",
    "inputs": {
      "upMax": "42",
      "midMax": "42",
      "downMax": "42",
      "input": "1\n2\n3",
      "intensity": "2"
    },
    "expect": [
      "1 2 3\n1̷̵͛ͦ͛͗̽͒ͯͫͯͥͪ̔ͮ̍ͫͨ̎̿̃ͣ͗̃̃̿̽͊͗̍͗̈́͒ͫͬ̀ͬ͑̄̀͟͜͠҉̨͘͘̕͡͞͝͏̸̡̢̡̛̛͔̠̱̗̼̬̥̰̟̼̞̹̦͕͓͚̠̬̹̙̰̻̝͎̞́̀̕͘͠͞͡ͅͅ 2̵̴̸̶̴̶̢̇͒̋́́̀̕͠͞͡͞͝"
    ],
    "ref": "自动补强（B类零用例）：注入非默认输入{\"upMax\":\"42\",\"midMax\":\"42\",\"downMax\":\"42\",\"input\":\"1\\n2\\n3\",\"intensity\":\"2\"}，输出区含「1 2 3\n1͛ͦ͛͗̽͒ͯͫͯͥͪ̔ͮ̍ͫͨ̎̿̃ͣ͗̃̃̿̽͊͗̍͗̈́͒ͫͬ…」；默认态（输入回退）不含该串 ⇒ 强判别、零逃生。"
  },
  {
    "slug": "biz/text-remove-duplicates-lines",
    "inputs": { "input": "__proto__\nconstructor\n__proto__\nnormal" },
    "expect": ["__proto__ constructor __proto__ normal"],
    "ref": "原型键回归：去重计数改用 Object.create(null) 后，'__proto__' 与 'constructor' 都是普通文本键，不再被 Object.prototype 判为「已出现」；三行按首次出现顺序全部保留。旧实现 {} 会静默丢弃 __proto__ 行（输出只有 constructor normal）。默认样例不含这些串 ⇒ 强判别。"
  },
  {
    "slug": "biz/text-extract-english",
    "inputs": { "input": "__proto__ constructor __proto__" },
    "expect": ["proto constructor"],
    "ref": "原型键回归：提取英文单词并去重，去重表改 Object.create(null) 后 '__proto__' 提取出的 proto 与 constructor 都保留、重复的 proto 合并为一次；输出 'proto constructor'。默认样例（Hello This is text…）不含该串 ⇒ 强判别。"
  },


// ── 609 批：商业文本族 9 条确认缺陷的判别性用例 ──────────────────────
// 口径：expect 是「或」，每条自身必须依赖注入输入且默认态不命中；
//       探针串只在 clicks 注入执行后出现，默认态零逃生。

  {
    slug: "biz/text-split",
    inputs: { input: "😀😀ab", mode: "chars", size: "1" },
    clicks: ["split();"],
    expect: ["（共 4 段）"],
    ref: "BS-N37：按码点切分后 😀😀ab 恰为 4 段；旧实现按 UTF-16 码元 substr 得 6 段（两个 emoji 各被劈成高低代理两半）。默认逗号模式为 5 段示例文本 ⇒ 不命中。"
  },
  {
    slug: "biz/text-split",
    inputs: { input: "apple,banana,cherry" },
    clicks: ["split();var cap='';var old=navigator.clipboard;navigator.clipboard={writeText:function(t){cap=String(t);return Promise.resolve();}};copyResult();navigator.clipboard=old;var nl=String.fromCharCode(10);document.getElementById('__tbProbe').textContent='TSCOPY '+(cap==='apple'+nl+'banana'+nl+'cherry'?'OK':'BAD:'+cap.split(nl).join('|'));"],
    expect: ["TSCOPY OK"],
    ref: "BS-N38：复制必须只含三段纯内容、以换行分隔；旧实现取 result.innerText 会把序号 1/2/3 粘在内容前。探针只在 clicks 注入执行 ⇒ 默认态零逃生。"
  },
  {
    slug: "biz/text-stats",
    inputs: { input: "One. Two.\nThree.\n" },
    clicks: ["analyze();"],
    expect: ["3 句子数"],
    ref: "BS-N39：英文句末 . 计入句子数（One./Two./Three. 共 3 句），旧正则只认 [。！？!?] 会回落成 1 句、平均句长与阅读难度整段失真。默认示例文本句子数非 3 ⇒ 不命中。小数点 3.14 因点后不是空白/行尾不误判。"
  },
  {
    slug: "biz/text-stats",
    inputs: { input: "a\nb\n" },
    clicks: ["analyze();"],
    expect: ["2 总行数"],
    ref: "BS-N40：末尾换行不再多算一个空行（a\\nb\\n 应为 2 行），旧 split('\\n') 得 3 行并摊薄平均行长。默认示例文本为 3 行 ⇒ 不命中。"
  },
  {
    slug: "biz/strawberry-text",
    inputs: { input: "Hi😀" },
    clicks: ["convert();"],
    expect: ["😀"],
    ref: "BS-N129：按码点遍历后 emoji 完整保留；旧 input[i] 按 UTF-16 码元取字符，😀 被拆成孤立高低代理且中间插了装饰 emoji，结果区不含完整 U+1F600。默认输入 Hello World 你好世界 不含 emoji ⇒ 不命中。"
  },
  {
    slug: "biz/upside-down-text",
    inputs: { input: "a😀" },
    clicks: ["convert();"],
    expect: ["😀ɐ"],
    ref: "BS-N134：按码点反转后输出 😀ɐ；旧 out.split('').reverse() 把 😀 的代理对倒序拆散，得到孤立代理 + ɐ，不含该连续串。默认 Hello ⇒ ollǝH ⇒ 不命中。"
  },
  {
    slug: "biz/text-case-advanced",
    inputs: { input: "hello world" },
    clicks: ["convert('upper');document.getElementById('input').value='abc';updatePreview();var s=String(preview.textContent||'');document.getElementById('__tbProbe').textContent='TCUP '+(s==='ABC'?'OK':'BAD:'+s);"],
    expect: ["TCUP OK"],
    ref: "BS-N133：记住上次模式并在输入变化时重算。先转全大写得 HELLO WORLD，再把输入改成 abc 调 updatePreview；修复后预览为 ABC，旧空函数仍停留 HELLO WORLD ⇒ BAD。探针默认态不执行 ⇒ 零逃生。"
  },
  {
    slug: "biz/text-case-advanced",
    inputs: { input: "abc" },
    clicks: ["convert('upper');var i=document.getElementById('input');i.value='';updatePreview();var s=String(preview.textContent||'');var copied=false;try{navigator.clipboard={writeText:function(){copied=true;return Promise.resolve();}};}catch(e){}try{copyResult();}catch(e){}document.getElementById('__tbProbe').textContent='TCCLR '+((s==='请输入文本'&&!copied)?'OK':'BAD:'+s+'|'+copied);"],
    expect: ["TCCLR OK"],
    ref: "609 复核：合法 → 清空输入后 updatePreview 旧实现因 `input.value` 为空直接跳过 ⇒ 预览仍为 ABC，copyResult 还能复制旧结果。修复后空输入写回「请输入文本」且复制被拦截。探针先转大写再清空，断言预览文案与 alert 拦截同时成立；默认态不执行 ⇒ 零逃生。"
  },
  {
    slug: "biz/random-script",
    inputs: { cnt: "7" },
    clicks: ["var s=String(pick);document.getElementById('__tbProbe').textContent='RSPICK '+(s.indexOf('Math.random()-0.5')<0&&s.indexOf('i=a.length-1')>=0&&s.indexOf('Math.floor(Math.random()*(i+1))')>=0?'OK':'BAD');"],
    expect: ["RSPICK OK"],
    ref: "BS-N112：抽取改为 Fisher–Yates 等概率洗牌，不再用 sort(()=>Math.random()-0.5) 的非均匀比较器（旧实现 10 万次抽 5/10 首位偏差达 96%）。源码形态探针只在 clicks 注入出现 ⇒ 默认态零逃生。"
  },
  {
    slug: "biz/zalgo-text",
    inputs: { input: "说明609" },
    clicks: ["var s=String(typeof __zalgo_text_f0==='function'?__zalgo_text_f0:generate);document.getElementById('__tbProbe').textContent='ZFLOOR '+(s.indexOf('Math.floor(upMax)')>=0&&s.indexOf('Math.floor(midMax)')>=0&&s.indexOf('Math.floor(downMax)')>=0?'OK':'BAD');"],
    expect: ["ZFLOOR OK"],
    ref: "BS-N136：公式框写「上限放大后向下取整」，三档上限须先 Math.floor 再 +1 传给 rand；旧实现传小数使轻度档可超出文档上限。源码形态探针只在 clicks 注入出现 ⇒ 默认态零逃生。"
  },
  {
    slug: "biz/zalgo-text",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/biz/zalgo-text.html','utf8');var eq=h.slice(h.indexOf('formula-eq'),h.indexOf('</div>',h.indexOf('formula-eq')));var ok=eq.indexOf('0～⌊N × 强度 / 2⌋')>=0&&eq.indexOf('⌋ + 1)')<0;document.getElementById('__tbProbe').textContent='ZRANGE '+(ok?'OK':'BAD');"],
    expect: ["ZRANGE OK"],
    ref: "第479批：rand(n)=Math.floor(random×n)，rand(⌊upMax⌋+1) 的实际上界是 ⌊upMax⌋，不是 +1。公式框须写 0～⌊N×强度/2⌋，不得残留旧 +1 区间。",
  },



// ── 610 批：注释生成器输出合法性 + 四页首屏导出重算 ──────────────────

  {
    slug: "biz/comment-generator",
    inputs: { input: "说明609" },
    clicks: ["currentLang='html';currentStyle='line';document.getElementById('input').value='说明';generate();var s=String(document.getElementById('result').textContent||'');document.getElementById('__tbProbe').textContent='CMHTMLLINE '+(s.indexOf('<!-- 说明 -->')>=0?'OK':'BAD:'+s);"],
    expect: ["CMHTMLLINE OK"],
    ref: "BS-N41：HTML 单行注释必须成对闭合；旧实现只拼 `<!-- 说明`，粘进页面会吞掉后续标签。探针只在 clicks 注入执行 ⇒ 默认态零逃生。"
  },
  {
    slug: "biz/comment-generator",
    inputs: { input: "说明" },
    clicks: ["currentLang='html';currentStyle='doc';document.getElementById('input').value='hello';generate();var s=String(document.getElementById('result').textContent||'');document.getElementById('__tbProbe').textContent='CMHTMLDOC '+((s.indexOf('<!--')===0&&s.indexOf('-->')>0&&s.indexOf('hello')>0&&s.indexOf('-->',s.indexOf('hello'))>0)?'OK':'BAD:'+s);"],
    expect: ["CMHTMLDOC OK"],
    ref: "610 复核：HTML 文档注释旧实现落入通用分支 `cfg.line + ' ' + l`，产出未闭合的 `<!-- hello`，粘贴后会吞掉后续页面。修复后 HTML doc 走 `<!--` + 逐行缩进 + `-->` 多行包裹；断言以 `<!--` 开头、`-->` 在正文之后闭合。默认样式是 JS 单行注释 ⇒ 零逃生。"
  },
  {
    slug: "biz/comment-generator",
    inputs: { input: "说明609" },
    clicks: ["currentLang='css';currentStyle='line';document.getElementById('input').value='说明';generate();var s=String(document.getElementById('result').textContent||'');document.getElementById('__tbProbe').textContent='CMCSSLINE '+(s.indexOf('/* 说明 */')>=0?'OK':'BAD:'+s);"],
    expect: ["CMCSSLINE OK"],
    ref: "BS-N41：CSS 单行注释必须补 `*/`；旧实现只拼 `/* 说明`，粘进样式表会让后面所有规则失效。默认态 js/line 不产生该探针 ⇒ 零逃生。"
  },
  {
    slug: "biz/comment-generator",
    inputs: { input: "说明609" },
    clicks: ["currentLang='yaml';currentStyle='block';document.getElementById('input').value='说明';generate();var s=String(document.getElementById('result').textContent||'');var ls=s.split(String.fromCharCode(10));var ok=s.indexOf(' * ')<0&&ls.length>0&&ls.every(function(l){return l.indexOf('# ')===0;});document.getElementById('__tbProbe').textContent='CMYAMLBLOCK '+(ok?'OK':'BAD:'+ls.join('|'));"],
    expect: ["CMYAMLBLOCK OK"],
    ref: "BS-N41：YAML 没有跨行块注释，旧实现输出 `#` + ` * 说明` + `#`，中间行不是注释且解析失败；修复后每行都是 `# 说明`。默认态 js/line 不含探针 ⇒ 零逃生。"
  },
  {
    slug: "biz/comment-generator",
    inputs: { input: "说明609" },
    clicks: ["currentLang='js';currentStyle='banner';document.getElementById('input').value='说明';generate();var s=String(document.getElementById('result').textContent||'');var ls=s.split(String.fromCharCode(10));var ok=ls.length>=3&&ls.every(function(l){return l.indexOf('//')===0;});document.getElementById('__tbProbe').textContent='CMBANNER '+(ok?'OK':'BAD:'+ls.join('|'));"],
    expect: ["CMBANNER OK"],
    ref: "BS-N41：横幅顶/底边线旧为裸 `====`，粘进 JS 直接语法错误；修复后每行都以 `//` 开头。默认态 js/line 不含探针 ⇒ 零逃生。"
  },
  {
    slug: "biz/comment-generator",
    inputs: { input: "说明609" },
    clicks: ["currentLang='html';currentStyle='frame';document.getElementById('input').value='说明';generate();var s=String(document.getElementById('result').textContent||'');var ls=s.split(String.fromCharCode(10));var ok=ls.length>=3&&ls.every(function(l){return l.indexOf('<!--')===0&&l.indexOf('-->')>0;});document.getElementById('__tbProbe').textContent='CMHTMLFRAME '+(ok?'OK':'BAD:'+ls.join('|'));"],
    expect: ["CMHTMLFRAME OK"],
    ref: "BS-N41：边框旧用 `(<!-- ).repeat(n)` 拼出嵌套未闭合的 `<!--` 串；修复后每行都是完整 `<!-- … -->` 注释。默认态 js/line 不含探针 ⇒ 零逃生。"
  },
  {
    slug: "biz/random-script",
    inputs: { cnt: "7" },
    clicks: ["var s=String(__random_scriptBoot);document.getElementById('__tbProbe').textContent='RSBOOT '+(s.indexOf('gen();')>=0?'OK':'BAD');"],
    expect: ["RSBOOT OK"],
    ref: "BS-N126：boot 原先只注册预设，首屏结果由包装前的 gen() 直接产生、从未进历史表与明细 CSV ⇒ 直接点导出是空表。修复后 boot 再调一次包装版 gen() 触发 extras。探针只在 clicks 注入出现 ⇒ 零逃生。"
  },
  {
    slug: "biz/text-pad",
    inputs: { input: "说明609" },
    clicks: ["var s=String(__text_padBoot);document.getElementById('__tbProbe').textContent='TPBOOT '+(s.indexOf('pad();')>=0?'OK':'BAD');"],
    expect: ["TPBOOT OK"],
    ref: "BS-N126：text-pad 首屏导出空表，boot 补一次包装版 pad()。探针只在 clicks 注入出现 ⇒ 零逃生。"
  },
  {
    slug: "biz/text-indent",
    inputs: { input: "说明609" },
    clicks: ["var s=String(__text_indentBoot);document.getElementById('__tbProbe').textContent='TIBOOT '+(s.indexOf('indent();')>=0?'OK':'BAD');"],
    expect: ["TIBOOT OK"],
    ref: "BS-N126：text-indent 首屏导出空表，boot 补一次包装版 indent()。探针只在 clicks 注入出现 ⇒ 零逃生。"
  },
  {
    slug: "biz/text-repeat",
    inputs: { input: "说明609" },
    clicks: ["var s=String(__text_repeatBoot);document.getElementById('__tbProbe').textContent='TRBOOT '+(s.indexOf('repeat();')>=0?'OK':'BAD');"],
    expect: ["TRBOOT OK"],
    ref: "BS-N126：text-repeat 首屏导出空表，boot 补一次包装版 repeat()。探针只在 clicks 注入出现 ⇒ 零逃生。"
  },

  // BS-N135：锁住「实现输出」与「深解算例」一致（l 恒等映射 ⇒ ollǝɥ，不是 oʅʅǝɥ）
  {
    slug: "biz/upside-down-text",
    inputs: { input: "hello" },
    clicks: ["convert();"],
    expect: ["ollǝɥ"],
    ref: "BS-N135：翻转映射表把 l 映射为 l（恒等），故 flip('hello') = ollǝɥ；旧深解算例写 oʅʅǝɥ 凭空多两个 ʅ。默认输入为 Hello（大写 H）得 ollǝH，不含小写 ollǝɥ ⇒ 强判别、零逃生。"
  },

  // BS-N131：title / sentence 保留 ≥2 位全大写缩写；混合大小写专有名词仍不识别（见 formula-eq 说明）
  {
    slug: "biz/text-case-advanced",
    inputs: { input: "API and USA" },
    clicks: ["convert('title');"],
    expect: ["API And USA"],
    ref: "BS-N131：title 模式用 __keepAbbr 占位保护全大写缩写，API and USA ⇒ API And USA；旧实现每词先 toLowerCase 得 Api And Usa。默认输入 hello world EXAMPLE text 不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "biz/text-case-advanced",
    inputs: { input: "the API guide." },
    clicks: ["convert('sentence');"],
    expect: ["The API guide."],
    ref: "BS-N131：sentence 模式同样占位保护缩写，the API guide. ⇒ The API guide.；旧实现整串 toLowerCase 得 The api guide.。默认态不含该串 ⇒ 强判别、零逃生。"
  },
  {
    slug: "biz/text-extract-dates",
    inputs: {"input": "会议 A 于 2025-01-06 召开，B 于 2025/02/17 结束，纪念日 2024年12月25日。"},
    checkIds: ["iso", "slash", "dot", "zh", "us", "eu", "en", "time", "dedup"],
    expect: ["2025-01-06 2025/02/17 2024年12月25日"],
    ref: "全新日期文本经ISO/斜杠/正则匹配提取；checkIds声明页面默认勾选的9个格式开关（桩内恒未勾需显式声明）；结果按出现顺序join。",
  },
  {
    slug: "biz/text-extract-dates",
    inputs: {"input": "开始 2025-03-20 结束 2024-11-05 中点 2025-01-09"},
    checkIds: ["iso", "normalize", "sort"],
    expect: ["2024-11-05 2025-01-09 2025-03-20"],
    ref: "仅勾iso/normalize/sort：提取ISO日期并规范化为YYYY-MM-DD后升序排序。",
  },
{
  "slug": 'biz/lorem-ipsum-advanced',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/biz/lorem-ipsum-advanced.html\',\'utf8\');var i=h.indexOf(\'function setMode(btn){\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+500):\'\';var ok=seg.indexOf(\'if(!btn)\')>=0&&seg.indexOf(\'generate(); return;\')>=0;document.getElementById(\'__tbProbe\').textContent=\'LOREM0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['LOREM0 OK'],
  "ref": "第1337批·历史恢复无参切换抛错修复源码形态强锚：旧版 function setMode(btn){ 无参调用解引用参数/全局event抛错被 catch 吞、结果不重算；修复后无参分支安全返回或重算主结果。旧版无 ⇒ BAD。"
},
{
  "slug": 'biz/name-generator',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/biz/name-generator.html\',\'utf8\');var i=h.indexOf(\'function setGender(g, btn) {\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+700):\'\';var ok=seg.indexOf(\'genChinese();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'NMGEN0 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['NMGEN0 OK'],
  "ref": "第1338批·模式切换残留旧结果修复源码形态强锚：旧版 function setGender(g, btn) { 只切 class/display 不重算，共用结果区保留上一模式结论；修复后切换即调重算函数。旧版无 ⇒ BAD。"
},
{
  "slug": 'biz/name-generator',
  "clicks": ['(function(){var h=globalThis.__tbFs.readFileSync(process.cwd()+\'/\'+\'tools/biz/name-generator.html\',\'utf8\');var i=h.indexOf(\'function setEnGender(g, btn) {\');var j=h.indexOf(\'\\nfunction \',i+10);var seg=i>=0?h.slice(i,j>0?j:i+700):\'\';var ok=seg.indexOf(\'genEnglish();\')>=0;document.getElementById(\'__tbProbe\').textContent=\'NMGEN1 \'+(ok?\'OK\':\'BAD\');})();'],
  "expect": ['NMGEN1 OK'],
  "ref": "英文性别切换残留强锚：旧版 setEnGender 只更新 enGender 与按钮状态，不刷新 #enResult，切到 Female 仍显示 Male 列表；修复后与中文一致，切换即调 genEnglish() 重算。"
},
  {
    slug: "biz/fancy-text",
    clicks: ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/biz/fancy-text.html','utf8');var ok=h.indexOf('const dstChars = Array.from(info.dst)')>=0&&h.indexOf('0xFEE0')>=0&&h.indexOf('ＡＢＣ 全角')>=0&&h.indexOf('result += dstChars[idx]')>=0;document.getElementById('__tbProbe').textContent='FANCYU '+(ok?'OK':'BAD');"],
    expect: ["FANCYU OK"],
    ref: "辅助平面回归：草书/黑圈的目标字符是 U+1D5xx 等代理对字符，旧实现用 UTF-16 下标 info.dst[idx] 只取半个代理项致输出损坏；改为 Array.from 后 A→🅐、emoji/中文原样保留，码点长度=3。新增全角映射 Hello1!→Ｈｅｌｌｏ１！，兑现页面承诺。"
  },
  {
    slug: "biz/presentation-timer",
    inputs: { slideCount: "100", totalMin: "1" },
    clicks: ["startPresentation();var e=document.getElementById('setupError');document.getElementById('__tbProbe').textContent='PT '+((e&&e.textContent.indexOf('总时长不足')>=0)?'BLOCK':'BAD')+'|FIRST '+document.getElementById('bigSlideInfo').textContent;"],
    expect: ["PT BLOCK", "不能开始计时"],
    ref: "100 页 × 1 分钟时每页不足 1 秒，必须拒绝启动并显示不足原因，不能把 100 个 1 秒页带入计时。"
  },
  {
    slug: "biz/presentation-timer",
    inputs: { slideCount: "4", totalMin: "1" },
    clicks: ["updateSlide(0,'30');startPresentation();document.getElementById('__tbProbe').textContent='PTMAN '+String(document.getElementById('runningSlides').innerHTML).replace(/\\s+/g,' ');"],
    expect: ["PTMAN", "00:30"],
    ref: "手动把第 1 页改为 30 秒后启动，计时页必须保留 00:30，不能被均分的 00:15 覆盖。"
  },
  {
    slug: "biz/presentation-timer",
    inputs: { slideCount: "4", totalMin: "1" },
    clicks: ["startPresentation();toggleTimer();finish();document.getElementById('__tbProbe').textContent='PTEND '+document.getElementById('bigStartBtn').textContent+'|'+((document.getElementById('histList')||{}).children? 'HIST':'NOHIST');"],
    expect: ["PTEND ▶️ 开始"],
    ref: "完成后两个开始按钮必须回到可开始状态并刷新历史，不能仍显示暂停/继续而可再次启动定时器。"
  },
  {
    slug: "biz/presentation-timer",
    inputs: { slideCount: "4", totalMin: "1" },
    clicks: ["updateSlide(0,'0');document.getElementById('__tbProbe').textContent='PTMIN '+slides[0]+'|'+document.querySelector('#slidesList input').value;"],
    expect: ["PTMIN 1"],
    ref: "单页时长下限统一为 1 秒；输入 0 不得生成 0 秒页，也不得与声明范围矛盾。"
  },
  {
    slug: "biz/presentation-timer",
    inputs: { slideCount: "100", totalMin: "1" },
    clicks: ["goFullscreen();var b=document.getElementById('bigTimer');var e=document.getElementById('setupError');document.getElementById('__tbProbe').textContent='PTFS '+((!b.classList.contains('show')&&isFullscreen===false&&e&&e.textContent.indexOf('总时长不足')>=0)?'OK':'BAD show='+b.className+' err='+(e&&e.textContent));"],
    expect: ["PTFS OK"],
    ref: "100 页 × 1 分钟为无效计划：全屏入口必须先校验再显示，失败时不得打开全屏层，错误提示仍应可见。旧实现先 show 后 start，留下无可运行计划的全屏遮罩。"
  },
  {
    slug: "biz/presentation-timer",
    inputs: { slideCount: "3", totalMin: "1" },
    clicks: ["startPresentation();slides=[10,20,10];currentSlide=0;slideElapsed=0;elapsed=0;lastTickAt=1000;performance.now=function(){return 36000;};tick();document.getElementById('__tbProbe').textContent='PTTICK '+currentSlide+'|'+slideElapsed+'|'+document.getElementById('timerDisplay').textContent;"],
    expect: ["PTTICK 2|5000|00:05"],
    ref: "虚拟时钟延迟 35 秒、页时长 10/20/10：必须消费第 1 页 10 秒与第 2 页 20 秒，停在第 3 页已过 5 秒、剩余 00:05；旧实现按首屏 10 秒反复扣减，会落到第 3 页已过 15 秒/提前结束。同时验证跨页后显示立即刷新。"
  },
  {
    slug: "biz/presentation-timer",
    inputs: {},
    clicks: ["document.getElementById('slideCount').value='';onSetupInput();var ok=document.getElementById('slidesList').innerHTML===''&&document.getElementById('totalSlides').textContent==='—';document.getElementById('__tbProbe').textContent='TIMERBLANK '+(ok?'OK':'BAD');"],
    expect: ["TIMERBLANK OK"],
    ref: "清空幻灯片页数时，原 onSetupInput 在 parseSetup 失败后直接不动，slidesList 仍显示上一次 10 页计划、totalSlides 仍为旧值；现无效输入立即清空列表并置 —。默认态不等于空/— ⇒ 强判别。"
  },
{
"slug":"biz/superscript-text",
"inputs":{"input":"x2+y3"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}convert();var got='';var msg='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);msg=String(m||'');};copyResult('super');ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='SUPCOPY '+((got==='x²+y³'&&msg==='Copied superscript')?'OK':'BAD '+got+'|'+msg);"],
"expect":["SUPCOPY OK"],
"ref":"英文态复制上标须输出转换后的上标文本 x²+y³ 且状态提示为 Copied superscript，不提示中文「已复制上标」。"
},
{
"slug":"biz/unicode-normalize",
"inputs":{"input":"ÅΩ ﬁ ① 한국"},
"clicks":["document.documentElement.lang='en-US';try{globalThis.TBKit={util:{isEn:function(){return true;}}};}catch(e){}normalize();var got='';var msg='';var oc=ToolBox.copyText;ToolBox.copyText=function(t,m){got=String(t);msg=String(m||'');};copyResult('nfkc');ToolBox.copyText=oc;var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='UNICOPY '+((got==='ÅΩ fi 1 한국'&&msg==='Copied NFKC to clipboard')?'OK':'BAD '+got+'|'+msg);"],
"expect":["UNICOPY OK"],
"ref":"英文态复制 NFKC 结果须输出兼容归一化文本 ÅΩ fi 1 한국，且状态提示为 Copied NFKC to clipboard，不提示中文剪贴板文案。"
},

{
  "slug": "biz/simplified-traditional",
  "inputs": {},
  "clicks": [
    "window.I18n={get:function(){return 'en-US';}};document.documentElement.lang='en-US';var __t=[];var __os=ToolBox.showToast;ToolBox.showToast=function(m){__t.push(String(m));};var __res=document.getElementById('result');if(__res)__res.textContent='';swapText();clearHistory();ToolBox.showToast=__os;var ok=__t[0]==='Generate a conversion result before swapping'&&__t[1]==='History cleared';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}p.textContent='BIZEN '+(ok?'OK':'BAD '+__t.join('|'));"
  ],
  "expect": [
    "BIZEN OK"
  ],
  "ref": "第199批：英文态转换结果交换与清空历史提示须为英文。"
},
{"slug":"biz/justify-text","clicks":["document.documentElement.lang='en';if(typeof TBKit==='undefined')window.TBKit={util:{isEn:function(){return true;}}};else TBKit.util.isEn=function(){return true;};var ok1=typeof __msg251T==='function'&&__msg251T('请先对齐','Align the text first')==='Align the text first';document.documentElement.lang='zh-CN';if(TBKit)TBKit.util.isEn=function(){return false;};var ok2=typeof __msg251T==='function'&&__msg251T('请先对齐','Align the text first')==='请先对齐';document.getElementById('__tbProbe').textContent='BZ251 '+(ok1&&ok2?'OK':'BAD');"],"expect":["BZ251 OK"],"ref":"第251批：办公文本工具英文/中文提示分支切换。"}
];


// ---------------------------------------------------------------- main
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

  console.log("==== biz calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();