/*
 * ToolBox 工具页体验组件库 (js/tool-kit.js)
 * ---------------------------------------------------------------------------
 * 定位：UX-Q4 专项的公共能力层。页面不再各自内联几百行图表/历史/导出代码，
 * 统一调用本库，保证「个性化形态」可规模化落地且体积受控。
 *
 * 硬约束：
 *   1) 纯前端、零外部依赖（图表全部自绘 SVG，禁 CDN、禁新依赖）；
 *   2) 幂等：重复加载只执行一次（window.__TBKIT__ 守卫）；
 *   3) 零侵入：不自动改写页面已有 DOM，只做「页面显式声明/调用」的挂载；
 *   4) 主题兼容：颜色一律走 CSS 变量（--primary/--border/--text/--text-muted/--card-bg），
 *      深色 [data-theme=dark] 自动跟随；
 *   5) 可访问性：SVG 加 role="img" + <title>，按钮带 aria-label。
 *
 * ⚠ 调用方铁律（关系到 verify 门禁）：
 *   无头门禁沙箱不加载任何外部 <script>，页面内联脚本里直接写 TBKit.xxx() 会
 *   ReferenceError 导致整页门禁失败。所有调用必须做存在性守卫：
 *       if (typeof TBKit !== 'undefined') { TBKit.chart.line('#c', data); }
 *   或统一用 TBKit 提供的安全包装：
 *       TBK(function (K) { K.chart.line('#c', data); });
 *   —— TBK() 在库缺失时静默跳过，在真实浏览器里正常执行。
 *   另：verify 用例的 expect 只允许锚定「页面原有文本/数值输出」，禁止依赖图表 DOM。
 *
 * 用法（API 式）：
 *   TBK(function (K) {
 *     K.chart.line('#chart', { labels: [...], series: [{ name: '月供', data: [...] }] });
 *     K.preset.bar('#presets', [{ label: '30年商业贷', values: { rate: 4.9, years: 30 } }], recalc);
 *     K.history.record({ monthly: 5307 });
 *     K.history.mount('#history');
 *   });
 *
 * 用法（声明式，B 档页零改 JS 即可挂载）：
 *   <div data-tb="history"></div>
 *   <div data-tb="preset" data-tb-presets='[{"label":"示例","values":{"a":3,"b":4,"c":5}}]'></div>
 */
(function () {
  'use strict';

  if (window.__TBKIT__) return;
  window.__TBKIT__ = true;

  /* ============================ 基础工具 ============================ */

  var PALETTE = ['#3B82F6', '#F59E0B', '#10B981', '#EF4444', '#8B5CF6', '#06B6D4', '#EC4899', '#84CC16'];

  // 组件内置文案双语：组件自己渲染的 UI 文本不进页面 i18n 字典，
  // 故在此自带中英两套，英文态（?lang=en-US）自动切英文，杜绝中文残留。
  var T = {
    zh: { tip: '试试：', hist: '🕘 最近计算', clear: '清空', empty: '暂无记录', search: '搜索…', copyTip: '点击复制', actions: '结果操作' },
    en: { tip: 'Try:', hist: '🕘 Recent', clear: 'Clear', empty: 'No records', search: 'Search…', copyTip: 'Click to copy', actions: 'Result actions' }
  };
  function isEn() {
    try {
      if (/lang=en-US/i.test(location.search)) return true;
      var l = (document.documentElement && document.documentElement.lang) || '';
      return /^en/i.test(l);
    } catch (e) { return false; }
  }
  function tt(k) {
    var pack = isEn() ? T.en : T.zh;
    return pack[k] || T.zh[k] || k;
  }

  function $(sel, root) {
    if (!sel) return null;
    if (typeof sel !== 'string') return sel;
    return (root || document).querySelector(sel);
  }

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        if (attrs[k] == null) continue;
        n.setAttribute(k, String(attrs[k]));
      }
    }
    if (children) {
      for (var i = 0; i < children.length; i++) {
        if (children[i]) n.appendChild(children[i]);
      }
    }
    return n;
  }

  var SVGNS = 'http://www.w3.org/2000/svg';
  function s(tag, attrs, children) {
    var n = document.createElementNS(SVGNS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
        if (attrs[k] == null) continue;
        n.setAttribute(k, String(attrs[k]));
      }
    }
    if (children) {
      for (var i = 0; i < children.length; i++) {
        if (children[i]) n.appendChild(children[i]);
      }
    }
    return n;
  }

  function num(v) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    return isFinite(n) ? n : 0;
  }

  /** 与 num 的区别：缺省/非法返回 null，用于区分「0」与「未给」（如标尺开放区间） */
  function numOrNull(v) {
    if (v === null || v === undefined || v === '') return null;
    var n = typeof v === 'number' ? v : parseFloat(v);
    return isFinite(n) ? n : null;
  }

  /** 数字美化：12345.678 → 12,345.68（保留 2 位，可指定） */
  function fmt(v, digits) {
    var n = num(v);
    var d = digits == null ? 2 : digits;
    var neg = n < 0;
    var a = Math.abs(n);
    var out;
    if (a !== 0 && (a >= 1e12 || a < 1e-6)) {
      out = a.toExponential(2);
    } else if (a !== 0 && a < 0.01) {
      out = a.toPrecision(2);
    } else {
      out = a.toFixed(d);
      var parts = out.split('.');
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      out = parts.join('.');
      if (d > 0) out = out.replace(/0+$/, '').replace(/\.$/, '');
    }
    return (neg ? '-' : '') + out;
  }

  function niceMax(v) {
    if (v <= 0) return 1;
    var exp = Math.floor(Math.log(v) / Math.LN10);
    var base = Math.pow(10, exp);
    var f = v / base;
    var m = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
    return m * base;
  }

  /** 解析「逗号/空格分隔」的数值串（中英文逗号、空白均支持），丢掉非数字项 */
  /* ---------- 统计分布（供检验类工具复用，避免每页复制一遍） ---------- */
  function erf(x) {
    var sgn = x < 0 ? -1 : 1; x = Math.abs(x);
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-x * x);
    return sgn * y;
  }
  function lgamma(z) {
    var g = 7;
    var c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
      -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z);
    z -= 1; var x = c[0];
    for (var i = 1; i < g + 2; i++) x += c[i] / (z + i);
    var t = z + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
  }
  function betacf(a, b, x) {
    var MAXIT = 200, EPS = 3e-12, FPMIN = 1e-300;
    var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap, h;
    if (Math.abs(d) < FPMIN) d = FPMIN; d = 1 / d; h = d;
    for (var m = 1; m <= MAXIT; m++) {
      var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; var del = d * c; h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }
  function betai(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }
  /** 标准正态 CDF Φ(z) */
  function normCdf(z) { return 0.5 * (1 + erf(z / Math.SQRT2)); }
  /** t 分布双尾 p 值 P(|T|>|t|)，df>0 */
  function tP2(t, df) {
    if (!(df > 0) || !isFinite(t)) return NaN;
    return betai(df / 2, 0.5, df / (df + t * t));
  }
  /** F 分布上尾概率 P(F > f)，df1=分子自由度 df2=分母自由度 */
  function fP(f, df1, df2) {
    if (!(df1 > 0) || !(df2 > 0) || !isFinite(f) || f <= 0) return NaN;
    return betai(df2 / 2, df1 / 2, df2 / (df2 + df1 * f));
  }
  /** F 检验双尾 p（方差齐性 / ANOVA 常用） */
  function fP2(f, df1, df2) {
    var u = fP(f, df1, df2);
    if (!isFinite(u)) return NaN;
    return Math.min(1, 2 * Math.min(u, 1 - u));
  }
  /** t 分布双尾临界值（二分法，α 常用 0.1/0.05/0.01） */
  function tCrit(df, alpha) {
    if (!(df > 0) || !(alpha > 0)) return NaN;
    // 先扩展上界直到 tP2(hi, df) <= alpha，避免小样本高置信度被固定 100 截断
    // （df=1、99.9% 的真实临界值约 636.62）。
    var hi = 100;
    while (tP2(hi, df) > alpha) {
      hi *= 2;
      if (!isFinite(hi) || hi > 1e12) return NaN;
    }
    var lo = 0;
    for (var i = 0; i < 200; i++) {
      var mid = (lo + hi) / 2;
      if (tP2(mid, df) > alpha) lo = mid; else hi = mid;
    }
    var v = (lo + hi) / 2;
    return isFinite(v) ? v : NaN;
  }

  function parseList(str) {
    var raw = String(str == null ? '' : str);
    var out = [];
    var parts = raw.split(/[,，;；\s]+/);
    for (var i = 0; i < parts.length; i++) {
      if (!parts[i]) continue;
      var v = parseFloat(parts[i]);
      if (isFinite(v)) out.push(v);
    }
    return out;
  }

  /** 把已渲染的速查/明细表格导出为 CSV（通用，无需页面缓存数据行） */
  function exportTable(host, filename) {
    var box = $(host);
    if (!box) return false;
    var trs = [];
    try { trs = box.querySelectorAll('tr'); } catch (e) { trs = []; }
    if (!trs || !trs.length) return false;
    var rows = [];
    for (var i = 0; i < trs.length; i++) {
      var cells = [];
      try { cells = trs[i].querySelectorAll('th,td'); } catch (e) { cells = []; }
      var line = [];
      for (var j = 0; j < cells.length; j++) line.push((cells[j].textContent || '').trim());
      if (line.length) rows.push(line);
    }
    if (!rows.length) return false;
    return exp.csv(filename || 'table.csv', rows);
  }

  /**
   * 渲染「与上次计算相比」条：读历史第 1 条与第 2 条做差。
   * 无历史或全部相同则不显示（不留空条）。
   */
  function diffBox(host, fields) {
    var box = $(host);
    if (!box) return null;
    var fieldKeys=(fields||[]).map(function(f){return typeof f==='object'&&f?f.key:f;});
    var labelMap={};
    (fields||[]).forEach(function(f){if(typeof f==='object'&&f){labelMap[f.key]=f.label;}});
    function missing(d){if(!fieldKeys.length)return [];return fieldKeys.filter(function(k){return !d||typeof d[k]==='undefined';});}
    function label(k){return labelMap[k]||k;}
    function note(text){
      box.innerHTML='';
      var wrap=el('div',{class:'tbk-history'});
      var hd=el('div',{class:'tbk-history-hd'});
      var sp=el('span',{});
      sp.textContent=text;
      hd.appendChild(sp);wrap.appendChild(hd);box.appendChild(wrap);
      return wrap;
    }
    var a=history.list();
    if(!a.length){box.innerHTML='';return null;}
    var cur=a[0].d||{},cm=missing(cur);
    if(cm.length){
      return note(isEn()?('Latest record is missing field(s): '+cm.map(label).join(', ')+'; comparison is unavailable.'):('最近记录缺少字段：'+cm.map(label).join('、')+'，无法完整对比。'));
    }
    var skipped=[],prevIdx=-1;
    for(var i=1;i<a.length;i++){
      var d0=a[i].d||{},ms=missing(d0);
      if(!ms.length){prevIdx=i;break;}
      ms.forEach(function(k){if(skipped.indexOf(k)<0)skipped.push(k);});
    }
    if(prevIdx<0){
      if(a.length>1){
        return note(isEn()?('Older record is missing field(s): '+skipped.map(label).join(', ')+'; comparison is unavailable.'):('上一条记录缺少字段：'+skipped.map(label).join('、')+'，无法完整对比。'));
      }
      box.innerHTML='';return null;
    }
    var d = history.diffLast(fieldKeys.length ? fieldKeys : undefined);
    var keys = d?Object.keys(d):[];
    if (!keys.length){
      if(skipped.length){
        return note(isEn()?('Skipped older record(s) missing fields: '+skipped.map(label).join(', ')+'; no comparable change.'):('已跳过缺少字段的旧记录：'+skipped.map(label).join('、')+'，暂无可比变化。'));
      }
      box.innerHTML = ''; return null;
    }
    var parts = [];
    keys.forEach(function (k) { parts.push((labelMap[k]||k) + ' ' + fmt(d[k].from) + ' → ' + fmt(d[k].to)); });
    var suffix = skipped.length ? (isEn()?(' (Skipped older record(s) missing fields: '+skipped.map(label).join(', ')+'; compared with an earlier complete record.)'):('（已跳过缺少字段的旧记录：'+skipped.map(label).join('、')+'，改与更早完整记录比较）')) : '';
    box.innerHTML = '';
    var wrap = el('div', { class: 'tbk-history' });
    var hd = el('div', { class: 'tbk-history-hd' });
    var sp = el('span', {});
    sp.textContent = (isEn() ? 'Vs last calculation: ' : '与上次计算相比：') + parts.join(' · ') + suffix;
    hd.appendChild(sp);
    wrap.appendChild(hd);
    box.appendChild(wrap);
    return wrap;
  }

  function toast(msg, type) {
    try {
      if (window.ToolBox && typeof window.ToolBox.showToast === 'function') {
        window.ToolBox.showToast(msg, type || 'success');
        return;
      }
    } catch (e) {}
    try {
      var t = document.createElement('div');
      t.textContent = msg;
      t.setAttribute('role', 'status');
      t.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:' +
        (type === 'error' ? '#EF4444' : '#10B981') + ';color:#fff;padding:10px 18px;border-radius:12px;' +
        'font-size:13px;z-index:99999;box-shadow:0 8px 24px rgba(0,0,0,.2);';
      document.body.appendChild(t);
      setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 2200);
    } catch (e2) {}
  }

  /** 安全包装：库缺失时静默跳过（verify 沙箱安全） */
  function TBK(fn) {
    if (typeof fn !== 'function') return;
    try { fn(window.TBKit); } catch (e) {}
  }

  /* ============================ 图表 ============================ */
  // 图表无标题时 svg 的 aria-label 兜底色：英文态给 "Chart"，中文态给「图表」。
  // 同时挂 data-i18n-aria="chart.aria"，让 i18n 在语言切换时统一刷新（js/i18n.js 已收录该键）。
  function __tbChartAriaLabel() {
    try {
      var lang = String(document.documentElement.getAttribute('lang') || '').toLowerCase();
      if (lang.indexOf('en') === 0) return 'Chart';
      if (window.TBKit && window.TBKit.util && typeof window.TBKit.util.isEn === 'function' && window.TBKit.util.isEn()) return 'Chart';
    } catch (e) {}
    return '图表';
  }

  /**
   * 通用画布：返回 {svg, w, h}，统一 viewBox 与内边距。
   * opts: {height, padding, title}
   */
  function canvas(host, opts) {
    opts = opts || {};
    var h = opts.height || 220;
    var pad = opts.padding == null ? { t: 16, r: 16, b: 28, l: 44 } : opts.padding;
    // 默认 640（兼容既有全部页面）；显式传 width:'container' 时按宿主容器实际宽度
    // 设置 viewBox，避免固定 viewBox + width:100% 在宽屏下出现左右大片留白。
    var w = 640;
    if (opts.width === 'container' && host) {
      var box = $(host);
      if (box) w = Math.max(320, Math.round(box.getBoundingClientRect().width || box.clientWidth || 640));
    }
    var svg = s('svg', {
      viewBox: '0 0 ' + w + ' ' + h,
      width: '100%',
      height: h,
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': opts.title || __tbChartAriaLabel(),
      'data-i18n-aria': opts.title ? null : 'chart.aria',
      style: 'display:block;max-width:100%;overflow:visible;'
    });
    if (opts.title) svg.appendChild(s('title', {}, [document.createTextNode(opts.title)]));
    return { svg: svg, w: w, h: h, pad: pad, iw: w - pad.l - pad.r, ih: h - pad.t - pad.b };
  }

  function mount(host, svg) {
    var box = $(host);
    if (!box) return null;
    box.innerHTML = '';
    box.appendChild(svg);
    return svg;
  }

  function axis(c, min, max, opts) {
    var g = s('g', {});
    var ticks = (opts && opts.ticks) || 4;
    for (var i = 0; i <= ticks; i++) {
      var y = c.pad.t + c.ih * (i / ticks);
      g.appendChild(s('line', {
        x1: c.pad.l, y1: y, x2: c.pad.l + c.iw, y2: y,
        stroke: 'var(--border, #E5E7EB)', 'stroke-width': 1
      }));
      var val = max - (max - min) * (i / ticks);
      var tx = s('text', {
        x: c.pad.l - 6, y: y + 4, 'text-anchor': 'end',
        fill: 'var(--text-muted, #6B7280)', 'font-size': 10
      });
      tx.appendChild(document.createTextNode(fmt(val, 1)));
      g.appendChild(tx);
    }
    return g;
  }

  function legend(c, names) {
    if (!names || !names.length) return null;
    var g = s('g', {});
    var x = c.pad.l;
    for (var i = 0; i < names.length; i++) {
      g.appendChild(s('rect', { x: x, y: 2, width: 10, height: 10, rx: 2, fill: PALETTE[i % PALETTE.length] }));
      var t = s('text', { x: x + 14, y: 11, 'font-size': 11, fill: 'var(--text, #374151)' });
      t.appendChild(document.createTextNode(names[i]));
      g.appendChild(t);
      x += 20 + names[i].length * 7;
    }
    return g;
  }

  var chart = {};

  /** 折线 / 面积图 */
  chart.line = function (host, cfg) {
    cfg = cfg || {};
    var labels = cfg.labels || [];
    var series = cfg.series || [];
    if (!series.length) return null;
    var c = canvas(host, { height: cfg.height || 220, title: cfg.title, width: cfg.width });
    var all = [];
    series.forEach(function (se) { (se.data || []).forEach(function (v) { var nv = numOrNull(v); if (nv != null) all.push(nv); }); });
    var max = cfg.max == null ? niceMax(Math.max.apply(null, all.concat([0])) * 1.1) : cfg.max;
    var min = cfg.min == null ? 0 : cfg.min;
    if (max === min) max = min + 1;

    c.svg.appendChild(axis(c, min, max, { ticks: cfg.ticks || 4 }));

    // 可选纵轴单位/名称标签（单系列图图例不渲染时，纵轴单位须可见）
    if (cfg.yLabel) {
      var yl = s('text', {
        x: c.pad.l, y: c.pad.t - 6, 'text-anchor': 'start',
        'font-size': 10, fill: 'var(--text-muted, #6B7280)'
      });
      yl.appendChild(document.createTextNode(cfg.yLabel));
      c.svg.appendChild(yl);
    }
    var n = Math.max(labels.length, 1);
    var stepX = n > 1 ? c.iw / (n - 1) : 0;
    var xv = (cfg.xValues && cfg.xValues.length === n) ? cfg.xValues.map(num) : null;
    if (xv && !xv.every(function (v) { return isFinite(v); })) xv = null;
    if (!xv && n > 1) {
      var rxNum = /^\s*[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?\s*(?:°|%|m|米|元)?\s*$/i;
      var auto = labels.map(function (lb) { return String(lb); }).every(function (lb) { return rxNum.test(lb); });
      if (auto) xv = labels.map(function (lb) { return parseFloat(String(lb)); });
    }
    var xmin = xv ? Math.min.apply(null, xv) : 0, xmax = xv ? Math.max.apply(null, xv) : 0;
    function xAt(i) {
      if (xv && xmax > xmin) return c.pad.l + (xv[i] - xmin) / (xmax - xmin) * c.iw;
      return c.pad.l + (n > 1 ? i * stepX : c.iw / 2);
    }

    series.forEach(function (se, si) {
      var data = se.data || [];
      var color = se.color || PALETTE[si % PALETTE.length];
      var pts = data.map(function (v, i) {
        var nv = numOrNull(v);
        if (nv == null) return null;
        return [xAt(i), c.pad.t + c.ih * (1 - (nv - min) / (max - min))];
      });
      var valid = pts.filter(Boolean);
      if (!valid.length) return;
      // 缺失值（null）断线：按 null 切分成若干连续段分别描线
      var segs = [], cur = [];
      pts.forEach(function (p) { if (p) { cur.push(p); } else { if (cur.length) segs.push(cur); cur = []; } });
      if (cur.length) segs.push(cur);
      segs.forEach(function (seg) {
        var d = seg.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
        if (cfg.area !== false && series.length === 1) {
          c.svg.appendChild(s('path', {
            d: d + ' L' + seg[seg.length - 1][0].toFixed(1) + ' ' + (c.pad.t + c.ih) +
               ' L' + seg[0][0].toFixed(1) + ' ' + (c.pad.t + c.ih) + ' Z',
            fill: color, 'fill-opacity': 0.12, stroke: 'none'
          }));
        }
        c.svg.appendChild(s('path', { d: d, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      });
      pts.forEach(function (p, i) {
        if (!p) return;
        var dot = s('circle', { cx: p[0], cy: p[1], r: 3, fill: color });
        var tt = s('title', {});
        tt.appendChild(document.createTextNode((labels[i] != null ? labels[i] + (isEn() ? ': ' : '：') : '') + fmt(data[i])));
        dot.appendChild(tt);
        c.svg.appendChild(dot);
      });
    });

    // X 轴标签（最多显示 8 个，避免拥挤）
    var showEvery = Math.ceil(n / 8) || 1;
    labels.forEach(function (lb, i) {
      if (i % showEvery !== 0 && i !== n - 1) return;
      var t = s('text', {
        x: xAt(i), y: c.h - 8,
        'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)'
      });
      t.appendChild(document.createTextNode(lb));
      c.svg.appendChild(t);
    });
    if (series.length > 1) {
      var lg = legend(c, series.map(function (x) { return x.name || ''; }));
      if (lg) c.svg.appendChild(lg);
    }
    return mount(host, c.svg);
  };

  /** 柱状图（支持多系列分组） */
  chart.bar = function (host, cfg) {
    cfg = cfg || {};
    var labels = cfg.labels || [];
    var series = cfg.series || [{ name: '', data: cfg.data || [] }];
    var c = canvas(host, { height: cfg.height || 220, title: cfg.title });
    var all = [];
    series.forEach(function (se) { (se.data || []).forEach(function (v) { all.push(num(v)); }); });
    var rawMax = all.length ? Math.max.apply(null, all) : 0;
    var max = cfg.max == null ? niceMax(rawMax * 1.15 || 1) : cfg.max;
    var min = cfg.min == null ? 0 : cfg.min;
    if (max === min) max = min + 1;
    c.svg.appendChild(axis(c, min, max, { ticks: cfg.ticks || 4 }));

    var n = Math.max(labels.length, 1);
    var groupW = c.iw / n;
    var barW = Math.min(38, (groupW * 0.7) / series.length);
    series.forEach(function (se, si) {
      var color = se.color || PALETTE[si % PALETTE.length];
      (se.data || []).forEach(function (v, i) {
        var x = c.pad.l + i * groupW + (groupW - barW * series.length) / 2 + si * barW;
        var hgt = Math.max(1, c.ih * (num(v) - min) / (max - min));
        var y = c.pad.t + c.ih - hgt;
        var r = s('rect', { x: x, y: y, width: barW - 2, height: hgt, rx: 3, fill: color });
        var tt = s('title', {});
        tt.appendChild(document.createTextNode((labels[i] != null ? labels[i] + (isEn() ? ': ' : '：') : '') + fmt(v)));
        r.appendChild(tt);
        c.svg.appendChild(r);
      });
    });
    var showEvery = Math.ceil(n / 8) || 1;
    labels.forEach(function (lb, i) {
      if (i % showEvery !== 0 && i !== n - 1) return;
      var t = s('text', {
        x: c.pad.l + i * groupW + groupW / 2, y: c.h - 8,
        'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)'
      });
      t.appendChild(document.createTextNode(lb));
      c.svg.appendChild(t);
    });
    if (series.length > 1) {
      var lg = legend(c, series.map(function (x) { return x.name || ''; }));
      if (lg) c.svg.appendChild(lg);
    }
    return mount(host, c.svg);
  };

  /** 饼图 / 环形图（center 有值时为环形） */
  chart.pie = function (host, cfg) {
    cfg = cfg || {};
    var items = cfg.items || cfg.data || [];
    var total = items.reduce(function (a, b) { return a + Math.abs(num(b.value != null ? b.value : b)); }, 0);
    if (!total) return null;
    var c = canvas(host, { height: cfg.height || 220, padding: { t: 10, r: 10, b: 10, l: 10 }, title: cfg.title });
    var cx = c.w / 2, cy = c.h / 2;
    var R = Math.min(c.w, c.h) / 2 - 12;
    var r0 = cfg.center ? R * 0.58 : 0;
    var a0 = -Math.PI / 2;
    items.forEach(function (it, i) {
      var v = Math.abs(num(it.value != null ? it.value : it));
      if (!v) return;
      var a1 = a0 + (v / total) * Math.PI * 2;
      var large = (a1 - a0) > Math.PI ? 1 : 0;
      var p = [
        'M', (cx + r0 * Math.cos(a0)).toFixed(1), (cy + r0 * Math.sin(a0)).toFixed(1),
        'L', (cx + R * Math.cos(a0)).toFixed(1), (cy + R * Math.sin(a0)).toFixed(1),
        'A', R, R, 0, large, 1, (cx + R * Math.cos(a1)).toFixed(1), (cy + R * Math.sin(a1)).toFixed(1)
      ];
      if (r0) p.push('L', (cx + r0 * Math.cos(a1)).toFixed(1), (cy + r0 * Math.sin(a1)).toFixed(1),
                    'A', r0, r0, 0, large, 0, (cx + r0 * Math.cos(a0)).toFixed(1), (cy + r0 * Math.sin(a0)).toFixed(1));
      else p.push('L', cx, cy);
      p.push('Z');
      var path = s('path', { d: p.join(' '), fill: it.color || PALETTE[i % PALETTE.length] });
      var tt = s('title', {});
      tt.appendChild(document.createTextNode((it.label || '') + ' ' + fmt(v) + '（' + (v / total * 100).toFixed(1) + '%）'));
      path.appendChild(tt);
      c.svg.appendChild(path);
      a0 = a1;
    });
    if (cfg.center) {
      var t1 = s('text', { x: cx, y: cy - 2, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--text-muted, #6B7280)' });
      t1.appendChild(document.createTextNode(cfg.centerLabel || ''));
      var t2 = s('text', { x: cx, y: cy + 18, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: 'var(--primary, #FF6B35)' });
      t2.appendChild(document.createTextNode(cfg.center));
      c.svg.appendChild(t1); c.svg.appendChild(t2);
    }
    return mount(host, c.svg);
  };

  /** 仪表盘（0–100 或自定义区间） */
  chart.gauge = function (host, cfg) {
    cfg = cfg || {};
    var v = num(cfg.value), min = num(cfg.min || 0), max = cfg.max == null ? 100 : num(cfg.max);
    var pct = Math.min(1, Math.max(0, (v - min) / (max - min || 1)));
    var c = canvas(host, { height: cfg.height || 150, padding: { t: 8, r: 8, b: 8, l: 8 }, title: cfg.title });
    var cx = c.w / 2, cy = c.h - 20, R = Math.min(c.w / 2 - 20, c.h - 40);
    var a0 = Math.PI, a1 = 0;
    var ang = Math.PI + pct * Math.PI;
    function pt(a, r) { return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    var bg = s('path', {
      d: 'M ' + pt(a0, R).join(' ') + ' A ' + R + ' ' + R + ' 0 0 1 ' + pt(a1, R).join(' '),
      fill: 'none', stroke: 'var(--border, #E5E7EB)', 'stroke-width': 14, 'stroke-linecap': 'round'
    });
    var fg = s('path', {
      d: 'M ' + pt(a0, R).join(' ') + ' A ' + R + ' ' + R + ' 0 0 1 ' + pt(ang, R).join(' '),
      fill: 'none', stroke: cfg.color || 'var(--primary, #FF6B35)', 'stroke-width': 14, 'stroke-linecap': 'round'
    });
    var tt = s('title', {}); tt.appendChild(document.createTextNode(fmt(v)));
    fg.appendChild(tt);
    c.svg.appendChild(bg); c.svg.appendChild(fg);
    var tv = s('text', { x: cx, y: cy - 6, 'text-anchor': 'middle', 'font-size': 24, 'font-weight': 700, fill: 'var(--text, #111827)' });
    tv.appendChild(document.createTextNode(cfg.text != null ? cfg.text : fmt(v)));
    c.svg.appendChild(tv);
    var tl = s('text', { x: cx, y: cy + 12, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--text-muted, #6B7280)' });
    tl.appendChild(document.createTextNode(cfg.label || ''));
    c.svg.appendChild(tl);
    return mount(host, c.svg);
  };

  /** 雷达图 */
  chart.radar = function (host, cfg) {
    cfg = cfg || {};
    var axes = (cfg.axes || []).map(function (a) { return a.label != null ? a.label : a; });
    var vals = cfg.values || [];
    if (axes.length < 3) return null;
    var c = canvas(host, { height: cfg.height || 240, padding: { t: 14, r: 14, b: 14, l: 14 }, title: cfg.title });
    var cx = c.w / 2, cy = c.h / 2, R = Math.min(c.w, c.h) / 2 - 30;
    var max = cfg.max == null ? niceMax(Math.max.apply(null, vals.concat([1])) * 1.15) : cfg.max;
    var N = axes.length;
    function angAt(i) { return -Math.PI / 2 + i * Math.PI * 2 / N; }
    for (var r = 1; r <= 4; r++) {
      var pts = [];
      for (var i = 0; i < N; i++) {
        var rr = R * r / 4;
        pts.push((cx + rr * Math.cos(angAt(i))).toFixed(1) + ',' + (cy + rr * Math.sin(angAt(i))).toFixed(1));
      }
      c.svg.appendChild(s('polygon', { points: pts.join(' '), fill: 'none', stroke: 'var(--border, #E5E7EB)', 'stroke-width': 1 }));
    }
    for (var j = 0; j < N; j++) {
      var a = angAt(j);
      c.svg.appendChild(s('line', { x1: cx, y1: cy, x2: cx + R * Math.cos(a), y2: cy + R * Math.sin(a), stroke: 'var(--border, #E5E7EB)' }));
      var lx = cx + (R + 16) * Math.cos(a), ly = cy + (R + 16) * Math.sin(a);
      var t = s('text', { x: lx, y: ly + 4, 'font-size': 10, 'text-anchor': Math.abs(Math.cos(a)) < 0.2 ? 'middle' : (Math.cos(a) > 0 ? 'start' : 'end'), fill: 'var(--text-muted, #6B7280)' });
      t.appendChild(document.createTextNode(axes[j]));
      c.svg.appendChild(t);
    }
    var vp = vals.map(function (v, i) {
      var rr = R * Math.min(1, num(v) / max);
      return (cx + rr * Math.cos(angAt(i))).toFixed(1) + ',' + (cy + rr * Math.sin(angAt(i))).toFixed(1);
    }).join(' ');
    c.svg.appendChild(s('polygon', { points: vp, fill: cfg.color || PALETTE[0], 'fill-opacity': 0.22, stroke: cfg.color || PALETTE[0], 'stroke-width': 2 }));
    return mount(host, c.svg);
  };

  /** 直方图（自动分箱） */
  /**
   * 正态密度曲线（钟形曲线）：可选阴影区间（表示概率面积）+ 竖线标注。
   * cfg: {mu, sigma, from, to, shade:[a,b], markers:[{value,label,color}], height, title}
   */
  chart.bell = function (host, cfg) {
    cfg = cfg || {};
    var mu = cfg.mu == null ? 0 : num(cfg.mu);
    var sd = num(cfg.sigma);
    if (!isFinite(sd) || sd <= 0) sd = 1;
    var from = cfg.from == null ? mu - 4 * sd : num(cfg.from);
    var to = cfg.to == null ? mu + 4 * sd : num(cfg.to);
    if (!isFinite(from) || !isFinite(to) || to <= from) { from = mu - 4 * sd; to = mu + 4 * sd; }
    var c = canvas(host, {
      height: cfg.height || 240, title: cfg.title || (isEn() ? 'Normal density curve' : '正态分布密度曲线'),
      padding: { t: 16, r: 14, b: 30, l: 40 }
    });
    var N = 160;
    var pdf = function (x) { var z = (x - mu) / sd; return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI)); };
    var peak = pdf(mu) * 1.15 || 1;
    var X = function (v) { return c.pad.l + c.iw * (v - from) / (to - from); };
    var Y = function (v) { return c.pad.t + c.ih * (1 - v / peak); };
    var base = c.pad.t + c.ih;

    for (var g = 0; g <= 4; g++) {
      var gv = peak * g / 4, gy = Y(gv);
      c.svg.appendChild(s('line', { x1: c.pad.l, y1: gy, x2: c.pad.l + c.iw, y2: gy, stroke: 'var(--border, #E5E7EB)', 'stroke-width': 1 }));
      var gt = s('text', { x: c.pad.l - 6, y: gy + 4, 'text-anchor': 'end', fill: 'var(--text-muted, #6B7280)', 'font-size': 10 });
      gt.appendChild(document.createTextNode(fmt(gv, 2)));
      c.svg.appendChild(gt);
    }

    var sh = cfg.shade;
    if (sh && sh.length === 2) {
      var a = Math.max(from, num(sh[0])), b = Math.min(to, num(sh[1]));
      if (b > a) {
        var d = 'M' + X(a).toFixed(1) + ' ' + base;
        for (var i = 0; i <= N; i++) {
          var xv = a + (b - a) * i / N;
          d += ' L' + X(xv).toFixed(1) + ' ' + Y(pdf(xv)).toFixed(1);
        }
        d += ' L' + X(b).toFixed(1) + ' ' + base + ' Z';
        c.svg.appendChild(s('path', { d: d, fill: cfg.shadeColor || PALETTE[0], 'fill-opacity': 0.3, stroke: 'none' }));
      }
    }

    var pd = '', step = (to - from) / N;
    for (var j = 0; j <= N; j++) {
      var x2 = from + step * j;
      pd += (j ? 'L' : 'M') + X(x2).toFixed(1) + ' ' + Y(pdf(x2)).toFixed(1);
    }
    c.svg.appendChild(s('path', { d: pd, fill: 'none', stroke: cfg.color || PALETTE[0], 'stroke-width': 2 }));

    (cfg.markers || []).forEach(function (m, mi) {
      var v = num(m.value);
      if (!isFinite(v) || v < from || v > to) return;
      var col = m.color || PALETTE[(mi + 1) % PALETTE.length];
      c.svg.appendChild(s('line', { x1: X(v), y1: c.pad.t, x2: X(v), y2: base, stroke: col, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }));
      var tx = s('text', { x: X(v), y: c.pad.t - 4, 'text-anchor': 'middle', 'font-size': 10, fill: col });
      tx.appendChild(document.createTextNode(m.label != null ? String(m.label) : fmt(v, 2)));
      c.svg.appendChild(tx);
    });

    for (var k = 0; k <= 4; k++) {
      var xv2 = from + (to - from) * k / 4;
      var t2 = s('text', { x: X(xv2), y: c.h - 8, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
      t2.appendChild(document.createTextNode(fmt(xv2, 2)));
      c.svg.appendChild(t2);
    }
    c.svg.appendChild(s('line', { x1: c.pad.l, y1: base, x2: c.pad.l + c.iw, y2: base, stroke: 'var(--border, #E5E7EB)', 'stroke-width': 1 }));
    return mount(host, c.svg);
  };

  /**
   * 散点图（可叠加回归线）。
   * cfg: {points:[[x,y]...], fit:true|{slope,intercept}, xLabel, yLabel, height, title}
   */
  chart.scatter = function (host, cfg) {
    cfg = cfg || {};
    var pts = [];
    (cfg.points || []).forEach(function (p) {
      if (!p || p.length < 2) return;
      var a = num(p[0]), b = num(p[1]);
      if (isFinite(a) && isFinite(b)) pts.push([a, b]);
    });
    if (!pts.length) return null;
    var c = canvas(host, {
      height: cfg.height || 260, title: cfg.title || (isEn() ? 'Scatter plot' : '散点图'),
      padding: { t: 16, r: 16, b: 36, l: 48 }
    });
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var mx = (x1 - x0) * 0.12 || 1, my = (y1 - y0) * 0.12 || 1;
    x0 -= mx; x1 += mx; y0 -= my; y1 += my;
    var X = function (v) { return c.pad.l + c.iw * (v - x0) / (x1 - x0); };
    var Y = function (v) { return c.pad.t + c.ih * (1 - (v - y0) / (y1 - y0)); };

    for (var g = 0; g <= 4; g++) {
      var gy = c.pad.t + c.ih * g / 4, gv = y1 - (y1 - y0) * g / 4;
      c.svg.appendChild(s('line', { x1: c.pad.l, y1: gy, x2: c.pad.l + c.iw, y2: gy, stroke: 'var(--border, #E5E7EB)', 'stroke-width': 1 }));
      var gt = s('text', { x: c.pad.l - 6, y: gy + 4, 'text-anchor': 'end', fill: 'var(--text-muted, #6B7280)', 'font-size': 10 });
      gt.appendChild(document.createTextNode(fmt(gv, 2)));
      c.svg.appendChild(gt);
    }

    var fit = cfg.fit;
    if (fit) {
      var sl, ic;
      if (typeof fit === 'object' && isFinite(num(fit.slope))) { sl = num(fit.slope); ic = num(fit.intercept); }
      else {
        var n = pts.length, sx = 0, sy = 0, sxy = 0, sxx = 0;
        pts.forEach(function (p) { sx += p[0]; sy += p[1]; sxy += p[0] * p[1]; sxx += p[0] * p[0]; });
        var den = n * sxx - sx * sx;
        if (Math.abs(den) > 1e-12) { sl = (n * sxy - sx * sy) / den; ic = (sy - sl * sx) / n; }
      }
      if (isFinite(sl) && isFinite(ic)) {
        var ya = sl * x0 + ic, yb = sl * x1 + ic;
        c.svg.appendChild(s('line', {
          x1: X(x0), y1: Y(ya), x2: X(x1), y2: Y(yb),
          stroke: PALETTE[1] || '#F59E0B', 'stroke-width': 2, 'stroke-dasharray': '6 4'
        }));
        var lt = s('text', { x: c.pad.l + c.iw, y: c.pad.t + 12, 'text-anchor': 'end', 'font-size': 10, fill: PALETTE[1] || '#F59E0B' });
        lt.appendChild(document.createTextNode((isEn() ? 'fit: y=' : '拟合: y=') + fmt(sl, 3) + 'x' + (ic >= 0 ? '+' : '') + fmt(ic, 3)));
        c.svg.appendChild(lt);
      }
    }

    pts.forEach(function (p, i) {
      var dot = s('circle', { cx: X(p[0]), cy: Y(p[1]), r: 4.5, fill: cfg.color || PALETTE[0], 'fill-opacity': 0.75 });
      var ttl = s('title', {});
      ttl.appendChild(document.createTextNode('#' + (i + 1) + ' (' + fmt(p[0]) + ', ' + fmt(p[1]) + ')'));
      dot.appendChild(ttl);
      c.svg.appendChild(dot);
    });

    for (var k = 0; k <= 4; k++) {
      var xv = x0 + (x1 - x0) * k / 4;
      var t2 = s('text', { x: X(xv), y: c.h - 20, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
      t2.appendChild(document.createTextNode(fmt(xv, 2)));
      c.svg.appendChild(t2);
    }
    var xl = s('text', { x: c.pad.l + c.iw / 2, y: c.h - 4, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
    xl.appendChild(document.createTextNode(cfg.xLabel || 'X'));
    c.svg.appendChild(xl);
    return mount(host, c.svg);
  };

  /**
   * 箱线图（五数概括 + 可选异常值）。用于 iqr / 分布形态类工具。
   * cfg: {min, q1, median, q3, max, outliers:[v], height, title}
   */
  chart.box = function (host, cfg) {
    cfg = cfg || {};
    var q = [num(cfg.min), num(cfg.q1), num(cfg.median), num(cfg.q3), num(cfg.max)];
    for (var i = 0; i < q.length; i++) if (!isFinite(q[i])) return null;
    var outs = [];
    (cfg.outliers || []).forEach(function (v) { var n = num(v); if (isFinite(n)) outs.push(n); });
    var c = canvas(host, {
      height: cfg.height || 180, title: cfg.title || (isEn() ? 'Box plot' : '箱线图'),
      padding: { t: 30, r: 20, b: 34, l: 20 }
    });
    var lo = Math.min.apply(null, q.concat(outs)), hi = Math.max.apply(null, q.concat(outs));
    if (hi <= lo) hi = lo + 1;
    var pad = (hi - lo) * 0.08;
    lo -= pad; hi += pad;
    var X = function (v) { return c.pad.l + c.iw * (v - lo) / (hi - lo); };
    var midY = c.pad.t + c.ih * 0.5;
    var boxH = Math.min(58, c.ih * 0.5);
    var y0 = midY - boxH / 2;

    // 须线
    c.svg.appendChild(s('line', { x1: X(q[0]), y1: midY, x2: X(q[1]), y2: midY, stroke: 'var(--text-muted, #6B7280)', 'stroke-width': 1.5 }));
    c.svg.appendChild(s('line', { x1: X(q[3]), y1: midY, x2: X(q[4]), y2: midY, stroke: 'var(--text-muted, #6B7280)', 'stroke-width': 1.5 }));
    [q[0], q[4]].forEach(function (v) {
      c.svg.appendChild(s('line', { x1: X(v), y1: midY - 12, x2: X(v), y2: midY + 12, stroke: 'var(--text-muted, #6B7280)', 'stroke-width': 1.5 }));
      var t = s('text', { x: X(v), y: midY + 28, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
      t.appendChild(document.createTextNode(fmt(v, 2)));
      c.svg.appendChild(t);
    });
    // 箱体
    c.svg.appendChild(s('rect', {
      x: X(q[1]), y: y0, width: Math.max(2, X(q[3]) - X(q[1])), height: boxH, rx: 4,
      fill: (cfg.color || PALETTE[0]), 'fill-opacity': 0.18, stroke: (cfg.color || PALETTE[0]), 'stroke-width': 2
    }));
    // 中位数
    c.svg.appendChild(s('line', { x1: X(q[2]), y1: y0, x2: X(q[2]), y2: y0 + boxH, stroke: PALETTE[1] || '#F59E0B', 'stroke-width': 3 }));
    [['Q1', q[1]], ['Q2', q[2]], ['Q3', q[3]]].forEach(function (p) {
      var t = s('text', { x: X(p[1]), y: y0 - 6, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text, #111827)' });
      t.appendChild(document.createTextNode(p[0] + ' ' + fmt(p[1], 2)));
      c.svg.appendChild(t);
    });
    // 异常值
    outs.forEach(function (v) {
      var dot = s('circle', { cx: X(v), cy: midY, r: 4, fill: '#EF4444' });
      var tt = s('title', {}); tt.appendChild(document.createTextNode((isEn() ? 'Outlier ' : '异常值 ') + fmt(v, 2)));
      dot.appendChild(tt);
      c.svg.appendChild(dot);
    });
    // IQR 跨度标注
    var iqrLab = s('text', { x: (X(q[1]) + X(q[3])) / 2, y: y0 + boxH + 18, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
    iqrLab.appendChild(document.createTextNode('IQR ' + fmt(q[3] - q[1], 2)));
    c.svg.appendChild(iqrLab);
    return mount(host, c.svg);
  };

  /**
   * 组间区间条：每组一行，画 [mean − spread, mean + spread] 区间 + 中心均值线。
   * 适合「两组/多组均值与离散度对比」「效应量重叠度」「组间 ± 误差界」等场景。
   * cfg: { groups: [{label, mean, spread, color, n}], title, height, unit }
   */
  chart.rangeBar = function (host, cfg) {
    cfg = cfg || {};
    var rows = [];
    (cfg.groups || []).forEach(function (g) {
      var m = num(g.mean), sp = Math.abs(num(g.spread));
      if (!isFinite(m)) return;
      rows.push({ label: g.label || '', mean: m, spread: isFinite(sp) ? sp : 0, color: g.color, n: g.n });
    });
    if (!rows.length) return null;
    var lo = Infinity, hi = -Infinity;
    rows.forEach(function (g) { lo = Math.min(lo, g.mean - g.spread); hi = Math.max(hi, g.mean + g.spread); });
    if (!(hi > lo)) { lo -= 1; hi += 1; }
    var pv = (hi - lo) * 0.1; lo -= pv; hi += pv;
    var h = cfg.height || (52 + rows.length * 46);
    var c = canvas(host, {
      height: h, title: cfg.title || (isEn() ? 'Group intervals' : '组间区间对比'),
      padding: { t: 36, r: 24, b: 32, l: 92 }
    });
    var X = function (v) { return c.pad.l + c.iw * (v - lo) / (hi - lo); };
    var step = c.ih / rows.length;
    var unit = cfg.unit || '';
    rows.forEach(function (g, i) {
      var y = c.pad.t + step * (i + 0.5);
      var col = g.color || PALETTE[i % PALETTE.length];
      var x0 = X(g.mean - g.spread), x1 = X(g.mean + g.spread);
      var barH = Math.min(28, step * 0.5);
      c.svg.appendChild(s('rect', {
        x: x0, y: y - barH / 2, width: Math.max(2, x1 - x0), height: barH, rx: 6,
        fill: col, 'fill-opacity': 0.2, stroke: col, 'stroke-width': 1.5
      }));
      [x0, x1].forEach(function (x) {
        c.svg.appendChild(s('line', { x1: x, y1: y - barH / 2 - 4, x2: x, y2: y + barH / 2 + 4, stroke: col, 'stroke-width': 2 }));
      });
      c.svg.appendChild(s('line', { x1: X(g.mean), y1: y - barH / 2 - 6, x2: X(g.mean), y2: y + barH / 2 + 6, stroke: col, 'stroke-width': 3 }));
      var tl = s('text', { x: c.pad.l - 10, y: y + 4, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--text, #111827)' });
      tl.appendChild(document.createTextNode(g.label + (g.n ? ' (n=' + g.n + ')' : '')));
      c.svg.appendChild(tl);
      var tv = s('text', { x: X(g.mean), y: y - barH / 2 - 10, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
      tv.appendChild(document.createTextNode(fmt(g.mean, 2) + (g.spread ? ' ± ' + fmt(g.spread, 2) : '') + unit));
      c.svg.appendChild(tv);
    });
    for (var i = 0; i <= 2; i++) {
      var v = lo + (hi - lo) * i / 2, x = X(v);
      c.svg.appendChild(s('line', { x1: x, y1: c.pad.t + c.ih, x2: x, y2: c.pad.t + c.ih + 4, stroke: 'var(--border, #E5E7EB)', 'stroke-width': 1 }));
      var t = s('text', { x: x, y: c.pad.t + c.ih + 17, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
      t.appendChild(document.createTextNode(fmt(v, 1) + unit));
      c.svg.appendChild(t);
    }
    return mount(host, c.svg);
  };

  /**
   * 参考区间标尺（S3 · 检验/指标类首选）
   * ---------------------------------------------------------------------------
   * 一条水平色带按「分级/参考区间」分段着色，叠加当前值落点与命中段标签，
   * 让用户一眼看到「我的值在正常范围的哪个位置」。
   *
   * cfg:
   *   value {number}      必填，当前值
   *   unit  {string}      单位后缀
   *   min / max {number}  标尺两端（不给则由 bands 推）
   *   bands {Array}       分段：[{lo,hi,label,color}]，lo/hi 可缺（表示开放区间）
   *                       label 可为字符串或 {zh,en} 双语对象
   *   log   {boolean}     对数刻度（UACR、肌钙蛋白、病毒载量等跨数量级指标）
   *   ticks {number}      刻度数量（默认 5）
   *
   * 硬约束：纯 SVG 自绘、零依赖；英文态自动切 label.en。
   */
  // 标尺分段的归一化（独立成函数，便于无头回归：开放区间不得被 num(null)=0 压平）
  chart._refBands = function (cfg) {
    cfg = cfg || {};
    var v = num(cfg.value);
    if (!isFinite(v)) return null;
    var bands = [];
    (cfg.bands || []).forEach(function (b) {
      if (!b) return;
      var l = numOrNull(b.lo);
      var h = numOrNull(b.hi);
      if (l === null && h === null) return;
      bands.push({ lo: l, hi: h, hiInc: !!b.hiInc, label: b.label || '', color: b.color || PALETTE[bands.length % PALETTE.length] });
    });
    if (!bands.length) return null;

    var finite = [];
    bands.forEach(function (b) {
      if (b.lo !== null) finite.push(b.lo);
      if (b.hi !== null) finite.push(b.hi);
    });
    var mn = Math.min.apply(null, finite);
    var mx = Math.max.apply(null, finite);
    var span = mx - mn || 1;
    var hasOpenLo = bands.some(function (b) { return b.lo === null; });
    var hasOpenHi = bands.some(function (b) { return b.hi === null; });
    var cmin = numOrNull(cfg.min);
    var cmax = numOrNull(cfg.max);
    var lo0 = cmin !== null ? cmin : (hasOpenLo ? mn - span * 0.1 : mn);
    var hi0 = cmax !== null ? cmax : (hasOpenHi ? Math.max(mx, v) + span * 0.1 : mx);
    if (!(hi0 > lo0)) hi0 = lo0 + 1;

    var hit = -1;
    for (var i = 0; i < bands.length; i++) {
      var bl = bands[i].lo === null ? -Infinity : bands[i].lo;
      var bh = bands[i].hi === null ? Infinity : bands[i].hi;
      var okHi = bands[i].hiInc ? v <= bh : v < bh;
      if (v >= bl && okHi) { hit = i; break; }
    }
    return { value: v, bands: bands, lo0: lo0, hi0: hi0, hit: hit };
  };

  chart.refBar = function (host, cfg) {
    var norm = chart._refBands(cfg);
    if (!norm) return null;
    var v = norm.value, bands = norm.bands, lo0 = norm.lo0, hi0 = norm.hi0, hit = norm.hit;
    var unit = cfg.unit || '';
    var log = !!cfg.log && lo0 > 0;
    var L = function (x) { return log ? Math.log(Math.max(x, 1e-9)) : x; };
    var a = L(lo0), bb = L(hi0);
    var clamp = function (x) { return Math.min(Math.max(x, lo0), hi0); };
    var X = function (val) { return c.pad.l + c.iw * (L(clamp(val)) - a) / (bb - a); };

    var h = cfg.height || 126;
    var _title = cfg.title || (isEn() ? 'Reference range' : '参考区间标尺');
    if (isEn() && /[\u4e00-\u9fff]/.test(_title)) {
      _title = String(_title)
        .replace(/空腹血糖/g, 'Fasting blood glucose')
        .replace(/餐后2h血糖/g, '2h postprandial glucose')
        .replace(/2h 血糖/g, '2h blood glucose')
        .replace(/脑脊液压力/g, 'CSF pressure')
        .replace(/脑脊液蛋白/g, 'CSF protein')
        .replace(/精子浓度/g, 'Sperm concentration')
        .replace(/前向运动/g, 'progressive motility')
        .replace(/尿比重/g, 'Urine specific gravity')
        .replace(/尿液 pH/g, 'Urine pH')
        .replace(/动脉血 pH/g, 'Arterial blood pH')
        .replace(/血糖/g, 'Blood glucose')
        .replace(/比值/g, 'Ratio')
        .replace(/因子/g, 'Factor')
        .replace(/目标区间/g, 'Target range')
        .replace(/判读标尺/g, 'interpretation scale')
        .replace(/标尺/g, 'scale');
      if (/[\u4e00-\u9fff]/.test(_title)) _title = 'Reference range';
    }
    var c = canvas(host, {
      height: h,
      title: _title,
      padding: { t: 34, r: 22, b: 38, l: 22 }
    });
    var trackY = c.pad.t + 20, trackH = 30;

    c.svg.appendChild(s('rect', {
      x: c.pad.l, y: trackY, width: c.iw, height: trackH, rx: 6,
      fill: 'var(--bg-hover, #F3F4F6)'
    }));

    bands.forEach(function (bd, i) {
      var x0 = X(bd.lo === null ? lo0 : bd.lo);
      var x1 = X(bd.hi === null ? hi0 : bd.hi);
      var w = Math.max(1.5, x1 - x0);
      var on = (i === hit);
      c.svg.appendChild(s('rect', {
        x: x0, y: trackY, width: w, height: trackH, rx: 4,
        fill: bd.color, 'fill-opacity': on ? 0.42 : 0.16,
        stroke: bd.color, 'stroke-width': on ? 2.2 : 1
      }));
      var lab = bd.label && bd.label.zh ? (isEn() ? bd.label.en : bd.label.zh) : (bd.label || '');
      if (lab && w > 34) {
        var t = s('text', {
          x: x0 + w / 2, y: trackY + trackH / 2 + 4, 'text-anchor': 'middle',
          'font-size': 11, 'font-weight': on ? 700 : 500,
          fill: on ? bd.color : 'var(--text-muted, #6B7280)'
        });
        t.appendChild(document.createTextNode(String(lab)));
        c.svg.appendChild(t);
      }
    });

    // 刻度
    var ticks = Math.max(2, cfg.ticks || 5);
    for (var k = 0; k <= ticks; k++) {
      var val = log ? Math.exp(a + (bb - a) * k / ticks) : lo0 + (hi0 - lo0) * k / ticks;
      var x = X(val);
      c.svg.appendChild(s('line', { x1: x, y1: trackY + trackH, x2: x, y2: trackY + trackH + 4, stroke: 'var(--border, #E5E7EB)', 'stroke-width': 1 }));
      var tk = s('text', { x: x, y: trackY + trackH + 17, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
      tk.appendChild(document.createTextNode(fmt(val, Math.abs(val) >= 100 ? 0 : 1) + unit));
      c.svg.appendChild(tk);
    }

    // 当前值落点
    var px = X(v);
    c.svg.appendChild(s('line', { x1: px, y1: trackY - 6, x2: px, y2: trackY + trackH + 6, stroke: 'var(--text, #111827)', 'stroke-width': 2 }));
    var tri = s('polygon', { points: (px - 6) + ',' + (trackY - 7) + ' ' + (px + 6) + ',' + (trackY - 7) + ' ' + px + ',' + (trackY - 1), fill: 'var(--text, #111827)' });
    c.svg.appendChild(tri);
    var vt = s('text', {
      x: Math.min(Math.max(px, c.pad.l + 18), c.w - c.pad.r - 18), y: trackY - 12,
      'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: 'var(--text, #111827)'
    });
    vt.appendChild(document.createTextNode(fmt(v, 2) + unit));
    c.svg.appendChild(vt);

    return mount(host, c.svg);
  };

  chart.histogram = function (host, cfg) {
    cfg = cfg || {};
    var data = (cfg.data || []).map(num);
    if (!data.length) return null;
    var bins = cfg.bins || Math.min(20, Math.max(6, Math.round(Math.sqrt(data.length))));
    var mn = Math.min.apply(null, data), mx = Math.max.apply(null, data);
    if (mn === mx) { mn -= 0.5; mx += 0.5; }
    var w = (mx - mn) / bins;
    var counts = new Array(bins).fill(0);
    data.forEach(function (v) {
      var i = Math.min(bins - 1, Math.floor((v - mn) / w));
      counts[i]++;
    });
    var labels = counts.map(function (_, i) { return fmt(mn + w * (i + 0.5), 1); });
    return chart.bar(host, { labels: labels, series: [{ name: cfg.name || '频数', data: counts }], height: cfg.height, title: cfg.title });
  };

  /** 时间轴（节点 + 标签） */
  chart.timeline = function (host, cfg) {
    cfg = cfg || {};
    var items = cfg.items || [];
    if (!items.length) return null;
    var c = canvas(host, { height: cfg.height || 120, padding: { t: 34, r: 12, b: 24, l: 12 }, title: cfg.title });
    var y = c.pad.t + 10;
    c.svg.appendChild(s('line', { x1: c.pad.l, y1: y, x2: c.pad.l + c.iw, y2: y, stroke: 'var(--border, #E5E7EB)', 'stroke-width': 2 }));
    var n = items.length;
    items.forEach(function (it, i) {
      var x = c.pad.l + (n > 1 ? c.iw * i / (n - 1) : c.iw / 2);
      var dot = s('circle', { cx: x, cy: y, r: 6, fill: it.color || (it.strong ? 'var(--primary, #FF6B35)' : PALETTE[i % PALETTE.length]) });
      var tt = s('title', {}); tt.appendChild(document.createTextNode((it.date || '') + ' ' + (it.label || '')));
      dot.appendChild(tt);
      c.svg.appendChild(dot);
      var t1 = s('text', { x: x, y: y - 14, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: 'var(--text, #111827)' });
      t1.appendChild(document.createTextNode(it.date || ''));
      c.svg.appendChild(t1);
      var t2 = s('text', { x: x, y: y + 20, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-muted, #6B7280)' });
      t2.appendChild(document.createTextNode(it.label || ''));
      c.svg.appendChild(t2);
    });
    return mount(host, c.svg);
  };

  /* ============================ 预设场景 ============================ */

  var preset = {};

  function setValue(field, val, silent) {
    try {
      var f = $(field);
      if (!f) return;
      if (f.tagName === 'SELECT' || f.tagName === 'TEXTAREA' || f.tagName === 'INPUT') {
        if (f.type === 'checkbox' || f.type === 'radio') {
          // IT-N361：'0'/'false' 这类字符串必须解释为「未勾选」。旧实现 `!!val` 把 "0" 当 true，
          // 使预设里用 '0'/'1' 表达开关的页面方向全反（csv-to-yaml 的「无表头」即如此）。
          var isOff = val === false || val === 0 || val === '0' || val === 'false' || val === 'off' || val === '' || val == null;
          f.checked = !isOff;
        }
        else f.value = val;
        if (!silent) {
          var ev = f.tagName === 'SELECT' ? 'change' : 'input';
          f.dispatchEvent(new Event(ev, { bubbles: true }));
          f.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    } catch (e) {}
  }

  /**
   * 渲染预设场景条。
   * @param host 容器
   * @param list [{label, values:{字段选择器或id: 值}}]
   * @param after 填充后的回调（通常是页面的 calc 函数）
   */
  /**
   * 宿主兜底：页面写了 TBKit.preset.bar('#xxxPresets', …) 但正文没放占位 div 时，
   * 旧实现直接 return null ⇒ 预设条静默不渲染（全站曾因此 586 页预设不可见）。
   * 这里按「第一个输入行之前」自动建宿主，保证预设一定可见且位置合理。
   */
  preset.ensureHost = function (host) {
    var id = String(host || '').replace(/^[#.]/, '');
    if (!id) return null;
    try {
      var exist = document.getElementById(id);
      if (exist) return exist;
      var box = document.createElement('div');
      box.id = id;
      var anchor = document.querySelector('.input-row') ||
        document.querySelector('input[type="number"]') ||
        document.querySelector('select') ||
        document.querySelector('form');
      if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(box, anchor);
      } else {
        var card = document.querySelector('.tool-card') || document.querySelector('main') || document.body;
        if (card) card.insertBefore(box, card.firstChild);
      }
      return box;
    } catch (e) { return null; }
  };

  preset.bar = function (host, list, after) {
    var box = $(host);
    // 单条「默认参数」不算场景，缺宿主时不必现造，避免给纯默认页添噪音
    if (!box && list && list.length > 1) box = preset.ensureHost(host);
    if (!box || !list || !list.length) return null;
    box.innerHTML = '';
    var wrap = el('div', { class: 'tbk-presets', role: 'group', 'aria-label': (isEn() ? 'Common scenarios' : '常用场景') });
    var tip = el('span', { class: 'tbk-presets-tip' });
    tip.textContent = tt('tip');
    wrap.appendChild(tip);
    list.forEach(function (p) {
      var b = el('button', { type: 'button', class: 'tbk-preset-btn' });
      b.textContent = (isEn() && p.labelEn) ? p.labelEn : p.label;
      b.addEventListener('click', function () {
        for (var k in p.values) {
          if (!Object.prototype.hasOwnProperty.call(p.values, k)) continue;
          setValue('#' + k, p.values[k], true);
        }
        if (typeof after === 'function') { try { after(p); } catch (e) {} }
        var all = wrap.querySelectorAll('.tbk-preset-btn');
        for (var i = 0; i < all.length; i++) all[i].classList.remove('active');
        b.classList.add('active');
      });
      wrap.appendChild(b);
    });
    box.appendChild(wrap);
    return wrap;
  };

  /* ============================ 历史记录 ============================ */

  var history = {};

  // 双历史清理：不少页面同时保留旧版 tb_history_* 面板与共享 TBKit.history 面板，
  // 两个「清空」各删各的键，用户会误以为该工具历史已全部删除。
  // 在本页读取/删除旧键时登记归属，任一侧清空都同步清掉另一侧；只处理本页实际访问
  // 过的旧键，不按前缀全量删除，避免误删其他工具数据。
  var _legacyHistKeys = {};
  function _markLegacyHistKey(k) {
    if (typeof k === 'string' && k.indexOf('tb_history_') === 0) _legacyHistKeys[k] = 1;
  }
  (function patchStorageHistoryClear() {
    try {
      var proto = window.Storage && Storage.prototype;
      if (!proto || proto.__tbHistClearPatched) return;
      proto.__tbHistClearPatched = true;
      var rawGet = proto.getItem, rawRemove = proto.removeItem;
      proto.getItem = function (k) {
        _markLegacyHistKey(k);
        return rawGet.call(this, k);
      };
      proto.removeItem = function (k) {
        _markLegacyHistKey(k);
        rawRemove.call(this, k);
        if (typeof k === 'string' && k.indexOf('tb_history_') === 0) {
          try { rawRemove.call(this, hkey()); } catch (e) {}
        }
        return undefined;
      };
    } catch (e) {}
  })();

  function _clearLegacyHist() {
    var ks = Object.keys(_legacyHistKeys);
    for (var i = 0; i < ks.length; i++) {
      try { localStorage.removeItem(ks[i]); } catch (e) {}
    }
  }

  function hkey() {
    try { return 'tbk_hist_' + (location.pathname || 'p'); } catch (e) { return 'tbk_hist_p'; }
  }

  history.list = function () {
    try {
      var raw = localStorage.getItem(hkey());
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  };

  history.clear = function () {
    try { localStorage.removeItem(hkey()); } catch (e) {}
    _clearLegacyHist();
  };

  // AI-N5：情感分析/文本摘要两个页面已下架，但其历史键仍可能残留在老用户浏览器里
  // （键内曾保存输入前 300 个码元）。页面下架后无法再通过页面上的「清空」入口清理，
  // 因此在公共脚本加载时一次性删除这两个旧键；其他页面的历史键一律不动。
  (function purgeRetiredHistory() {
    var retired = [
      'tbk_hist_/tools/ai/sentiment-analysis.html',
      'tbk_hist_/tools/ai/text-summarization.html'
    ];
    for (var i = 0; i < retired.length; i++) {
      try { localStorage.removeItem(retired[i]); } catch (e) {}
    }
  })();

  /**
   * 记录一次计算：obj 里放要展示的摘要字段。
   * coalesceMs > 0 时，若上一条记录在 coalesceMs 毫秒内，则覆盖它而不是新增一条
   * ——多输入表单每改一个控件就重算一次，不合并会把一次评估拆成 N 条垃圾记录。
   */
  // 历史快照的空字段：页面 Snap() 只写入非空值，恢复时若只遍历 record 的键，
  // 旧记录中原本为空的字段不会被清空，后来输入会污染恢复结果（2026-11-24 扫描 3043 页）。
  // 在写入时记录本页所有空控件 id，恢复前统一清空；字段列表存 __tbEmpty，不参与展示/对比。
  function _tbBlankFields(ids) {
    for (var i = 0; i < ids.length; i++) {
      var e = document.getElementById(ids[i]);
      if (!e) continue;
      var t = (e.type || '').toLowerCase();
      if (t === 'checkbox' || t === 'radio') e.checked = false;
      else e.value = '';
    }
  }
  function _tbEmptyFieldIds() {
    var out = [];
    try {
      var els = document.querySelectorAll('input[id],select[id],textarea[id]');
      for (var i = 0; i < els.length; i++) {
        var e = els[i], t = (e.type || '').toLowerCase();
        if (t === 'button' || t === 'submit' || t === 'hidden' || e.disabled) continue;
        if ((t === 'checkbox' || t === 'radio') && !e.checked) out.push(e.id);
        else if (t !== 'checkbox' && t !== 'radio' && e.value.trim() === '') out.push(e.id);
      }
    } catch (e2) {}
    return out;
  }
  history.snapshotInputs = function (root) {
    var out = {};
    try {
      var els = (root || document).querySelectorAll('input[id],select[id],textarea[id]');
      for (var i = 0; i < els.length; i++) {
        var e = els[i], t = (e.type || '').toLowerCase();
        if (t === 'button' || t === 'submit' || t === 'hidden' || t === 'search' || e.disabled) continue;
        if (t === 'checkbox' || t === 'radio') out[e.id] = e.checked ? '1' : '';
        else out[e.id] = e.value;
      }
    } catch (e2) {}
    return out;
  };
  history.restoreInputs = function (d) {
    var o = d && d.__inputs;
    if (!o || typeof o !== 'object') return false;
    try {
      for (var id in o) {
        if (!Object.prototype.hasOwnProperty.call(o, id)) continue;
        var e = document.getElementById(id);
        if (!e) continue;
        var t = (e.type || '').toLowerCase();
        if (t === 'checkbox' || t === 'radio') e.checked = (o[id] === '1' || o[id] === true || o[id] === 'true');
        else e.value = (o[id] == null ? '' : o[id]);
      }
      return true;
    } catch (e2) { return false; }
  };
  history.record = function (obj, coalesceMs) {
    if (!obj) return;
    try {
      obj.__tbEmpty = _tbEmptyFieldIds();
    } catch (e0) {}
    try {
      var arr = history.list();
      if (!obj.__inputs && arr.length && arr[0].d && arr[0].d.__inputs && (Date.now() - (arr[0].t || 0) < 100)) {
        try { obj.__inputs = arr[0].d.__inputs; } catch (e0) {}
      }
      if (coalesceMs && arr.length && (Date.now() - (arr[0].t || 0)) < coalesceMs) {
        arr[0] = { t: Date.now(), d: obj };
      } else {
        arr.unshift({ t: Date.now(), d: obj });
      }
      arr = arr.slice(0, 20);
      localStorage.setItem(hkey(), JSON.stringify(arr));
      try { history._lastWriteError = null; } catch (e3) {}
    } catch (e) {
      // 不打断既有流程；仅把写入异常挂到非破坏字段，供需要反馈的页面提示历史未持久化。
      try { history._lastWriteError = e && (e.name || e.message) || 'storage_error'; } catch (e3) {}
    }
  };

  history.last = function () {
    var a = history.list();
    return a.length ? a[0].d : null;
  };

  /**
   * 与上一条记录做差，返回 {field: {from, to, delta}}。
   * 多写入者共存时（页面自身 record + 组件 record），相邻两条可能分属不同写入者：
   * 旧实现固定取 a[0]/a[1]，会拿 undefined（num→0）与真实值做差，渲染出「0 → 真实值」的假对比。
   * 现按「最近两条都含该字段的记录」取值，字段在任一候选里缺失就不出该条对比。
   */
  function idxWith(a, from, fields) {
    for (var i = from; i < a.length; i++) {
      var d = a[i].d || {};
      if (!fields) return i;
      for (var j = 0; j < fields.length; j++) {
        if (typeof d[fields[j]] === 'undefined') { d = null; break; }
      }
      if (d) return i;
    }
    return -1;
  }

  history.diffLast = function (fields) {
    var a = history.list();
    var i0 = idxWith(a, 0, fields);
    if (i0 < 0) return null;
    var i1 = idxWith(a, i0 + 1, fields);
    if (i1 < 0) return null;
    var cur = a[i0].d, prev = a[i1].d, out = {};
    (fields || Object.keys(cur)).forEach(function (f) {
      if (f.indexOf('__') === 0) return;
      if (typeof cur[f] === 'undefined' || typeof prev[f] === 'undefined') return;
      if (num(prev[f]) === num(cur[f])) return;
      out[f] = { from: num(prev[f]), to: num(cur[f]), delta: num(cur[f]) - num(prev[f]) };
    });
    return Object.keys(out).length ? out : null;
  };

  function fmtTime(ts) {
    var d = new Date(ts);
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  /** 挂载历史面板；onPick 回调用于回填 */
  history.mount = function (host, onPick, limit, onClear) {
    var box = $(host);
    if (!box) return null;
    var arr = history.list().slice(0, limit || 6);
    box.innerHTML = '';
    if (!arr.length) return null;
    var wrap = el('div', { class: 'tbk-history' });
    var hd = el('div', { class: 'tbk-history-hd' });
    var t = el('span', {}); t.textContent = tt('hist');
    var clr = el('button', { type: 'button', class: 'tbk-link-btn', 'aria-label': isEn() ? 'Clear history' : '清空历史' });
    clr.textContent = tt('clear');
    clr.addEventListener('click', function () { history.clear(); try { if (typeof onClear === 'function') onClear(); } catch (e) {} box.innerHTML = ''; });
    hd.appendChild(t); hd.appendChild(clr);
    wrap.appendChild(hd);
    var ul = el('ul', { class: 'tbk-history-list' });
    arr.forEach(function (it) {
      var li = el('li', {});
      var btn = el('button', { type: 'button', class: 'tbk-history-item' });
      var when = el('span', { class: 'tbk-history-time' });
      when.textContent = fmtTime(it.t);
      var body = el('span', { class: 'tbk-history-body' });
      var parts = [];
      for (var k in it.d) {
        if (!Object.prototype.hasOwnProperty.call(it.d, k)) continue;
        var v = it.d[k];
        // 历史记录字段可能缺失（null/undefined/NaN），直接拼接会渲染出 "conf null" 之类的脏文本；
        // 对象字段（如把配置表整体存档）String() 后是 "[object Object]"，只保留数据供恢复、不参与展示。
        if (v == null || (typeof v === 'number' && !isFinite(v))) continue;
        if (typeof v === 'object' || typeof v === 'function') continue;
        if (k.indexOf('__') === 0) continue;
        parts.push(k + ' ' + (typeof v === 'number' ? fmt(v) : v));
      }
      body.textContent = parts.join(' · ');
      btn.appendChild(when); btn.appendChild(body);
      btn.addEventListener('click', function () {
        var d = it.d || {};
        if (Array.isArray(d.__tbEmpty)) {
          _tbBlankFields(d.__tbEmpty);
        } else {
          // 旧记录没有空字段清单：只能清空本页所有可编辑控件，避免旧空值被当前输入污染。
          // 这是兼容路径，恢复时明确提示用户。
          try {
            var all = document.querySelectorAll('input[id],select[id],textarea[id]');
            var ids = [];
            for (var ai = 0; ai < all.length; ai++) {
              var ae = all[ai], at = (ae.type || '').toLowerCase();
              if (at === 'button' || at === 'submit' || at === 'hidden' || ae.disabled || at === 'search') continue;
              ids.push(ae.id);
            }
            _tbBlankFields(ids);
            if (window.ToolBox && ToolBox.showToast) ToolBox.showToast(isEn() ? 'Older record has no empty-field snapshot; page inputs were cleared before restore' : '该历史记录版本较旧，恢复前已清空本页输入', 'info');
          } catch (e3) {}
        }
        if (typeof onPick === 'function') { try { onPick(d, it); } catch (e) {} }
      });
      li.appendChild(btn);
      ul.appendChild(li);
    });
    wrap.appendChild(ul);
    box.appendChild(wrap);
    return wrap;
  };

  /* ============================ 导出 / 复制 ============================ */

  var exp = {};

  function download(text, filename, mime) {
    try {
      var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = safeName(filename, 'download');
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 200);
      return true;
    } catch (e) { toast(isEn() ? 'Download failed' : '下载失败', 'error'); return false; }
  }

  function safeName(name, fallback) {
    var s = String(name == null ? '' : name).replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, '_');
    s = s.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').replace(/^\.+/, '_');
    if (!s || /^\.+$/.test(s)) s = fallback || 'download';
    if (s.length > 120) {
      var m = /(\.[a-z0-9]{1,8})$/i.exec(s);
      var ext = m ? m[1] : '';
      s = s.slice(0, 120 - ext.length) + ext;
    }
    return s;
  }

  exp.csv = function (filename, rows) {
    var lines = (rows || []).map(function (r) {
      return r.map(function (c) {
        var v = c == null ? '' : String(c);
        // 防 CSV 公式注入：Excel / WPS 会把以 = + - @ 、制表符或回车开头的单元格当公式执行。
        // 但纯负数（-42 / -0.1 / -1e308）是合法数值，不应被加文本前缀，否则导出值变成文本。
        var numericNegative = /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v);
        if (/^[=+@\t\r]/.test(v) || (/^-/.test(v) && !numericNegative)) v = "'" + v;
        return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
      }).join(',');
    }).join('\n');
    // BOM 保证 Excel 打开中文不乱码
    return download('\ufeff' + lines, filename, 'text/csv');
  };

  exp.text = function (filename, text) { return download(text, filename, 'text/plain'); };

  exp.svg = function (filename, svgEl) {
    try {
      var src = svgEl && svgEl.outerHTML ? svgEl.outerHTML : '';
      if (!src) return false;
      return download('<?xml version="1.0" encoding="UTF-8"?>\n' + src, filename, 'image/svg+xml');
    } catch (e) { return false; }
  };

  exp.copy = function (text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast(isEn() ? 'Copied' : '已复制'); }, function () { fallbackCopy(text); });
        return;
      }
    } catch (e) {}
    fallbackCopy(text);
  };

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;opacity:0;';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy');
      ta.parentNode.removeChild(ta);
      toast(isEn() ? 'Copied' : '已复制');
    } catch (e) { toast(isEn() ? 'Copy failed — please select the text manually' : '复制失败，请手动选择', 'error'); }
  }

  /* ============================ 分享 / 回填 ============================ */

  var share = {};

  /** 生成带参数的分享链接（写进 hash，不发服务器） */
  share.link = function (obj) {
    try {
      var q = [];
      for (var k in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, k)) continue;
        q.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]));
      }
      return location.origin + location.pathname + '#' + q.join('&');
    } catch (e) { return ''; }
  };

  share.copyLink = function (obj) {
    var u = share.link(obj);
    if (!u) return;
    exp.copy(u);
    try { history.replaceState(null, '', u); } catch (e) {}
  };

  /** 读取 hash 参数（分享链接回填用） */
  share.params = function () {
    var out = {};
    try {
      var h = (location.hash || '').replace(/^#/, '');
      if (!h) return out;
      h.split('&').forEach(function (kv) {
        var i = kv.indexOf('=');
        if (i < 1) return;
        out[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1));
      });
    } catch (e) {}
    return out;
  };

  /* ============================ 速查矩阵 ============================ */

  var matrix = {};

  /** rows: 二维数组；可搜索 + 单击复制单元格 */
  matrix.table = function (host, cfg) {
    var box = $(host);
    if (!box) return null;
    cfg = cfg || {};
    var head = cfg.head || [], rows = cfg.rows || [];
    box.innerHTML = '';
    if (cfg.search !== false) {
      var inp = el('input', { type: 'search', class: 'tbk-matrix-search', placeholder: tt('search'), 'aria-label': isEn() ? 'Search table' : '搜索表格' });
      box.appendChild(inp);
      inp.addEventListener('input', function () {
        var kw = inp.value.trim().toLowerCase();
        var trs = table.querySelectorAll('tbody tr');
        for (var i = 0; i < trs.length; i++) {
          trs[i].style.display = !kw || trs[i].textContent.toLowerCase().indexOf(kw) >= 0 ? '' : 'none';
        }
      });
    }
    var table = el('table', { class: 'tbk-matrix' });
    if (head.length) {
      var thead = el('thead', {}), tr = el('tr', {});
      head.forEach(function (h) { var th = el('th', {}); th.textContent = h; tr.appendChild(th); });
      thead.appendChild(tr); table.appendChild(thead);
    }
    var tbody = el('tbody', {});
    rows.forEach(function (r) {
      var tr = el('tr', {});
      r.forEach(function (c) {
        var td = el('td', {});
        td.textContent = c;
        td.title = tt('copyTip');
        td.addEventListener('click', function () { exp.copy(String(c)); });
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    box.appendChild(table);
    return table;
  };

  /* ============================ 声明式挂载 ============================ */

  function mountDeclared() {
    try {
      var nodes = document.querySelectorAll('[data-tb]');
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var kind = n.getAttribute('data-tb');
        if (kind === 'history') history.mount(n);
        else if (kind === 'preset') {
          var raw = n.getAttribute('data-tb-presets');
          var list = null;
          try { list = raw ? JSON.parse(raw) : null; } catch (e) { list = null; }
          if (list) preset.bar(n, list, function (p) {
try {
for (var k in p.values) {
if (!Object.prototype.hasOwnProperty.call(p.values, k)) continue;
var f = $('#' + k);
if (!f) continue;
var ev = f.tagName === 'SELECT' ? 'change' : 'input';
f.dispatchEvent(new Event(ev, { bubbles: true }));
f.dispatchEvent(new Event('change', { bubbles: true }));
}
} catch (e) {}
});
        }
      }
    } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('tbk-style')) return;
    var css = [
      '.tbk-presets{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0 12px;}',
      '.tbk-presets-tip{font-size:12px;color:var(--text-muted,#6B7280);}',
      '.tbk-preset-btn{font-size:12px;padding:5px 12px;border-radius:999px;border:1px solid var(--border,#E5E7EB);',
      'background:var(--card-bg,#fff);color:var(--text,#374151);cursor:pointer;transition:.15s;}',
      '.tbk-preset-btn:hover{border-color:var(--primary,#FF6B35);color:var(--primary,#FF6B35);}',
      '.tbk-preset-btn.active{background:var(--primary,#FF6B35);color:#fff;border-color:var(--primary,#FF6B35);}',
      '.tbk-history{margin-top:10px;border-top:1px dashed var(--border,#E5E7EB);padding-top:8px;}',
      '.tbk-history-hd{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text-muted,#6B7280);}',
      '.tbk-link-btn{border:none;background:none;color:var(--text-muted,#6B7280);font-size:12px;cursor:pointer;text-decoration:underline;}',
      '.tbk-history-list{list-style:none;margin:6px 0 0;padding:0;display:flex;flex-direction:column;gap:4px;}',
      '.tbk-history-item{display:flex;gap:10px;width:100%;text-align:left;border:none;background:transparent;',
      'font-size:12px;color:var(--text,#374151);padding:4px 6px;border-radius:6px;cursor:pointer;}',
      '.tbk-history-item:hover{background:var(--bg-subtle,#F9FAFB);}',
      '.tbk-history-time{color:var(--text-muted,#6B7280);flex:0 0 auto;}',
      '.tbk-history-body{flex:1 1 auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.tbk-matrix-search{width:100%;margin-bottom:8px;padding:6px 10px;font-size:13px;border-radius:8px;',
      'border:1px solid var(--border,#E5E7EB);background:var(--card-bg,#fff);color:var(--text,#374151);}',
      '.tbk-matrix{width:100%;border-collapse:collapse;font-size:13px;}',
      '.tbk-matrix th,.tbk-matrix td{border:1px solid var(--border,#E5E7EB);padding:6px 8px;text-align:left;}',
      '.tbk-matrix td{cursor:copy;}',
      '.tbk-matrix tbody tr:hover td{background:var(--bg-subtle,#F9FAFB);}'
    ].join('');
    var st = document.createElement('style');
    st.id = 'tbk-style';
    st.textContent = css;
    document.head.appendChild(st);
  }

  function init() {
    injectStyles();
    mountDeclared();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.TBKit = {
    version: '1.0.0',
    util: {
      fmt: fmt, num: num, toast: toast, el: el, svg: s, palette: PALETTE, isEn: isEn,
      lang: function (en, zh) { return isEn() ? en : zh; },
      parseList: parseList, diffBox: diffBox, exportCsv: exp.csv, exportTable: exportTable,
      erf: erf, normCdf: normCdf, tP2: tP2, tCrit: tCrit, fP: fP, fP2: fP2
    },
    chart: chart,
    preset: preset,
    history: history,
    export: exp,
    share: share,
    matrix: matrix
  };
  window.TBK = TBK;
})();
