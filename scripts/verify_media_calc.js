#!/usr/bin node
"use strict";
const { runCase } = require("./verify_it_calc.js");
const CASES = [
{
  "slug": "media/assessor-25",
  "inputs": {
    "sent": "8000",
    "opened": "3200",
    "finished": "2000",
    "interact": "900",
    "readTime": "75",
    "words": "2200"
  },
  "expect": [
    "40.0% 打开率",
    "9/10"
  ],
  "ref": "sent=8000/opened=3200/finished=2000/interact=900/readTime=75/words=2200：打开率 40.0%、完读率 62.5%、互动率 28.1% 各得 3 分；阅读完成度 17.1% 未达 60% 阈值得 0 分；阅读完成度档位上限 1 分，可得分上限 3+3+3+1=10，合计 9/10=90%。"
},
{
  "slug": "media/tester-14",
  "inputs": {
    "aShow": "6000",
    "aClick": "480",
    "bShow": "6000",
    "bClick": "360"
  },
  "expect": [
    "8.00% 方案A CTR",
    "推荐采用方案A"
  ],
  "ref": "原 all_default 弱用例（A 5000/250、B 5000/380 恰等于页面默认）+ expect「建议采用方案」是阈值判定文案。改为 A 480/6000、B 360/6000：CTR 8.00% vs 6.00%，相对提升 (8−6)/8 = 25.0% ⇒ 胜出方翻转为 A（默认态 B 380/5000 = 7.60% > A 250/5000 = 5.00%，胜出方为 B）"
},
{
  "slug": "media/tester-18",
  "inputs": {
    "aShow": "3000",
    "aClick": "250",
    "bShow": "3000",
    "bClick": "150"
  },
  "expect": [
    "8.33% 标题A CTR",
    "推荐采用标题A"
  ],
  "ref": "原 all_default 弱用例（A 3000/120、B 3000/210 恰等于页面默认）+ expect「继续迭代测试」是末尾静态建议文案。改为 A 250/3000、B 150/3000：CTR 8.33% vs 5.00%，相对提升 (8.33−5.00)/8.33 = 40.0% ⇒ 胜出方翻转为标题A（默认态 A 120/3000 = 4.00% < B 210/3000 = 7.00%，B 胜）"
},
{
  "slug": "media/analysis-26",
  "inputs": {
    "data": "物流太慢，包装破损，非常失望\n质量很好，客服耐心，强烈推荐\n一般般，没什么特别感觉"
  },
  "expect": [
    "情感倾向： 整体中性",
    "正面 1 / 负面 1 / 中性 1"
  ],
  "ref": "重做为舆情情感词频：3 条 → 负面1（失望）/正面1（推荐）/中性1（一般般），倾向整体中性（默认 正面2/负面1/中性0 → 偏正面，区分）。非默认输入 + 独立复算。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {
    "data": "2000,1000,400,120"
  },
  "expect": [
    "6.00%"
  ],
  "ref": "整体转化率 = 末环节/首环节 = 120/2000 = 6.00%（独立手算）"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "1000,,300"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='FNLEMPTY '+((t.indexOf('第 2 阶段为空')>=0&&t.indexOf('30.00%')<0&&t.indexOf('30%')<0)?'OK':'BAD:'+t.slice(0,100));"],
  "expect": ["FNLEMPTY OK"],
  "ref": "连续逗号保留空阶段：1000,,300 必须报第 2 阶段为空，不得吞掉空字段后按 1000/300 算 30%。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "1000, ,300"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='FNLSPACE '+((t.indexOf('第 2 阶段为空')>=0)?'OK':'BAD:'+t.slice(0,100));"],
  "expect": ["FNLSPACE OK"],
  "ref": "带空格的空字段同样视为缺失阶段，两侧空白只裁剪不当作 0。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "1000,600,300"},
  "clicks": ["document.documentElement.lang='en-US';calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='FNLEN '+((t.indexOf('Stage')>=0&&t.indexOf('Users')>=0&&t.indexOf('Stage conversion')>=0&&t.indexOf('环节')<0&&t.indexOf('人数')<0)?'OK':'BAD:'+t.slice(0,120));"],
  "expect": ["FNLEN OK"],
  "ref": "英文态表头与指标解释必须随语言切换；修复前仅人数被译，环节转化率/流失人数/流失率/错误仍为中文。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "1000,600,300"},
  "clicks": ["document.getElementById('heatW').value='99';renderHeatmap();var bad=window.__heatValid===false;document.getElementById('heatW').value='800';renderHeatmap();var good=window.__heatValid===true;document.getElementById('__tbProbe').textContent='FNLHEAT '+((bad&&good)?'OK':'BAD bad='+bad+' good='+good);"],
  "expect": ["FNLHEAT OK"],
  "ref": "热图有效态闸门：非法宽高时 __heatValid=false 且禁止下载；参数与坐标通过校验、绘制成功后才置 true。"
},
{
  "slug": "media/tester-13",
  "inputs": {
    "title": "震惊！这个方法让你轻松月入过万",
    "platform": "toutiao"
  },
  "expect": [
    "适合今日头条"
  ],
  "ref": "注入 platform=toutiao（默认 wechat）+ 15 字标题。页面按所选平台给字数档位建议：今日头条档判定「字数适中（15字），适合今日头条」，评分 7/9、吸引力强。默认 wechat 档下 15 字属「略长」，输出为「字数略长（15字），建议精简至14字以内」、评分 6/9 ⇒ 判别力成立。⚠ 2026-10-09 harness 修正：selectedOptions[0].text 原取 option 的 value（toutiao），现按 DOM 语义取可见文本（今日头条）⇒ expect 由『适合toutiao』改为『适合今日头条』。"
}
,
{
  "slug": "media/analysis-26",
  "inputs": {"data": "服务很好，很满意\n不满意，很失望\n没有问题\n今天下雨"},
  "expect": ["整体偏正面", "正面 2 / 负面 1", "负：满意、失望", "正：问题", "无法判断"],
  "ref": "否定翻转：满意→正面；不满意被不翻转为负+失望；没有问题被没翻转为正面；今天下雨未命中→无法判断。正面2/负面1，指数=(2−1)/(3)*100≈33。"
},
{
  "slug": "media/analysis-26",
  "inputs": {"data": "满意但有问题"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='A26BAL '+((t.indexOf('中性（正负相抵）')>=0&&t.indexOf('相抵样本不计入指数')>=0&&t.indexOf('词典未命中')<0)?'OK':'BAD:'+t.slice(0,120));"],
  "expect": ["A26BAL OK"],
  "ref": "正负相抵单条：分母为 0 时必须说明相抵样本不计入指数，不得误称词典未命中（修复前 lean 固定显示无法判断（词典未命中））。"
},
{
  "slug": "media/analysis-26",
  "inputs": {"data": "今天下雨"},
  "expect": ["无法判断（词典未命中）"],
  "ref": "全部未命中时才标注词典未命中，并给出覆盖率与未命中条数。"
},
{
  "slug": "media/analysis-26",
  "inputs": {"data": "满意但有问题\n今天下雨"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='A26MIX '+((t.indexOf('相抵与未命中样本不计入指数')>=0&&t.indexOf('未命中 1 条')>=0)?'OK':'BAD:'+t.slice(0,120));"],
  "expect": ["A26MIX OK"],
  "ref": "混合相抵+未命中：指数不可计算原因同时列出两类，覆盖率如实标注未命中条数。"
},
{
  "slug": "media/analysis-26",
  "inputs": {"data": "满意"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/media/analysis-26.html','utf8');var ok=h.indexOf('Pang')<0&&h.indexOf('Salton')<0&&h.indexOf('total terms')<0&&h.indexOf('正面条数 − 负面条数')>=0;document.getElementById('__tbProbe').textContent='A26SRC '+(ok?'OK':'BAD');"],
  "expect": ["A26SRC OK"],
  "ref": "参考表公式必须与实现同源：按正/负条数之差除以二者之和；高频字为单字计数，不再声称 Pang/Lee 方法或 Salton/Buckley TF-IDF。"
},
{
  "slug": "media/assessor-25",
  "inputs": {"sent": "100", "opened": "0", "finished": "0", "interact": "0", "readTime": "0", "words": "500"},
  "expect": ["不可计算 完读率", "综合评分： 0/3（0%）", "仅有效指标参与评分"],
  "ref": "打开数 0：完读/互动/完成度均不可计算，仅打开率 0% 有效；分母 0 不再写 0% 判偏低。"
},
{
  "slug": "media/assessor-25",
  "inputs": {"sent": "100", "opened": "120", "finished": "0", "interact": "0", "readTime": "0", "words": "500"},
  "expect": ["打开数不能大于发送数"],
  "ref": "计数关系校验：打开 120 > 发送 100，清除旧结论并报错。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "10", "aClick": "1", "bShow": "10", "bClick": "2"},
  "expect": ["未达统计显著", "95% 置信区间包含 0", "暂不推荐胜出"],
  "ref": "10 次曝光 1 vs 2 点击：相对提升 100%，但 z 检验 p=0.531、CI 跨 0，不得称显著或推荐。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "1000", "aClick": "0", "bShow": "1000", "bClick": "10"},
  "expect": ["不可定义", "绝对差 +1.00", "推荐采用方案B"],
  "ref": "A CTR=0：相对提升分母为 0 显示不可定义；绝对差 +1.00pp，p=0.002 且各 1000 曝光才推荐 B。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "1000", "aClick": "5", "bShow": "1000", "bClick": "5"},
  "expect": ["两版 CTR 持平", "暂不推荐胜出"],
  "ref": "平局：两版 CTR 相同，不再默认推荐 A。"
},
{
  "slug": "media/tester-18",
  "inputs": {"titleA": "A", "titleB": "B", "aShow": "10", "aClick": "0", "bShow": "10", "bClick": "0"},
  "expect": ["两标题 CTR 持平", "暂不推荐胜出", "不生成新标题"],
  "ref": "平局 + 零基准：不推荐胜出，且明示只对比、不生成标题。"
},
{
  "slug": "media/tester-13",
  "inputs": {"title": "省钱", "platform": "wechat"},
  "expect": ["字数过短（2字）"],
  "ref": "短标题分支：2 字必须判过短，不得出现反向的“字数略长”。"
},
{
  "slug": "media/tester-13",
  "inputs": {"title": "文章", "platform": "wechat"},
  "expect": ["2 / 9", "吸引力弱"],
  "ref": "真实未命中样例「文章」：2 字过短 1 分、未命中吸引词 1 分、无数字无问叹 → 2/9≈22.2% 弱（修复前深度算例误用命中词表的「省钱」却写未命中）。"
},
{
  "slug": "media/tester-13",
  "inputs": {"title": "震惊！这个方法让你轻松月入过万", "platform": "wechat", "audience": "middle"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='T13AUD '+((t.indexOf('目标受众：中年群体')>=0&&t.indexOf('仅备注，不参与评分')>=0)?'OK':'BAD:'+t.slice(0,80));"],
  "expect": ["T13AUD OK"],
  "ref": "目标受众控件必须出现在结果备注中并标明不参与评分（修复前 calc 完全不读 audience，切换受众结果不变）。"
},
{
  "slug": "media/tester-13",
  "inputs": {"title": "震惊！这个方法让你轻松月入过万", "platform": "wechat"},
  "clicks": ["calc();document.getElementById('title').value='';calc();var t=String(document.getElementById('res').innerHTML||'');var b=String(document.getElementById('resRefBar').innerHTML||'');document.getElementById('__tbProbe').textContent='T13CLR '+((t.indexOf('标题分析评分')<0&&t.indexOf('请输入标题后再测试')>=0&&b.indexOf('标题吸引力')<0)?'OK':'BAD:'+t.slice(0,60)+'|'+b.slice(0,40));"],
  "expect": ["T13CLR OK"],
  "ref": "清空标题后旧评分与参考条必须清除：修复前空输入仅 toast 返回，#res/#resRefBar 残留旧结论。"
},
{
  "slug": "media/tester-13",
  "inputs": {"title": "你好", "platform": "wechat"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/media/tester-13.html','utf8');var ok=h.indexOf('\"lo\":50')>=0&&h.indexOf('\"hi\":50')>=0&&h.indexOf('标题吸引力弱')>=0;document.getElementById('__tbProbe').textContent='T13BAND '+(ok?'OK':'BAD');"],
  "expect": ["T13BAND OK"],
  "ref": "参考条必须与主结果共用 50% 弱/中分界：修复前标尺只有强/中两档，低于 50% 也标中等。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "1000,0,10"},
  "expect": ["无法计算", "第 3 环节人数高于上一环节", "1.00%"],
  "ref": "零分母 + 非嵌套：环节2=0 时 2→3 转化不可计算；环节3 高于环节2 提示负流失；整体 10/1000=1.00%。"
},
{
  "slug": "media/analysis-funnel",
  "inputs": {"data": "100,-5,10"},
  "expect": ["第 2 项不是非负整数"],
  "ref": "非法人数：-5 逐项定位报错，不静默丢弃后改变环节对应关系。"
},
{
  "slug": "media/assessor-25",
  "inputs": {"sent": "8000", "opened": "2400", "finished": "1440", "interact": "300", "readTime": "120", "words": "800"},
  "expect": ["10/10", "阅读效果优秀"],
  "ref": "深度算例复算：打开 30.0%/完读 60.0%/互动 12.5% 各 3 分，阅读完成度 75.0% 单档得 1 分；上限按档位 3+3+3+1=10，合计 10/10=100%（修复前文档写 9/9=100%、代码分母恒计 12）。"
},
{
  "slug": "media/assessor-25",
  "inputs": {"sent": "100", "opened": "0", "finished": "0", "interact": "0", "readTime": "0", "words": "500"},
  "expect": ["有效指标有限", "0/3"],
  "ref": "仅打开率一项有效（0%）：不得强判“阅读效果差”，标注有效指标有限；得分 0/3。"
},
{
  "slug": "media/tester-18",
  "inputs": {"titleA": "标题甲", "titleB": "标题乙", "aShow": "3000", "aClick": "250", "bShow": "3000", "bClick": "150"},
  "clicks": ["calc();var before=String(document.getElementById('res').innerHTML);document.getElementById('titleA').value='';calc();var after=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='T18CLR '+((window.__tester_18Valid===false&&after.indexOf('推荐采用标题')<0&&after.indexOf('请填写两组标题')>=0)?'OK':'BAD valid='+window.__tester_18Valid+' '+after.slice(0,80));"],
  "expect": ["T18CLR OK"],
  "ref": "清空标题 A 后旧胜出结论必须清除：修复前只 toast 返回，#res 保留上一次胜出结论与复制入口。"
},
{
  "slug": "media/tester-18",
  "inputs": {"titleA": "标题甲", "titleB": "标题乙", "aShow": "", "aClick": "120", "bShow": "3000", "bClick": "210"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='T18FIELD '+((t.indexOf('标题A展示量')>=0&&t.indexOf('A impressions')<0&&window.__tester_18Valid===false)?'OK':'BAD:'+t.slice(0,100));"],
  "expect": ["T18FIELD OK"],
  "ref": "简体态缺失字段必须显示中文字段名：修复后无论语言都拼英文 d[2]，简体清空展示量显示“未填写：A impressions”。"
},
{
  "slug": "media/tester-18",
  "inputs": {"titleA": "标题甲", "titleB": "标题乙", "aShow": "", "aClick": "120", "bShow": "3000", "bClick": "210"},
  "clicks": ["document.documentElement.lang='en-US';calc();var t=String(document.getElementById('res').innerHTML||'');document.getElementById('__tbProbe').textContent='T18ENFIELD '+((t.indexOf('A impressions')>=0&&t.indexOf('标题A展示量')<0)?'OK':'BAD:'+t.slice(0,100));"],
  "expect": ["T18ENFIELD OK"],
  "ref": "英文态缺失字段显示英文字段名，不残留中文标签。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "", "aClick": "1", "bShow": "1000", "bClick": "10"},
  "clicks": ["calc();var t=String(document.getElementById('res').innerHTML||'');var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/media/tester-14.html','utf8');document.getElementById('__tbProbe').textContent='T14GATE '+((window.__tester_14Valid===false&&t.indexOf('方案A展示量')>=0&&h.indexOf('__tester_14Valid === false')>=0)?'OK':'BAD valid='+window.__tester_14Valid+' '+t.slice(0,80));"],
  "expect": ["T14GATE OK"],
  "ref": "封面 A/B 非法/缺失输入不得进历史并标通过：主计算置有效闸门 false，extras 据此跳过；错误文案用中文字段名。"
},
{
  "slug": "media/tester-18",
  "inputs": {"titleA": "标题甲", "titleB": "标题乙", "aShow": "", "aClick": "1", "bShow": "1000", "bClick": "10"},
  "clicks": ["var h=globalThis.__tbFs.readFileSync(process.cwd()+'/tools/media/tester-18.html','utf8');var ok=h.indexOf('__tester_18Valid === false')>=0&&h.indexOf('__tester_18Valid=false')>=0;document.getElementById('__tbProbe').textContent='T18GATE '+(ok?'OK':'BAD');"],
  "expect": ["T18GATE OK"],
  "ref": "标题 A/B 历史与导出同样挂有效闸门：仅成功计算才记录历史、参与导出，不再靠错误文本猜通过/失败。"
},
{
  "slug": "media/tester-14",
  "inputs": {"aShow": "1000", "aClick": "0", "bShow": "1000", "bClick": "0"},
  "expect": ["两版 CTR 持平", "[-0.38, 0.38]"],
  "ref": "根4卡14：两组点击均为 0 的边界，旧未合并方差 Wald 标准误为 0、CI 退化为 [0.00, 0.00]；现 Newcombe Wilson 混合区间给出非零宽 [-0.38, 0.38] 个百分点，不把零宽误读为差异已精确确定。"
},
{
  "slug": "media/tester-18",
  "inputs": {"titleA": "标题甲", "titleB": "标题乙", "aShow": "1000", "aClick": "1000", "bShow": "1000", "bClick": "1000"},
  "expect": ["两标题 CTR 持平", "[-0.38, 0.38]"],
  "ref": "根4卡14：两组点击均等于曝光（p=1）的边界，Wald 同样零宽退化；Newcombe Wilson 混合区间 [-0.38, 0.38] 非零宽。"
},
{
  "slug": "media/analysis-26",
  "inputs": {
    "data": "服务很好，很满意\n不满意，很失望"
  },
  "clicks": [
    "document.documentElement.lang='en-US';var r=document.getElementById('res');r.innerHTML='';r.textContent='';r.innerText='';var p=document.getElementById('__tbProbe');if(!p){p=document.createElement('div');p.id='__tbProbe';document.body.appendChild(p);}var got='',oc=ToolBox.copyText;ToolBox.copyText=function(t){got=String(t);};copyRes();ToolBox.copyText=oc;var ok=got==='Nothing to copy; run the analysis first.';p.textContent='A26EN '+(ok?'OK':'BAD '+JSON.stringify({got:got}));"
  ],
  "expect": [
    "A26EN OK"
  ],
  "ref": "英文态情感分析空结果复制提示须输出英文 'Nothing to copy; run the analysis first.'，不得把中文空态提示复制给英文用户。"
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

  console.log("==== media calc " + pass + "/" + cases.length + " ====");
  if (fails.length) process.exit(1);
}
if (require.main === module) main();
