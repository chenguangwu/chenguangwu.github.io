#!/usr/bin/env node
/**
 * Generate SEO-crawlable Traditional Chinese pages from the zh-CN source.
 *
 * Source pages remain canonical. zh-tw/ is the generated artifact:
 * HTML and JSON are localized, while shared CSS/JS/images stay at the root.
 * Run through _build.py or `npm run build:i18n`; never edit locale output.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import OpenCC from 'opencc-js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://chenguangwu.github.io';
const MARKER = '.toolbox-opencc-locale';
const ROOT_PAGES = ['index.html', 'search.html', 'chains.html', 'about.html', 'sitemap.html', 'embed.html', '404.html'];
const LOCALES = [
  { code: 'zh-TW', dir: 'zh-tw', to: 'twp', og: 'zh_TW' }
];
// games/ 为新收录的独立游戏页：同样生成繁体版，避免 /zh-tw/games/... 404。
// script/style/pre/code 等标签由 SKIP_TAGS 保护，转换只作用于可见文案。
const PUBLIC_PREFIXES = ['tools/', 'guides/', 'games/'];
const SKIP_TAGS = new Set(['script', 'style', 'pre', 'code', 'textarea', 'template']);
const TRANSLATABLE_ATTRS = new Set(['title', 'placeholder', 'aria-label', 'alt', 'data-i18n-fb', 'data-i18n-ph-fb', 'data-i18n-title-fb', 'data-zh']);
const DEFAULT_WORKERS = Math.min(4, Math.max(1, availableParallelism()));

function normalizeRel(rel) {
  return rel.split(path.sep).join('/').replace(/^\.\//, '');
}

async function exists(file) {
  try { await fs.access(file); return true; } catch { return false; }
}

async function walk(dir, extension) {
  const out = [];
  async function visit(current) {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) await visit(full);
      else if (entry.isFile() && entry.name.endsWith(extension)) out.push(full);
    }
  }
  if (await exists(dir)) await visit(dir);
  return out.sort();
}

async function sourcePages() {
  const pages = [];
  for (const name of ROOT_PAGES) {
    const full = path.join(ROOT, name);
    if (await exists(full)) pages.push(full);
  }
  for (const prefix of PUBLIC_PREFIXES) {
    const found = await walk(path.join(ROOT, prefix), '.html');
    pages.push(...found.filter((file) => !file.endsWith('.en.html')));
  }
  return pages;
}

function isPublicHtml(rel) {
  return ROOT_PAGES.includes(rel) || PUBLIC_PREFIXES.some((prefix) => rel.startsWith(prefix));
}

function urlPath(rel) {
  return rel === 'index.html' ? '/' : `/${rel}`;
}

function localeUrl(locale, rel) {
  return rel === 'index.html' ? `${SITE}/${locale.dir}/` : `${SITE}/${locale.dir}/${rel}`;
}

function originalUrl(rel) {
  return `${SITE}${urlPath(rel)}`;
}

function splitUrl(raw) {
  const match = raw.match(/^([^?#]*)([?#][\s\S]*)?$/);
  return { base: match ? match[1] : raw, suffix: match?.[2] || '' };
}

function isExternal(raw) {
  return !raw || raw.startsWith('#') || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw);
}

function resolveTarget(fromRel, raw) {
  const { base, suffix } = splitUrl(raw);
  if (isExternal(base)) return null;
  const clean = base.startsWith('/') ? base.slice(1) : path.posix.normalize(path.posix.join(path.posix.dirname(fromRel), base));
  if (clean.startsWith('../')) return null;
  return { rel: clean, suffix };
}

function rewriteAssetUrl(fromRel, raw, locale) {
  const target = resolveTarget(fromRel, raw);
  if (!target) return raw;
  // Existing standalone English guide pages remain their own canonical files;
  // they are not OpenCC source pages and therefore are not generated below
  // each Traditional locale.
  if (target.rel.endsWith('.en.html')) return `/${target.rel}${target.suffix}`;
  if (isPublicHtml(target.rel)) return `/${locale.dir}/${target.rel}${target.suffix}`;
  if (target.rel.startsWith('json/')) return `/${locale.dir}/${target.rel}${target.suffix}`;
  return `/${target.rel}${target.suffix}`;
}

function rewriteHostedUrl(raw, fromRel, locale) {
  if (!raw || !raw.startsWith(SITE)) return raw;
  const suffix = raw.slice(SITE.length);
  const { base, suffix: query } = splitUrl(suffix);
  const rel = base.replace(/^\//, '') || 'index.html';
  if (isPublicHtml(rel)) return `${localeUrl(locale, rel)}${query}`;
  return raw;
}

function convertJson(value, converter) {
  if (typeof value === 'string') return converter(value);
  if (Array.isArray(value)) return value.map((item) => convertJson(item, converter));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = convertJson(item, converter);
    return out;
  }
  return value;
}

function setJsonLdLocale(value, locale) {
  if (Array.isArray(value)) return value.map((item) => (item === 'zh-CN' || item === 'zh_CN') ? locale.code : setJsonLdLocale(item, locale));
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      value[key] = key === 'inLanguage' ? locale.code : setJsonLdLocale(item, locale);
    }
  }
  return value;
}

function rewriteJsonLdUrls(value, fromRel, locale) {
  if (typeof value === 'string') return rewriteHostedUrl(value, fromRel, locale);
  if (Array.isArray(value)) return value.map((item) => rewriteJsonLdUrls(item, fromRel, locale));
  if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) value[key] = rewriteJsonLdUrls(item, fromRel, locale);
  }
  return value;
}

async function copyLocalizedJson(locale, converter) {
  const files = await walk(path.join(ROOT, 'json'), '.json');
  for (const file of files) {
    const rel = normalizeRel(path.relative(ROOT, file));
    const destination = path.join(ROOT, locale.dir, rel);
    await fs.mkdir(path.dirname(destination), { recursive: true });
    const raw = await fs.readFile(file, 'utf8');
    const payload = JSON.parse(raw);
    await fs.writeFile(destination, `${JSON.stringify(convertJson(payload, converter))}\n`, 'utf8');
  }
}

async function buildFullPack(locale, converter) {
  // Dynamic chrome (header/footer/nav injected by common.js & nav-menu.js) is
  // shared JS, not part of the converted HTML, so its data-i18n fallback text
  // stays Simplified. This pack supplies the Traditional Chinese values for every
  // data-i18n key used across the site, so the static /zh-tw/ pages render fully
  // Traditional (otherwise the chrome would fall back to Simplified Chinese).
  const keys = {};
  const base = {
    'brand.sub': '工具百科',
    'bc.home': '首页',
    'nav.back': '← ToolBox',
    'tool.related': '🔗 相关工具',
    'tool.notes': '⚠️ 使用说明与注意事项',
    'tool.guide_link': '📖 使用指南',
    'common.loading': '加载中…',
    'footer.desc': '5000+ 跨行业纯前端工具，数据不离开你的浏览器。',
    'footer.privacy': '纯前端 · 数据不离开浏览器',
    'search.placeholder': '搜索工具、分类或功能...',
    'state.load_fail': '加载失败，请刷新后重试',
    // 下列键在全仓有多个兜底文案（措辞细微不同/大小写 emoji 差异），语义一致，
    // 由自动扫描判为冲突；这里给出权威简体值（tool.copy_ok 取 common.js I18N_MSG 的规范值）。
    'tool.copy_ok': '已复制结果',
    'search.results': '🔍 搜索结果',
    'search.no_match': '没有找到匹配的工具',
    'search.no_match_hint': '试试其他关键词，或看看这些相关工具：',
    'search.results_truncated': '共找到 {n} 个相关工具，已为你展示相关性最高的前 {m} 个'
  };
  for (const [k, v] of Object.entries(base)) if (!(k in keys)) keys[k] = v;

  // Scan all source HTML + injected chrome JS (exclude zh-tw/ output and the
  // generated locale pack itself) for data-i18n + data-i18n-fb pairs.
  const files = [];
  for (const name of ROOT_PAGES) {
    const f = path.join(ROOT, name);
    if (await exists(f)) files.push(f);
  }
  for (const prefix of ['tools/', 'guides/']) {
    files.push(...await walk(path.join(ROOT, prefix), '.html'));
  }
  const jsDir = path.join(ROOT, 'js');
  if (await exists(jsDir)) files.push(...await walk(jsDir, '.js'));

  const reFbBefore = /data-i18n="([^"]+)"[^>]*data-i18n-fb="([^"]*)"/g;
  const reFbAfter = /data-i18n-fb="([^"]*)"[^>]*data-i18n="([^"]+)"/g;
  // JS-only keys: 运行时由 T('key','简体兜底') / _t(...) / i18nText(...) 调用的文案，没有
  // data-i18n 属性可扫（如 tool-search.js 的下拉文案、app.js 的空态文案）。不在这里补齐，
  // 静态 /zh-tw/ 页就会回退成简体兜底。JS 文件排在 HTML 之后扫描，且用 in 判重，
  // 因此只能填空缺、不会覆盖 HTML 属性给出的值。
  //
  // ⚠️ 冲突守卫：包值会**覆盖**调用点自己的兜底文案，所以只有当该键在全仓所有调用点
  // 用的是同一个兜底文案时才可写入。像 toast.saved / toast.copy_success 这类泛化键，
  // 各工具页传入的是页面专属前缀（"推荐中心距 "、"已添加："…），塞单一包值会让繁体页
  // 显示错文案 —— 这类键一律跳过（保持回退到各页自己的简体兜底，语义不变）。
  // 兜底文案恰好等于键名（如 tool.copy_ok）者同样跳过，此时由 common.js 的 I18N_MSG 兜底。
  const reCall = /(?:\bT|_t|i18nText)\s*\(\s*['"]([A-Za-z][\w]*(?:\.[\w]+)+)['"]\s*,\s*['"]([^'"]*)['"]/g;
  const jsCand = new Map();   // key -> 兜底文案；null 表示出现多种兜底文案（冲突，弃用）
  for (const file of files) {
    let txt;
    try { txt = await fs.readFile(file, 'utf8'); } catch { continue; }
    let m;
    reFbBefore.lastIndex = 0;
    while ((m = reFbBefore.exec(txt))) { if (!(m[1] in keys)) keys[m[1]] = m[2]; }
    reFbAfter.lastIndex = 0;
    while ((m = reFbAfter.exec(txt))) { if (!(m[2] in keys)) keys[m[2]] = m[1]; }
    reCall.lastIndex = 0;
    while ((m = reCall.exec(txt))) {
      const k = m[1], v = m[2];
      if (k in keys) continue;                                  // HTML 属性/base 已定值，优先
      if (!jsCand.has(k)) jsCand.set(k, v);
      else if (jsCand.get(k) !== v) jsCand.set(k, null);        // 多种兜底 → 冲突
    }
  }
  const conflicted = [];
  for (const [k, v] of jsCand) {
    if (v == null || v === k) { conflicted.push(k); continue; }
    if (!(k in keys)) keys[k] = v;
  }
  if (conflicted.length) {
    console.log(`[opencc] 跳过 ${conflicted.length} 个多义/自指 JS 键（保持各页自身兜底）：${conflicted.join(', ')}`);
  }

  const out = {};
  for (const [k, v] of Object.entries(keys)) out[k] = converter(v == null ? '' : String(v));
  await fs.writeFile(path.join(ROOT, 'i18n', `locale-${locale.code}.json`),
    `${JSON.stringify(out, null, 2)}\n`, 'utf8');
  console.log(`[opencc] locale-${locale.code}.json: ${Object.keys(out).length} keys`);
}

async function readHtmlHead(file) {
  // Locale metadata is injected before </head>. Reading the whole multi-MB
  // tool body during --check added avoidable I/O on CI and sandbox disks.
  const handle = await fs.open(file, 'r');
  try {
    const buffer = Buffer.allocUnsafe(128 * 1024);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return buffer.toString('utf8', 0, bytesRead);
  } finally {
    await handle.close();
  }
}

function localeHead(rel, locale) {
  const cn = originalUrl(rel);
  const en = `${cn}${cn.includes('?') ? '&' : '?'}lang=en-US`;
  const links = [
    '<!-- TOOLBOX-HREFLANG -->',
    `<link rel="alternate" hreflang="zh-CN" href="${cn}">`,
    ...LOCALES.map((item) => `<link rel="alternate" hreflang="${item.code}" href="${localeUrl(item, rel)}">`),
    `<link rel="alternate" hreflang="en-US" href="${en}">`,
    `<link rel="alternate" hreflang="x-default" href="${cn}">`,
    `<meta property="og:locale" content="${locale.og}">`,
    '<meta property="og:locale:alternate" content="zh_CN">',
    '<meta property="og:locale:alternate" content="en_US">'
  ];
  return links.join('\n') + '\n';
}

function rewriteSeo(html, rel, locale) {
  const canonical = localeUrl(locale, rel);
  // 旧实现会从 hreflang 标记一直删到 </head>。构建脚本后来会在该标记
  // 之后注入导航资源（nav-menu.css / industry-info.js / nav-menu.js），因此
  // 不能把标记之后的整段 head 一起移除；只清理旧的语言标签，其他资源原样保留。
  //
  // 2026-09-29 修复：以下替换原先作用于整篇 HTML，会把内联 <script> 字符串中的
  // `<meta property="og:locale" content="'+escA(loc)+'">` 一并删成换行（造成 JS
  // 语法错误、计算器静默失效），并把 og:url 的模板值替换成硬编码 canonical
  // （工具输出错误）。og-meta-tag-generator 即因此中招。现限定在首个
  // <head>…</head> 段内执行（head 段内没有会生成这些标签的内联脚本）。
  const hm = /<head\b[^>]*>[\s\S]*?<\/head>/i.exec(html);
  if (!hm) return html;
  let head = hm[0];
  head = head.replace(/<!-- TOOLBOX-HREFLANG -->\s*/gi, '');
  head = head.replace(/\s*<link\b[^>]*\bhreflang=[^>]*>\s*/gi, '\n');
  head = head.replace(/\s*<meta\b[^>]*\bproperty=["']og:locale(?::alternate)?["'][^>]*>\s*/gi, '\n');
  head = head.replace(/(<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["'])[^"']*(["'])/i, `$1${canonical}$2`);
  head = head.replace(/(<meta\b[^>]*\bproperty=["']og:url["'][^>]*\bcontent=["'])[^"']*(["'])/i, `$1${canonical}$2`);
  head = head.replace(/<\/head>/i, `${localeHead(rel, locale)}</head>`);
  return html.slice(0, hm.index) + head + html.slice(hm.index + hm[0].length);
}

function transformHtml(raw, rel, locale, converter) {
  let html = raw.replace(/<html\b([^>]*)>/i, (all, attrs) => {
    const cleaned = attrs.replace(/\s(?:lang|data-opencc-locale)=["'][^"']*["']/gi, '');
    return `<html${cleaned} lang="${locale.code}" data-opencc-locale="${locale.dir}">`;
  });
  // script/style/noscript contents are protected from language conversion, but
  // their opening tags still need root-safe asset URLs in a nested locale path.
  html = html.replace(/<(?!\/)([a-z][\w:-]*)([^>]*)>/gi, (all, tag, attrs) => {
    const rewritten = attrs.replace(/\s(href|src|action)=(["'])([\s\S]*?)\2/gi,
      (match, name, quote, value) => ` ${name}=${quote}${rewriteAssetUrl(rel, value, locale)}${quote}`);
    return `<${tag}${rewritten}>`;
  });
  // 先抽出受保护块（script/style/pre/code/textarea/template）再切分标签。
  // 这些块的内容不参与语言转换，但块内可能出现裸 "<"（例如 JSON-LD 的 FAQ
  // 文本写「<P3 或短期明显下降」）。若不先抽出，标签切分正则会把 "<P3 …"
  // 当成标签并一路吞到后面的 ">"，连带吃掉 </script>，使 depth 计数失衡；
  // 其后所有 meta 都会被判定为受保护内容而跳过转换（growth-chart 的
  // twitter:title / twitter:description 即因此残留简体）。
  const protectedBlocks = [];
  html = html.replace(
    /<(script|style|pre|code|textarea|template)\b([^>]*)>([\s\S]*?)<\/\1>/gi,
    (all, tag, attrs, body) => {
      protectedBlocks.push({ tag: tag.toLowerCase(), attrs, body, all });
      return `\u0000TB-PROTECT-${protectedBlocks.length - 1}\u0000`;
    });
  let depth = 0;
  // Split only on a real tag (a letter must immediately follow '<'). This
  // deliberately leaves prose such as "<120 mmHg" as text rather than
  // consuming it through the next real tag.
  html = html.split(/(<\/?[a-zA-Z][^>]*>)/g).map((token) => {
    if (!token) return token;
    if (!token.startsWith('<')) return depth ? token : converter(token);
    const name = token.match(/^<\/?\s*([a-zA-Z][\w:-]*)/);
    if (!name) return depth ? token : converter(token);
    const close = /^<\//.test(token);
    const tag = name[1].toLowerCase();
    if (close) {
      if (SKIP_TAGS.has(tag)) depth = Math.max(0, depth - 1);
      return token;
    }
    const protectedTag = SKIP_TAGS.has(tag);
    if (protectedTag) {
      depth += 1;
      return token;
    }
    if (depth) return token;
    return token.replace(/\s([\w:-]+)=(["'])([\s\S]*?)\2/g, (match, attr, quote, value) => {
      const lower = attr.toLowerCase();
      if (TRANSLATABLE_ATTRS.has(lower)) return ` ${attr}=${quote}${converter(value)}${quote}`;
      // meta 的 content 一律转繁体。
      // 此处原为白名单（description / og:description / og:title），实测漏转了
      // twitter:title、twitter:description、og:image:alt、twitter:image:alt，
      // 导致繁体页残留简体元数据（分享卡片、聚合摘要与页面标题语言不一致）。
      // OpenCC 对 ASCII、URL、数字均无影响，故不再维护这份易漏的白名单。
      if (tag === 'meta' && lower === 'content') {
        return ` ${attr}=${quote}${converter(value)}${quote}`;
      }
      return match;
    });
  }).join('');
  // 放回受保护块。JSON-LD 需要解析后转换文本值并重写其中的 URL，
  // 其余块（含内联脚本、样式表）原样还原。
  html = html.replace(/\u0000TB-PROTECT-(\d+)\u0000/g, (all, index) => {
    const block = protectedBlocks[Number(index)];
    if (!block) return all;
    if (block.tag === 'script' && /\btype=["']application\/ld\+json["']/i.test(block.attrs)) {
      try {
        const parsed = rewriteJsonLdUrls(setJsonLdLocale(convertJson(JSON.parse(block.body), converter), locale), rel, locale);
        // 必须转义 <：FAQ 答案里可能引用 </script> 字面量（如 js-escape），
        // 直接 JSON.stringify 会把 HTML 解析器提前闭合脚本，导致整段内联 JS 语法错误。
        return `<script${block.attrs}>${JSON.stringify(parsed).replace(/</g, '\\u003c')}</script>`;
      } catch { return block.all; }
    }
    return block.all;
  });
  // The homepage deliberately pre-renders a few English i18n nodes. Restore
  // only those known, simple nodes from their source fallback. A generic
  // cross-page regex is unsafe because historical guide prose can contain raw
  // '<' comparison symbols.
  const staticFallbackKeys = ['hero.title', 'hero.sub', 'hero.tags', 'hero.chain',
    'foot.tool_json', 'foot.tool_qr', 'foot.tool_pwd', 'foot.tool_color',
    'foot.tool_regex', 'foot.tool_timestamp'];
  html = html.replace(/(<([a-z][\w:-]*)\b[^>]*\bdata-i18n=(["'])([^"']+)\3[^>]*\bdata-i18n-fb=(["'])([^"']*)\5[^>]*>)([^<]*)(<\/\2>)/gi,
    (all, open, tag, keyQuote, key, fallbackQuote, fallback, text, close) =>
      staticFallbackKeys.includes(key) ? `${open}${converter(fallback)}${close}` : all);
  html = rewriteSeo(html, rel, locale);
  return html.replace(/[ \t]+(?=\r?\n)/g, '');
}

async function buildPageChunk(locale, pages) {
  const converter = OpenCC.Converter({ from: 'cn', to: locale.to });
  const destination = path.join(ROOT, locale.dir);
  for (const page of pages) {
    const rel = normalizeRel(path.relative(ROOT, page));
    const out = path.join(destination, rel);
    const raw = await fs.readFile(page, 'utf8');
    await fs.writeFile(out, transformHtml(raw, rel, locale, converter), 'utf8');
  }
}

function runPageWorker(locale, pages) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), {
      workerData: { task: 'build-pages', locale, pages }
    });
    worker.once('error', reject);
    worker.once('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`OpenCC worker exited with code ${code}`));
    });
  });
}

async function buildLocale(locale, pages) {
  const destination = path.join(ROOT, locale.dir);
  const haveMarker = await exists(destination) && await exists(path.join(destination, MARKER));
  if (haveMarker) {
    // 增量重建：直接覆盖重写当前源页，不删除整个目录。
    // zh-tw 是 git 忽略的可重建产物，整目录删除会触发批量删除保护；
    // 增量覆盖既能正常重建，又无需删除，残留的旧文件无害（不提交、线上 Actions 会重建）。
    await fs.mkdir(destination, { recursive: true });
  } else {
    if (await exists(destination)) {
      await fs.rm(destination, { recursive: true, force: true });
    }
    await fs.mkdir(destination, { recursive: true });
  }
  const outputDirs = new Set(pages.map((page) =>
    path.dirname(path.join(destination, normalizeRel(path.relative(ROOT, page))))
  ));
  await Promise.all([...outputDirs].map((dir) => fs.mkdir(dir, { recursive: true })));

  const requestedWorkers = Number.parseInt(process.env.TOOLBOX_OPENCC_WORKERS || '', 10);
  const workerCount = Math.min(
    pages.length,
    Number.isFinite(requestedWorkers) && requestedWorkers > 0 ? requestedWorkers : DEFAULT_WORKERS
  );
  if (workerCount === 1) {
    await buildPageChunk(locale, pages);
  } else {
    const chunks = Array.from({ length: workerCount }, () => []);
    pages.forEach((page, index) => chunks[index % workerCount].push(page));
    await Promise.all(chunks.map((chunk) => runPageWorker(locale, chunk)));
  }

  const converter = OpenCC.Converter({ from: 'cn', to: locale.to });
  await copyLocalizedJson(locale, converter);
  await buildFullPack(locale, converter);

  await fs.writeFile(path.join(destination, MARKER), `generated from zh-CN by scripts/gen_opencc_locales.mjs\n`, 'utf8');
  console.log(`[opencc] ${locale.dir}: ${pages.length} HTML pages + localized JSON (${workerCount} workers)`);
}

async function check() {
  const pages = await sourcePages();
  let failed = false;
  for (const locale of LOCALES) {
    const root = path.join(ROOT, locale.dir);
    if (!await exists(path.join(root, MARKER))) { console.error(`[opencc] missing ${locale.dir}/${MARKER}`); failed = true; continue; }
    for (const page of pages) {
      const rel = normalizeRel(path.relative(ROOT, page));
      const file = path.join(root, rel);
      if (!await exists(file)) { console.error(`[opencc] missing ${locale.dir}/${rel}`); failed = true; continue; }
      const html = await readHtmlHead(file);
      if (!html.includes(`lang="${locale.code}"`) || !html.includes(`hreflang="${locale.code}"`)) {
        console.error(`[opencc] invalid locale head: ${locale.dir}/${rel}`); failed = true;
      }
    }
  }
  if (failed) process.exitCode = 1;
  else console.log(`[opencc] verified ${pages.length} pages for ${LOCALES.length} locales`);
}

if (!isMainThread) {
  if (workerData?.task !== 'build-pages') throw new Error('Unknown OpenCC worker task');
  await buildPageChunk(workerData.locale, workerData.pages);
  parentPort?.postMessage({ ok: true });
} else {
  const pages = await sourcePages();
  if (process.argv.includes('--check')) await check();
  else for (const locale of LOCALES) await buildLocale(locale, pages);
}
