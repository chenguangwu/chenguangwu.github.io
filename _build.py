#!/usr/bin/env python3
"""
ToolBox Build Script
====================
Scans tools/ directory, extracts metadata, assigns categories and industries,
generates tools.json, injects tools array into index.html, generates sitemap.xml.

Usage: python3 _build.py

Metadata priority for each tool:
1. <meta name="toolbox" content="key=val,key=val"> tags in HTML head
2. <title> - tool name
3. <h2> - description
4. Filename-based category/industry rules
"""
import os
import sys
import re
import json
import glob
import hashlib
import subprocess
import html
import atexit
from concurrent.futures import ThreadPoolExecutor

# 全站工具描述的唯一权威源：scripts/tool_desc_source.py
# 分类页 .t-zh-desc 与 compute_zh_desc（→ tools.json 的 d，供搜索/首页/导航消费）
# 必须共用同一套解析逻辑，否则又会出现「分类页有描述、搜索与导航没有」的不一致。
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scripts'))
import tool_desc_source as TDS
# 分类聚合页差异化 SEO 正文（修复 GSC「Thin Content」：全站共用套话导致页面互为重复）
import category_auto_content as CAUTO
# 基线安全 meta 幂等注入（覆盖分类页/指南/根页面等非工具详情页）
import security_meta as SECMETA


def _strip_seo_extra(s):
    """剥离构建期追加的 SEO 标题修饰与品牌残留（幂等）：`工具名 - XX在线工具` -> `工具名`。
    用于 t['name'] 解析：第二次构建时页面 <title> 已含修饰，若不剥离会把修饰
    当工具名导致嵌套（实测污染 tools.json 763 条 / 分类卡片）。
    另外丢弃 `在线工具 / 免费在线工具 / 工具 / 在线` 这类纯噪声分段
    （历史数据里存在 `工具名 - 在线工具` 形式的命名）。"""
    # 品牌尾串必须先剥（2026-11-14）：`<title>` 形如
    # `名 - 修饰 | ToolBox免费在线工具箱`。若先走下面的 `免费在线工具` 全局替换，
    # 会把尾串里的 `免费在线工具箱` 打成残片 `箱`（子串误伤），再也认不出来，
    # 残片最终污染相关工具卡的 rt-name 锚文本（实测 6501 张卡片带此尾串）。
    s = s or ''
    _had_brand_tail = bool(re.search(r'[\|｜]\s*ToolBox\s*免费在线工具箱\s*$', s))
    s = re.sub(r'\s*[\|｜]\s*ToolBox\s*免费在线工具箱\s*$', '', s).strip()
    s = re.sub(r'\s*[\|｜]\s*ToolBox\s*$', '', s).strip()
    s = re.sub(r'^ToolBox\s*免费在线工具箱\s*[\|｜]\s*', '', s).strip()
    # 命中品牌尾串 ⇒ 该串必为 `<title>` 全量文本，第一个分隔符之后一律是 SEO 修饰
    # （形如 `- 免费开发工具，在线呼吸计时器`、`- 标准二维码生成与 PNG/SVG 导出`），
    # 直接截断才是纯工具名。无品牌尾串则不动，避免误伤本身含 ` - ` 的真实名称。
    if _had_brand_tail:
        s = re.split(r'\s+[-—–]\s+', s, 1)[0].strip() or s
    s = s.replace('（免费）', '').replace('免费在线工具', '').strip()
    prev = None
    while s and s != prev:
        prev = s
        s = re.sub(r'\s*[-—–]\s*[^-—–]{2,16}在线工具\s*$', '', s).strip()
        s = s.replace(' - ToolBox', '').replace(' | ToolBox', '').strip()
    if re.search(r'\s+[-—–]\s+', s):
        parts = [p.strip() for p in re.split(r'\s+[-—–]\s+', s)]
        kept = [p for p in parts if p and p not in ('在线工具', '免费在线工具', '工具', '在线')]
        if kept:
            s = ' - '.join(kept)
    return s


# ---------------------------------------------------------------------------
# SEO 标题增强（2026-09-23 第二轮）
# 目标：工具页 <title>/og:title/twitter:title = 「工具名 + 干净功能修饰」，只在
# head 元数据生效；页面内可见工具名（h1 / 分类卡片 / 列表）保持纯名不变。
# 取修饰来源 = i18n 该工具的 zh-CN.intro / desc，优先「动宾短语」，其次完整分句；
# 全不达标时用模板「免费在线<行业>工具」兜底，保证标题信息量。
# 硬约束：绝不产出残句（以虚词/符号开头、悬空结尾）、绝不与工具名重复、
# 绝不在词中间硬截断（裁剪只在分隔符处）。
# ---------------------------------------------------------------------------
SEO_LEAD_BAD = (
    '由', '输入', '根据', '按照', '按', '将', '把', '以', '从', '用', '使用', '基于', '通过',
    '对', '在', '选择', '填写', '设置', '本工具', '工具', '支持', '适用于', '适合', '用于',
    '可', '能', '与', '及', '和', '的', '并', '且', '也', '其', '该', '此', '这', '那', '被',
    '给', '使', '让', '需', '应', '如', '若', '是', '有', '为', '则', '即', '器', '率', '值',
    '度', '量', '表', '者', '性', '中', '内', '前', '后', '上', '下', '时', '来', '去', '到',
)
SEO_TAIL_BAD = (
    '的', '与', '和', '及', '在', '为', '是', '并', '且', '等', '以', '从', '按', '将', '把',
    '对', '由', '于', '而', '则', '或', '其', '之', '了', '着', '过', '如',
)
SEO_WEAK_MOD = (
    '计算器', '转换器', '生成器', '估算器', '演示器', '观察器', '模拟器', '校验器', '查询器',
    '解析器', '计算', '转换', '生成', '查询', '校验', '器', '工具', '在线工具',
)
SEO_BOILER = (
    '纯前端', '无需联网', '不上传', '离线', '免费', '浏览器', '本地处理', '本地运行', '一键',
    '在线工具', '工具', '打开即', '实时', '可视化对比', '数据不', '适合', '适用于', '用于',
)
SEO_VERBS = ('计算', '求出', '求得', '求', '估算', '换算', '转换为', '转换', '生成', '校验', '核验',
             '查询', '检索', '评估', '分析', '对比', '编码', '解码', '规范化', '解析', '判断', '判定',
             '确定', '得出', '绘制', '模拟', '压缩', '移除', '提取', '过滤', '排序', '去重',
             '格式化', '可视化', '统计')
SEO_VERB_RE = '(?:' + '|'.join(SEO_VERBS) + ')'
SEO_SEP_CHARS = ' -—–:：、,，。；;·'
# 残片标题：历史自动派生残留（`公式`、`mod b`、`与 ∛x`、`≥ ħ / 2`、`/ L / E / M`）
SEO_FRAG_TITLE_RE = re.compile(
    r'^(?:与|及|和|≥|≤|＞|＜|>|<|/|、|（|\()|^公式$|^[0-9A-Za-z /·×*+^\-]{2,12}$')


def _seo_is_fragment_title(s):
    return bool(s) and bool(SEO_FRAG_TITLE_RE.match(s.strip()))


def _seo_cn(s):
    return re.findall(r'[\u4e00-\u9fff]', s)


def _seo_clean_text(s):
    """去首尾分隔符；仅当括号不配平时丢弃尾部悬空的 “（…” 片段（保留成对的括号）。"""
    s = re.sub(r'\s+', ' ', s or '').strip().strip(SEO_SEP_CHARS).strip()
    for _ in range(3):
        if s.count('（') + s.count('(') > s.count('）') + s.count(')'):
            i = max(s.rfind('（'), s.rfind('('))
            if i <= 0:
                break
            s = s[:i].strip(SEO_SEP_CHARS).strip()
        else:
            break
    return s


def _seo_skel(s):
    return re.sub(r'[^0-9a-zA-Z\u4e00-\u9fff]', '', s or '').lower()

def _seo_split_clauses(src):
    """按标点切分候选修饰；保护数字区间中的 en/em dash（如 0–360°），
    避免标题在 0 处被截成半截范围。同时保护 `UTF-8`／`ISO-8859-1` 这类
    字母-数字连字符术语，否则会被切成「UTF」+「8 中文…」并在 <title> 里留下悬空的 8。"""
    src = re.sub(r'(\d)\s*[–—]\s*(\d)', '\\1\ue000\\2', src or '')
    src = re.sub(r'([A-Za-z])\s*-\s*(\d)', '\\1\ue001\\2', src)
    parts = re.split(r'[，。；：、！？,;|/—–\-（）()\[\]]', src)
    return [p.replace('\ue000', '–').replace('\ue001', '-') for p in parts]


def _seo_ind_label(ind_label):
    """行业标签规整：去前缀英文（`IT 开发` -> `开发`）、去尾部「工具/在线」。"""
    lab = re.sub(r'^[A-Za-z0-9&/]{1,6}\s+(?=\S)', '', ind_label or '') or (ind_label or '')
    return re.sub(r'(?:工具|在线)+$', '', lab).strip()


def _seo_mod_ok(cand, name, min_cn):
    if not cand or not (4 <= len(cand) <= 24):
        return False
    # 单位换算口径（「每 5 个正确字符计 1 词」）是算法说明，不是功能修饰；
    # 选进 <title> 会挤掉行业标签。独立的「每 3 字节 → 4 字符」「每100mL…颗粒数」
    # 等功能描述不含「计 N」，不受影响（实测外溢会降级两页既有优质标题）。
    if re.match(r'^每\s*\d', cand) and re.search(r'计\s*\d', cand):
        return False
    if not (min_cn <= len(_seo_cn(cand)) <= 14):
        return False
    if any(b in cand for b in SEO_BOILER):
        return False
    head = cand[0]
    if not (re.match(r'[\u4e00-\u9fff]', head) or re.match(r'[0-9A-Za-z]', head)):
        return False
    if cand.startswith(SEO_LEAD_BAD) or cand.endswith(SEO_WEAK_MOD):
        return False
    if cand.endswith(SEO_TAIL_BAD):
        return False
    cn, nn = set(_seo_cn(cand)), set(_seo_cn(name))
    sn, sc = _seo_skel(name), _seo_skel(cand)
    if sn and (sn in sc or sc in sn):
        return False
    if cn and len(cn - nn) < 3:            # 关键词未新增 → 与工具名重复
        return False
    return True


def _seo_modifier(name, intro, desc, ind_label):
    """从 i18n 文案里挑一个干净的功能修饰；挑不到返回模板串。"""
    for src in (intro, desc):
        if not src:
            continue
        for m in re.finditer(SEO_VERB_RE + r'([^，。；：、！？,;]{2,26})', src):
            obj = re.split(r'[（(=＝\[]', m.group(1))[0]
            obj = re.split(r'(?:并|且|以及|同时|即可|以便|从而|供|与|及|和)', obj)[0]
            obj = re.sub(r'^(了|出|得|到|为)', '', _seo_clean_text(obj))
            obj = _seo_clean_text(obj)
            if _seo_mod_ok(obj, name, 4):
                return obj
    for src in (intro, desc):
        if not src:
            continue
        for clause in _seo_split_clauses(src):
            clause = _seo_clean_text(clause)
            if name and _seo_skel(name) and _seo_skel(name) in _seo_skel(clause):
                clause = _seo_clean_text(clause.replace(name, ''))
            clause = re.sub(r'^(了|出|得|到|为)', '', _seo_clean_text(clause))
            if _seo_mod_ok(clause, name, 5):
                return clause
    return '免费在线%s工具' % _seo_ind_label(ind_label)


def seo_tool_title(base, intro, desc, ind_label):
    """SEO 标题 = 工具名 [+ 干净功能修饰]；工具名已足够长时不追加。"""
    b = _strip_seo_extra(_seo_clean_text(base))
    if not ((len(_seo_cn(b)) < 8) or (len(b) < 20)):
        return b
    if re.search(r'\s[-—–]\s', b):
        return b                    # 工具名本身已是「名 - 描述」复合形式 → 不再叠加
    mod = _seo_modifier(b, intro, desc, ind_label)
    if not mod.startswith('免费在线') and len('%s - %s' % (b, mod)) < 20:
        mod = '免费在线%s工具' % _seo_ind_label(ind_label)   # 修饰过短 → 模板保信息量
    t = '%s - %s' % (b, mod)
    if len(t) > 60:                                          # 只在分隔符处裁剪
        cut = t[:60]
        for sep in (' ', '，', '、', '（', '：'):
            i = cut.rfind(sep)
            if i >= 30:
                cut = cut[:i]
                break
        t = re.sub(r'[' + re.escape(SEO_SEP_CHARS) + r']+$', '', cut).strip()
    return t


# 英文描述退化套话（与 scripts/audit_en_meta_degenerate.py::BOILER 同源）：任何来源
# (override.ed / i18n en-US.intro / 历史生成器产物) 只要残留这些尾串，构建期一律剥除，
# 从源头杜绝「Name - convert values online with instant results.」式退化 desc-en 回流。
_EN_DESC_BOILER = (
    "produce results instantly in your browser",
    "online utility on toolbox",
    "online utility on ToolBox",
    "compute values online with accurate results",
    "convert values online with instant results",
    "check and validate inputs online",
    "compare values online with clear output",
    "run and process online in your browser",
    "format text online with instant output",
    "view and preview content online",
    "pick and choose options online",
    "encode and decode securely in your browser",
    "obfuscate and minify code online",
    "generate results online for free and instantly",
    "generate results online, free and instant",
    "runs the calculation locally in your browser",
    "Free online tool on ToolBox",
    "Free online tool on toolbox",
)


def _clean_en_desc(s):
    """Strip the identical boilerplate suffix from English meta descriptions.

    Source data (industry-*.json `ed` / EN_OVERRIDE `ed`) may carry the identical
    template "X Generator - produce results instantly in your browser." etc., which
    hurts SEO uniqueness and reads as degenerate; keep only each tool's unique English
    prefix. Also guards against re-injecting the template on every build (it otherwise
    overwrites hand-trimmed desc-en edits in tools/*.html).
    """
    if not s:
        return s
    s = str(s).strip()
    for marker in _EN_DESC_BOILER:
        idx = s.find(marker)
        if idx != -1:
            return s[:idx].strip().rstrip('.').strip()
    return s

ROOT = os.path.dirname(os.path.abspath(__file__))
README_PATH = os.path.join(ROOT, 'README.md')
sys.path.insert(0, os.path.join(ROOT, 'scripts'))


def _configured_build_workers(item_count=None):
    """Return a conservative worker count for independent per-file work.

    CI and sandbox hosts can expose a very large CPU count while providing much
    less real I/O capacity. Cap the default to avoid making cold builds slower
    through disk contention; TOOLBOX_BUILD_WORKERS=1 remains the deterministic
    troubleshooting escape hatch.
    """
    raw = os.environ.get('TOOLBOX_BUILD_WORKERS', '').strip()
    try:
        requested = int(raw) if raw else min(8, max(1, os.cpu_count() or 1))
    except ValueError:
        requested = min(8, max(1, os.cpu_count() or 1))
    workers = max(1, requested)
    if item_count is not None:
        workers = min(workers, max(1, item_count))
    return workers


def _round_robin_chunks(items, chunk_count):
    chunks = [[] for _ in range(max(1, chunk_count))]
    for index, item in enumerate(items):
        chunks[index % len(chunks)].append(item)
    return [chunk for chunk in chunks if chunk]


# 工具页 / 落地页 critical CSS 内联（弱网首屏防白屏/FOUC）。单一来源 scripts/critical_tool_css.txt。
CRITICAL_TOOL_CSS = ''
_crit_path = os.path.join(ROOT, 'scripts', 'critical_tool_css.txt')
if os.path.isfile(_crit_path):
    try:
        CRITICAL_TOOL_CSS = open(_crit_path, encoding='utf-8').read().strip()
    except Exception:
        CRITICAL_TOOL_CSS = ''
try:
    from zh_en_dict import translate_name, translate_text
except Exception:
    # 兜底：翻译引擎缺失时返回原文，保证构建不中断
    def translate_name(s):
        return s or ''
    def translate_text(s):
        return s or ''

try:
    from gen_hot_tools import HOT_TOOL_URLS
except Exception:
    HOT_TOOL_URLS = ()

HOT_TOOL_URL_SET = set(HOT_TOOL_URLS)

# ============================================================
# 热度排序模型（2026-09-12）
# ------------------------------------------------------------
# 全站「分类内工具」与「分类本身」的排序统一改用热度分 hot（整数，越大越热）。
# 数据现状：51.la 仅站点级概览、URL 级接口被限流(5005)；GSC 无逐页表现导出，
# 故无逐工具真实访问量。口径（老板定）：
#   1) hot-tools.json 的 80 个「编辑精选热门工具」（老板用多 AI 整合的排名）作为热度金字塔
#      顶端，严格保持原顺序不动（HOT_TIER_BASE - 排名）。
#   2) 其余工具：由确定性评分模型 compute_hot() 根据工具名/语义分析初始化热度分，
#      权重参考热门工具的类型分布（转换器/计算器/生成器/编解码/哈希/二维码/密码/时间戳…
#      这类通用工具天然高流量），叠加质量等级与可发现性。模型可复现、可构建幂等、不抖动。
#   3) hot 持久化进 tools.json，所有入口（分类页/导航/站点地图/首页）按 hot 降序；
#      分类本身按聚合 hot 降序。新增工具在 main() 统一计算 hot，自动按热度排。
# 真正流量到位后，只需用真实 PV/CTR 重算 hot 字段即可，排序逻辑无需改动。
# ⚠️ 后续新增工具页：务必在 main() 计算 hot（已统一处理），不要改回按 name 排序。
# ============================================================
HOT_RANK = {url: i for i, url in enumerate(HOT_TOOL_URLS)}  # 0..79，越小越热
HOT_TIER_BASE = 1000000   # 热门工具热度起点，确保整体高于非热门（非热门上限约 <20000）

QUALITY_RANK = {'A': 0, 'B': 1, 'C': 2, 'D': 3}

# 通用高流量工具类型权重（参考热门工具类型分布 + 通用工具站经验）。
# 英文键按「词 token」匹配（slug/en 切分后成员判定，避免 age∈package 类误命中）；
# 中文键按工具名子串匹配（中文关键词区分度高，误命中极低）。
UTILITY_WEIGHTS = {
    # 转换器/换算/计算（最高流量）
    'converter': 3000, 'convert': 3000, '换算': 3000, '转换': 3000,
    'calculator': 3000, 'calc': 3000, '计算': 3000, '计算器': 3000,
    # 生成器
    'generator': 2500, 'generate': 2500, '生成': 2500, '生成器': 2500,
    # 格式化
    'formatter': 2200, 'format': 2200, '格式化': 2200,
    # 编解码/加密
    'encoder': 2200, 'encode': 2200, '编解码': 2200, '编码': 2200, '解码': 2200,
    'encrypt': 1500, '加密': 1500, 'decrypt': 1500, '解密': 1500,
    # 二维码/密码/哈希/时间戳
    'qr': 2000, '二维码': 2000,
    'password': 2000, '密码': 2000,
    'hash': 1800, '哈希': 1800, 'md5': 1800, 'sha': 1800,
    'timestamp': 1800, '时间戳': 1800,
    # 校验/验证
    'validator': 1800, 'validate': 1800, '校验': 1800, '验证': 1800,
    # 压缩/混淆
    'compress': 1500, '压缩': 1500, 'minify': 1500, 'minifier': 1500,
    # 取色/调色/颜色
    'picker': 1500, '取色': 1500, '调色': 1500, 'color': 1000, '颜色': 1000, '色彩': 1000,
    # 对比/差异
    'diff': 1200, '对比': 1200, '比较': 1200, '差异': 1200,
    # 合并/分割
    'merge': 1200, 'split': 1200, '合并': 1200, '分割': 1200, '拆分': 1200,
    # 计数/统计
    'count': 1200, '计数': 1200, '字数': 1200, '统计': 1200,
    # 随机
    'random': 1200, '随机': 1200,
    # 时间/日期/时区
    'clock': 1200, '时间': 1200, '时钟': 1200, 'date': 1200, '日期': 1200,
    'timezone': 1000, '时区': 1000, 'zone': 1000, '世界': 1000,
    # 图片/图像
    'image': 1000, '图片': 1000, '图像': 1000,
    'resizer': 1000, 'resize': 1000, '缩放': 1000, 'crop': 1000, '裁剪': 1000,
    'watermark': 800, '水印': 800, 'favicon': 800, 'gradient': 1000, '渐变': 1000,
    # PDF / 文档
    'pdf': 1000,
    # 数据格式
    'json': 800, 'csv': 800, 'yaml': 800, 'xml': 800, 'sql': 800, 'html': 800,
    'css': 800, 'markdown': 800, '正则': 1000, 'regex': 1000, 'cron': 1000, 'jwt': 1000,
    # 网络/URL
    'url': 1000, '网址': 1000, '域名': 1000,
    # 翻译/简繁
    'translate': 1200, '翻译': 1200, '简繁': 1200, '繁体': 1200,
    # 生活/财务通用
    'interest': 800, '利率': 800, '利息': 800, 'loan': 800, '贷款': 800, '房贷': 800,
    'mortgage': 800, '复利': 800, '税务': 800, '税': 800, 'tax': 800,
    'age': 800, '年龄': 800, 'bmi': 800, '体重': 800, '卡路里': 800, 'calorie': 800,
    '孕期': 800, '预算': 800, 'budget': 800, '小费': 800, 'tip': 800, '折扣': 800,
    'discount': 800, '百分比': 800, 'percentage': 800, 'roi': 800, 'gpa': 800, '成绩': 800,
    'uuid': 800,
}
# 分类加成：核心通用工具分类整体更可能被使用
_HOT_CAT_BOOST = 500
_HOT_CATS = {'convert', 'calculator', 'finance', 'encode', 'generate', 'dev', 'text', 'design', 'life'}


def _tool_hot_text_tokens(tool):
    """返回 (中文名文本, 英文小写 token 集合) 用于热度匹配。"""
    name = (tool.get('name') or '')
    en = (tool.get('en') or '')
    slug = (tool.get('file') or '').replace('.html', '')
    al = tool.get('al') or []
    toks = set()
    for s in (en, slug):
        for tok in str(s).lower().replace('.html', '').replace('_', '-').split('-'):
            if tok:
                toks.add(tok)
    for a in al:
        for tok in str(a).lower().split():
            if tok:
                toks.add(tok)
    return name, toks


def compute_hot(tool):
    """返回工具热度分（整数，越大越热）。确定性、可复现。

    - 编辑精选热门工具：HOT_TIER_BASE - 其排名（严格保持 hot-tools.json 原序）。
    - 其余工具：质量等级 + 通用工具类型权重(参考热门类型分布) + 可发现性 + 分类加成。
    """
    url = tool.get('url')
    if url in HOT_RANK:
        return HOT_TIER_BASE - HOT_RANK[url]   # 0 名最高=1,000,000 … 79 名=921,000
    score = 0
    q = tool.get('quality', 'C')
    score += {'A': 5000, 'B': 2500, 'C': 800, 'D': 200}.get(q, 800)
    name_zh, toks = _tool_hot_text_tokens(tool)
    for tok, w in UTILITY_WEIGHTS.items():
        if tok.isascii():
            if tok in toks:
                score += w
        else:
            if tok in name_zh:
                score += w
    # 可发现性：别名/关键词越多越易被搜到 → 间接反映潜在使用
    al = tool.get('al') or []
    score += min(len(al) * 6, 500)
    d = tool.get('d') or tool.get('desc') or ''
    score += min(len(d) // 8, 300)
    if tool.get('cat') in _HOT_CATS:
        score += _HOT_CAT_BOOST
    return score


def hot_sort_key(tool):
    """统一排序键：热度降序 → 质量升序(同热度时 A 在前) → 名称(稳定)。"""
    return (-tool.get('hot', 0), QUALITY_RANK.get(tool.get('quality', 'C'), 3), tool.get('name', ''))


# 高频可见工具英文覆盖字典（scripts/gen_en_override.py 生成，AI 批量预翻）
OVERRIDE_PATH = os.path.join(ROOT, 'i18n', 'tools', '_en_override.json')
try:
    with open(OVERRIDE_PATH, encoding='utf-8') as _f:
        EN_OVERRIDE = json.load(_f)
except Exception:
    EN_OVERRIDE = {}

# 顶部“Top 工具页”英文预渲染白名单（构建期内联）
TOP_TOOL_PRE_RENDER = {
    'tools/it/json-formatter.html',
    'tools/it/qrcode.html',
    'tools/it/password-generator.html',
    'tools/design/color-picker.html',
    'tools/it/regex.html',
    'tools/life/timestamp.html',
}

HOME_PRE_RENDER_I18N_EN = {
    'hero.title': 'Free Online Tools',
    'hero.sub': '5000+ free tools, all running locally in your browser. No sign-up, your data stays private.',
    'hero.tags': 'Popular:',
    'foot.tool_json': 'JSON Formatter',
    'foot.tool_qr': 'QR Code Generator',
    'foot.tool_pwd': 'Password Generator',
    'foot.tool_color': 'Color Picker',
    'foot.tool_regex': 'Regex Tester',
    'foot.tool_timestamp': 'Timestamp Converter',
    'hero.chain': 'Tool Chains: link multiple tools; one output fills the next input',
    'hero.badge1': 'Pure Frontend',
    'hero.badge2': 'No Data Upload',
    'hero.badge3': 'No Login Required',
    'hero.badge4': 'Free Forever',
    'tab.hot': '🔥 Hot Tools',
    'tab.recent': '🕐 Recent Use',
    'tab.fav': '❤️ Favorites',
    'section.hottools': '🔥 Hot Tools',
    'btn.allHot': 'All hot tools →',
    'section.why': 'Why ToolBox',
    'why.sub': 'Not just another skin tool site, but a true toolbox by your side',
    'why.c1_title': 'No Data Upload',
    'why.c1_desc': 'All computation happens locally. No server upload, no data collection. You can process files with confidence.',
    'why.c2_title': 'Fast Pure Frontend Start',
    'why.c2_desc': 'No backend waiting and no spinning loading animations. Open, use, and exit directly.',
    'why.c3_title': 'No Login, Free Forever',
    'why.c3_desc': 'No popups, no forced registration, no usage cap. Use freely, leave immediately. Free forever.',
    'why.c4_title': '5000+ Full Coverage',
    'why.c4_desc': 'From developers to daily life, this is a one-stop toolbox with 200+ niche industries.',
    'section.hotcat': 'Popular Categories',
    'section.comtools': 'Common Tools',
    'section.about': 'About',
    'section.cat': 'Categories',
    'explore.title': '🧭 Explore Tools',
    'foot.sitemap': 'Sitemap',
    'foot.contact': 'Contact & Feedback',
    'foot.manage_data': '🗂️ Manage local data',
    'footer.privacy': '© 2026 ToolBox · Pure Frontend Tools · Data stays in your browser',
    'tabbar.home': 'Home',
    'tabbar.cat': 'Category',
    'tabbar.hot': 'Hot',
    'tabbar.fav': 'Favorites',
}

_TOP_TOOL_BODY_CACHE = {}
_TOOL_BODY_FILE_CACHE = {}


def _load_tool_body_file(i18n_dir, industry):
    """Load one industry's body dictionary once for the whole build."""
    file_key = (i18n_dir, industry)
    if file_key in _TOOL_BODY_FILE_CACHE:
        return _TOOL_BODY_FILE_CACHE[file_key]

    path = os.path.join(i18n_dir, '%s-body.json' % industry)
    try:
        with open(path, encoding='utf-8') as f:
            body = json.load(f)
        if not isinstance(body, dict):
            body = {}
    except Exception:
        body = {}
    _TOOL_BODY_FILE_CACHE[file_key] = body
    return body

def _load_tool_body(i18n_dir, industry, slug):
    """按行业 + slug 读取 body 翻译：title/intro 英文稿。"""
    key = (industry, slug)
    if key in _TOP_TOOL_BODY_CACHE:
        return _TOP_TOOL_BODY_CACHE[key]

    body = _load_tool_body_file(i18n_dir, industry)
    entry = body.get(slug, {})
    if not isinstance(entry, dict):
        entry = {}

    _TOP_TOOL_BODY_CACHE[key] = entry
    return entry


def _replace_data_i18n_text(html, key, text):
    """将 data-i18n=key 节点文本替换为 text（按首个内层文本，不碰属性）。"""
    if not text:
        return html
    escaped = esc_html_py(text)
    pattern = re.compile(r'(<[^>]*\bdata-i18n="%s"[^>]*>)(.*?)(</[^>]+>)' % re.escape(key), re.S)

    def _swap(m):
        return '%s%s%s' % (m.group(1), escaped, m.group(3))

    html, changed = pattern.subn(_swap, html)
    return html


def _replace_h1_text(html, text):
    if not text:
        return html
    pattern = re.compile(r'(<h1\b[^>]*>)([\s\S]*?)(</h1>)', re.S)
    return pattern.sub(lambda m: '%s%s%s' % (m.group(1), esc_html_py(text), m.group(3)), html, count=1)


_H1_OPEN_RE = re.compile(r'<h1\b[^>]*>')
_H1_BLOCK_RE = re.compile(r'(<h1\b[^>]*>)([\s\S]*?)(</h1>)')
# h1「公式型」判据：含真正的运算符即视为无语义标题（/ 与 · 在人名/并列词中合法，不列）
_H1_FORMULA_RE = re.compile(r'[=√Σ^×÷∝≈≤≥∑]')


def _h1_text(raw):
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', raw or '')).strip()


def _h1_name_ok(x):
    return bool(re.search(r'[\u4e00-\u9fff]', x or '')) and not _H1_FORMULA_RE.search(x or '')


def normalize_tool_h1(html_str, zh_name='', dd_title=''):
    """规范化工具页 h1（幂等，2026-09-23 §4.1.7 SEO 与专业性）。

    ① 修 <h1 ...>…</h2> 错配闭标签（历史手工页复制粘贴错误，浏览器容错但爬虫解析异常）；
    ② h1 无中文（纯公式 / 英文缩写）→ 替换为中文工具名，保留原属性（sr-only 不变、视觉零影响）；
    ③ 一页多 h1 → 第 2+ 个非 sr-only 的 h1 降级为 h2；
    ④ h1 带 SEO 修饰（「工具名 - 描述」）→ 去掉修饰，只留工具名。

    中文名来源（按序）：面包屑 bc-current → zh_name（i18n 权威中文名）→ dd_title（deep-dive 标题）；
    均不可用则保持原样（不瞎编）。返回 (新 html, 改动数)。
    """
    n = 0
    # script/style 块内的 '<h1>...</h1>' 是 JS/CSS 字符串字面量（如 markdown 渲染器的标题模板），
    # 不是真实标题；下面的全局正则会误伤并改坏页面功能（2026-11-11 markdown-editor 回归）。
    # 先标记这些区间，②③④ 及错配修复一律跳过。
    skip_spans = [(m.start(), m.end()) for m in
                  re.finditer(r'<(script|style)\b[^>]*>[\s\S]*?</\1>', html_str, re.I)]

    def _h1_in_skip(pos):
        return any(s <= pos < e for s, e in skip_spans)

    # ① 错配闭标签：闭标签查找必须跳过 script/style 内的字面量，
    # 否则 <h1>中文标题<script>let a='</h2>';</script></h1> 会把脚本字符串改坏（第 216 批）。
    def _find_close(tag, start):
        pos = start
        while True:
            p = html_str.find(tag, pos)
            if p == -1:
                return -1
            if not _h1_in_skip(p):
                return p
            pos = p + len(tag)

    fixes = []
    i = 0
    while True:
        m = _H1_OPEN_RE.search(html_str, i)
        if not m:
            break
        if _h1_in_skip(m.start()):
            i = m.end()
            continue
        oe = m.end()
        n1 = _find_close('</h1>', oe)
        n2 = _find_close('</h2>', oe)
        if n2 != -1 and (n1 == -1 or n2 < n1):
            fixes.append(n2)
            i = n2 + len('</h2>')
        else:
            i = oe
    for p in reversed(fixes):
        html_str = html_str[:p] + '</h1>' + html_str[p + len('</h2>'):]
        n += 1
    if fixes:
        # 替换改变字符串长度后重算跳过区间，供 ②③④ 使用。
        skip_spans = [(m.start(), m.end()) for m in
                      re.finditer(r'<(script|style)\b[^>]*>[\s\S]*?</\1>', html_str, re.I)]
    # 解析可用中文名（先剥标签再反转义，避免实体被误当标签）
    cand = ''
    bcs = re.findall(r'<span[^>]*class="bc-current"[^>]*>([\s\S]*?)</span>', html_str)
    for raw in ([bcs[-1]] if bcs else []) + [zh_name, dd_title]:
        t = html.unescape(_h1_text(raw))
        if _h1_name_ok(t):
            cand = t
            break
    # ②③④ 处理 h1 块
    reps = []
    # 索引只统计 script/style 之外的真实 h1；旧实现用 enumerate 全量计数，
    # 脚本块里的 <h1> 字面量会让页面唯一真实标题的 idx>0 而被误降级为 h2（第 216 批）。
    real_idx = 0
    for b in _H1_BLOCK_RE.finditer(html_str):
        if _h1_in_skip(b.start()):
            continue
        idx = real_idx
        real_idx += 1
        attr, inner, close = b.group(1), b.group(2), b.group(3)
        _raw = _h1_text(inner)
        if not re.search(r'[\u4e00-\u9fff]', _raw):
            if cand:
                reps.append((b.start(), b.end(), attr + esc_html_py(cand) + close))
                n += 1
        elif idx > 0 and 'sr-only' not in attr:
            reps.append((b.start(), b.end(), attr.replace('<h1', '<h2', 1) + inner + '</h2>'))
            n += 1
        else:
            # ④ 去 SEO 修饰：「工具名 - 描述」→「工具名」（前段须含中文，避免误切合法横线名）
            _m = re.match(r'^([\s\S]{2,40}?)\s+-\s+\S', _raw)
            if idx == 0 and _m and re.search(r'[\u4e00-\u9fff]', _m.group(1)):
                reps.append((b.start(), b.end(), attr + esc_html_py(_m.group(1).strip()) + close))
                n += 1
    for s, e, new in reversed(reps):
        html_str = html_str[:s] + new + html_str[e:]
    return html_str, n


_G03_STATS = {'pages': 0}

def _g03_report():
    n = _G03_STATS['pages']
    if n:
        print('[G03 提示] 本轮 %d 个工具页的标题/首段由 i18n/tools/<ind>-body.json、_en_override.json 覆盖；'
              '改这些页文案请改数据源，直接改 HTML 会在下次构建被还原。' % n)

atexit.register(_g03_report)


def _prerender_tool_body(content, entry):
    """构建期把英文 title/intro 预渲染进工具页 h2 + 首个 p，并加 data-zh 保存中文原文。

    目的：让无 JS 的首抓（含英文 SEO 爬虫）直接拿到英文正文，不必等运行时 fetch -body.json。
    中文用户由运行时 applyToolBody 用 data-zh 还原（英文用户走 -body.json，逻辑不变）。
    仅处理含中文的节点，已是英文的页不动 —— 保证幂等且不影响纯英文工具页。
    """
    if not isinstance(entry, dict):
        return content
    en_title = (entry.get('title') or '').strip()
    en_intro = (entry.get('intro') or '').strip()
    if not en_title and not en_intro:
        return content
    _G03_STATS['pages'] += 1

    _cjk = re.compile(r'[\u4e00-\u9fff]')
    _script_re = re.compile(r'<script\b[\s\S]*?</script>', re.I)

    def _sub_first_html(parts, pattern, fn):
        """只在「非 <script> 片段」里替换首个匹配。

        历史事故（缺陷 N）：原实现直接对整篇 content 跑 re.sub(count=1)。当首个
        <p>…</p> 落在 JS 字符串内（如 el.innerHTML='<p …>提示</p>'）时，会把页面
        英文 intro 注入该提示位，且未转义引号/换行 → 脚本整块 SyntaxError、计算器
        静默失效。故预渲染前先按 <script> 切段，只改 HTML 片段。
        """
        for _i, _seg in enumerate(parts):
            if pattern.search(_seg):
                parts[_i] = pattern.sub(fn, _seg, count=1)
                return

    _parts = _script_re.split(content)
    _scripts = _script_re.findall(content)

    if en_title:
        def _h2(m):
            open_tag, attrs, inner, close = m.group(1), m.group(2), m.group(3), m.group(4)
            if not _cjk.search(inner):
                return m.group(0)  # 已是英文，不动
            orig = inner
            mm = re.match(r'^([^\u4e00-\u9fffA-Za-z0-9]*)([\s\S]*)$', orig)
            icon = mm.group(1) if mm else ''
            new_text = icon + en_title
            if 'data-zh=' not in attrs:
                # orig 取自原始 HTML 内层，可能已含实体（如 &gt;）或真实标签（如 <strong>）。
                # 运行时中文态用 textContent 还原 data-zh，若含标签会被当作字面量泄漏
                # （如显示 &lt;strong&gt;），故先解码实体、剥离标签、再转义，确保 data-zh
                # 为纯文本。首个 p 介绍段内嵌标签的视觉（粗体/等宽）丢失可接受。
                attrs = attrs.rstrip('>') + ' data-zh="%s">' % esc_html_py(re.sub(r'<[^>]+>', '', html.unescape(orig)))
            return '%s%s%s%s' % (open_tag, attrs, esc_html_py(new_text), close)
        _sub_first_html(_parts, re.compile(r'(<h2\b)((?:"[^"]*"|\'[^\']*\'|[^>"\'])*>)([\s\S]*?)(</h2>)'), _h2)

    if en_intro:
        def _p(m):
            open_tag, attrs, inner, close = m.group(1), m.group(2), m.group(3), m.group(4)
            if not _cjk.search(inner):
                return m.group(0)  # 已是英文，不动
            orig = inner
            new_text = en_intro
            if 'data-zh=' not in attrs:
                # 同 _h2：先解码实体、剥离标签、再转义，确保 data-zh 为纯文本，
                # 避免中文态 textContent 还原时把 <strong> 等标签当作字面量泄漏。
                attrs = attrs.rstrip('>') + ' data-zh="%s">' % esc_html_py(re.sub(r'<[^>]+>', '', html.unescape(orig)))
            return '%s%s%s%s' % (open_tag, attrs, esc_html_py(new_text), close)
        _sub_first_html(_parts, re.compile(r'(<p\b)((?:"[^"]*"|\'[^\']*\'|[^>"\'])*>)([\s\S]*?)(</p>)'), _p)

    out = []
    for _i, _seg in enumerate(_parts):
        out.append(_seg)
        if _i < len(_scripts):
            out.append(_scripts[_i])

    # 清理所有 data-zh 属性值内「转义的真实 HTML 标签」（&lt;tag&gt;），覆盖已存在 data-zh 的页。
    # 首写分支(L643/656)已对中文 orig 剥标签，但磁盘源 HTML 多为上次构建产物（p 已是英文、
    # data-zh 已固定），首写分支不触发；此处统一兜底，避免中文态 textContent 还原时把
    # <strong> 等标签当作字面量泄漏（如显示 &lt;strong&gt;）。
    # 关键：只剥「转义标签」&lt;tag&gt;，绝不碰公式中的真实 < > 数学符号（如 data-zh 里未转义的
    # <0.01、score>），否则会把公式伪代码当标签删掉（已踩坑：dance/tester-4.html）。
    _KNOWN_TAG = r'(?:strong|code|b|i|em|span|table|thead|tbody|tr|td|th|div|p|ul|li|ol|a|small|sub|sup|blockquote|pre|br|hr|abbr|cite|q|s|u|mark|del|ins|kbd|samp|var|section|article|figure|figcaption|dl|dt|dd|h1|h2|h3|h4|h5|h6)'
    def _clean_dzh(c):
        def _rep(m):
            val = m.group(1)
            val = re.sub(r'&lt;/?' + _KNOWN_TAG + r'\b(?:[^&]|&quot;|&amp;|&#\d+;)*?&gt;', '', val)
            return 'data-zh="%s"' % val
        return re.sub(r'data-zh="([^"]*)"', _rep, c)
    return _clean_dzh(''.join(out))

def _slug_of(t):
    # 覆盖字典 key 采用「行业/basename」精确匹配，避免 calc-N 这类跨行业复用 basename 的错配。
    u = t.get('u') or t.get('url') or t.get('file') or ''
    base = u.split('/')[-1].replace('.html', '') or t.get('s') or ''
    ind = t.get('i') or t.get('industry') or ''
    if ind and base:
        return ind + '/' + base
    return base

def apply_en_override(t):
    """覆盖字典优先：slug 命中则采用人工/语义预翻的 en（英文名称）。

    注意：ed（英文描述）不再由此函数覆写。EN_OVERRIDE[slug].ed 实为 gen_en_override.py
    批量吐出的「Free online tool…」模板套话，若在此覆盖会抵消 TDS.en_desc 的清洗，
    导致分类页(industry-*.json)的 ed 被重新污染、与导航(industry-groups.json)出现不一致。
    ed 现统一由 TDS.en_desc 产出（已内含 DESC_OVERRIDE 人工精翻与套话剥离），三端同源。
    """
    slug = _slug_of(t)
    if slug and slug in EN_OVERRIDE:
        ov = EN_OVERRIDE[slug]
        if ov.get('en'):
            t['en'] = ov['en']
    return t

TOOLS_DIR = os.path.join(ROOT, 'tools')
INDEX_FILE = os.path.join(ROOT, 'index.html')
SITEMAP_FILE = os.path.join(ROOT, 'sitemap.xml')
HTML_SITEMAP_FILE = os.path.join(ROOT, 'sitemap.html')
TOOLS_JSON_FILE = os.path.join(ROOT, 'json', 'tools.json')
TOOL_RUNTIME_MARKER = '<!-- TOOLBOX-TOOL-RUNTIME -->'
CLARITY_MARKER = '<!-- TOOLBOX-CLARITY -->'
# 早语言引导：页面内联业务脚本在解析期就调用 isEn()/document.documentElement.lang 判定语言，
# 而 js/i18n.js 是 defer、要等解析完才写 <html lang>，导致英文态首屏渲染恒为中文。
# 在 <head> 最前面插一段纯 ASCII 同步脚本，把语言提前落到 <html lang> 上（与 i18n.js 同一存储键）。
LANG_BOOT_MARK = 'TOOLBOX-LANG-BOOT'
LANG_BOOT_BLOCK = (
    '<script>/* TOOLBOX-LANG-BOOT: resolve language before page scripts run */\n'
    '(function(){try{'
    'var q=/(?:[?&]lang=)([^&#]+)/.exec(location.search||"");'
    'var v=q?decodeURIComponent(q[1]):null;'
    'if(!v){try{v=localStorage.getItem("toolbox_lang")}catch(e){}}'
    'if(!v){return;}v=String(v);'
    'var l=/^en/i.test(v)?"en-US":(/tw/i.test(v)?"zh-TW":(/^zh/i.test(v)?"zh-CN":""));'
    'if(!l){return;}'
    'var cur=String(document.documentElement.getAttribute("lang")||"").toLowerCase();'
    'if(l==="zh-CN"&&cur==="zh-tw"){return;}'
    'document.documentElement.setAttribute("lang",l);'
    '}catch(e){}})();</script>'
)

# ============================================================
# common.js 异步化（defer）+ API 兼容桩
# ------------------------------------------------------------
# 背景：国内访问 github.io 较慢，common.js（约 170KB / gzip 42KB）若在 <head>
#       同步加载会阻塞 HTML 解析，弱网下表现为长时间白屏。改为 defer 后
#       HTML/CSS 立即渲染，脚本在 DOM 解析完成后、DOMContentLoaded 之前执行。
# 风险：改 defer 后页面内联脚本会先于 common.js 执行，其顶层 ToolBox.xxx()
#       调用会抛 TypeError。故注入本桩：先把调用收进 window.__tbq 队列，
#       common.js 就绪后回放（见 js/common.js 的 replayToolBoxQueue）。
# 幂等：注入内容带 TOOLBOX_API_STUB_MARKER，重复构建不会重复插入。
#
# 2026-09-05 补充：桩原先只覆盖 13 个「无返回值」方法。页面内联脚本顶层若调用
# escHtml / formatNumber / createTable / debounce（有返回值）或
# setResult / markInvalid（DOM 写入）等方法，会因方法不存在直接抛 TypeError，
# 表现为整页功能不可用（实测：braille-translator、grave-design、arbitration-fee、
# paper/basis-weight、compound-interest 等）。故按返回值特性分两类补齐：
#   A. 有返回值 → <head> 阶段即可运行的等价实现；
#   B. 无返回值的 DOM 写入 → 入 __tbq 队列，等 common.js 就绪后回放（此时元素才存在）。
# common.js 加载完成后其整体赋值 global.ToolBox = {...} 覆盖为完整版，行为一致。
# 版本：升级逻辑见 _upgrade_toolbox_api_stub，指纹为 __stubV。
# ============================================================
# 桩版本号：新增早期 API 时必须 +1，否则历史页面不会被升级。
# 指纹判定见 _upgrade_toolbox_api_stub（解析 __stubV=N 后做数值比较）。
TOOLBOX_STUB_VERSION = 3
TOOLBOX_API_STUB_MARKER = '<!-- TOOLBOX-API-STUB -->'

# ToolBox 早期 API（逐个与 js/common.js 对齐，勿单边修改）
#
# 分两类处理：
#   A. 有返回值（纯函数 / DOM 查询）→ 直接提供等价实现。调用方需要立刻拿到返回值，
#      入队无意义，且这些实现在 <head> 阶段即可安全工作（查不到元素返回 null，不抛错）。
#   B. 无返回值的 DOM 写入类（setResult / markInvalid / clearInvalid / addToolStyles）
#      → 入 window.__tbq 队列。common.js 就绪后由 replayToolBoxQueue 回放，此时 DOM
#      已解析完成，写入才真正生效（若在 <head> 阶段直接执行，元素尚不存在会静默丢失）。
_TOOLBOX_EARLY_API = (
    "(function(){var T=window.ToolBox;"
    # --- 版本号：_upgrade_toolbox_api_stub 解析 __stubV=N 做数值比较，判断是否需升级 ---
    "T.__stubV=" + str(TOOLBOX_STUB_VERSION) + ";"
    # --- A. 有返回值：等价实现 ---
    "if(typeof T.escHtml!=='function')T.escHtml=function(s){"
    "var d=document.createElement('div');d.textContent=s;return d.innerHTML;};"
    "if(typeof T.formatNumber!=='function')T.formatNumber=function(n,dec){"
    "if(typeof n!=='number'||isNaN(n))return String(n);"
    "dec=dec!=null?dec:0;"
    "return n.toLocaleString('zh-CN',{minimumFractionDigits:dec,maximumFractionDigits:dec});};"
    "if(typeof T.createTable!=='function')T.createTable=function(h,r){"
    "var x='<table><thead><tr>';"
    "h.forEach(function(t){x+='<th>'+T.escHtml(t)+'</th>';});"
    "x+='</tr></thead><tbody>';"
    "r.forEach(function(row){x+='<tr>';"
    "row.forEach(function(c){x+='<td>'+(c!=null?T.escHtml(String(c)):'')+'</td>';});"
    "x+='</tr>';});"
    "return x+'</tbody></table>';};"
    "if(typeof T.debounce!=='function')T.debounce=function(fn,ms){"
    "var t;return function(){var a=arguments,s=this;clearTimeout(t);"
    "t=setTimeout(function(){fn.apply(s,a);},ms);};};"
    "if(typeof T.$!=='function')T.$=function(id){return document.getElementById(id);};"
    "if(typeof T.qs!=='function')T.qs=function(s,c){return (c||document).querySelector(s);};"
    "if(typeof T.qsa!=='function')T.qsa=function(s,c){"
    "return Array.prototype.slice.call((c||document).querySelectorAll(s));};"
    "if(typeof T.validateNumberInput!=='function')T.validateNumberInput=function(el){"
    "if(!el||el.type!=='number')return true;"
    "return el.value===''||!isNaN(parseFloat(el.value));};"
    # csvCell：CSV 转义（有返回值，等价实现；供导出类页面在 common.js 之前调用）
    "if(typeof T.csvCell!=='function')T.csvCell=function(v){"
    "var s=(v==null?'':String(v));return '\"'+s.replace(/\"/g,'\"\"')+'\"';};"
    # --- B. 无返回值的 DOM 写入类：入队，等 common.js 回放 ---
    "['setResult','markInvalid','clearInvalid','addToolStyles'].forEach(function(k){"
    "if(typeof T[k]!=='function')T[k]=function(){"
    "window.__tbq.push([k,[].slice.call(arguments)]);};});"
    # --- C. common.js 末尾挂载的全局函数（非 ToolBox 命名空间）---
    # 这些函数在 common.js 文件尾部才挂到 window，同样受 defer 时序影响：
    # 页面若在顶层绘制 canvas（如 compound-interest 的 drawChart）或取文案，会 ReferenceError。
    "if(typeof window.resolveCanvasColor!=='function')window.resolveCanvasColor=function(v,f){"
    "var c=String(v||'').trim(),m=c.match(/^var\\((--[\\w-]+)\\)$/);"
    "if(m)c=getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim();"
    "return c||f;};"
    "if(typeof window.canvasColorWithAlpha!=='function')window.canvasColorWithAlpha=function(v,f,a){"
    "var c=window.resolveCanvasColor(v,f),h=c.match(/^#([0-9a-f]{6})$/i);"
    "if(h){var n=parseInt(h[1],16);"
    "return 'rgba('+(n>>16)+','+((n>>8)&255)+','+(n&255)+','+a+')';}"
    "var s=c.match(/^#([0-9a-f]{3})$/i);"
    "if(s)return window.canvasColorWithAlpha('#'+s[1].split('').map(function(x){return x+x;}).join(''),f,a);"
    "var r=c.match(/^rgb\\(([^)]+)\\)$/i);if(r)return 'rgba('+r[1]+','+a+')';return c;};"
    # i18nText 依赖 common.js 的 I18N_MSG 词典，早期阶段只能降级为返回 fallback（与词典缺失时行为一致）
    "if(typeof window.i18nText!=='function')window.i18nText=function(k,f){return f!=null?f:k;};"
    "})();"
)

# ToolBox 早期 API 桩：JS 内容单一来源 _TOOLBOX_STUB_JS。
# - TOOLBOX_API_STUB：内联版（历史兼容 / 兜底），用于无法外链的极个别页面。
# - TOOLBOX_API_STUB_EXT：外链版，指向 _build.py 构建期生成的 /js/toolbox-stub.js。
# 外链化后每页省约 2.7KB 重复内联（全站约 5000 工具页 ≈ 14MB），且文件被浏览器跨页缓存。
# 时序等价：外链 <script src> 为阻塞式、位于 <head> 同位置，与原内联桩执行时机一致；
# common.js 为 defer，仍在桩之后执行，replayToolBoxQueue 回放机制不受影响。
_TOOLBOX_STUB_JS = (
    'window.__tbq=window.__tbq||[];window.ToolBox=window.ToolBox||{};'
    "['initToolTheme','addToolStyles','showToast','toast','copyText','copyToClipboard',"
    "'copyFromElement','downloadText','injectPrivacyBadge','toggleFavTool','addToRecentTool',"
    "'toggleToolTheme','applyTheme'].forEach(function(k){if(typeof window.ToolBox[k]!=='function')"
    "window.ToolBox[k]=function(){window.__tbq.push([k,[].slice.call(arguments)]);};});"
    + _TOOLBOX_EARLY_API
)
TOOLBOX_API_STUB = '<script>' + _TOOLBOX_STUB_JS + '</script>' + TOOLBOX_API_STUB_MARKER + '\n'
TOOLBOX_API_STUB_EXT = '<script src="/js/toolbox-stub.js"></script>' + TOOLBOX_API_STUB_MARKER + '\n'


def _write_toolbox_stub_file():
    """构建期把 ToolBox 早期 API 桩写出为 /js/toolbox-stub.js（单一来源 _TOOLBOX_STUB_JS），
    供全站工具页以 <script src> 外链引用，消除每页约 2.7KB 重复内联（全站约 14MB）。
    该文件随构建刷新；common.js 加载后整体覆盖 window.ToolBox 并回放 __tbq 队列。"""
    path = os.path.join(ROOT, 'js', 'toolbox-stub.js')
    try:
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            f.write('/* Auto-generated by _build.py — do not edit. Source: _TOOLBOX_STUB_JS. */\n')
            f.write(_TOOLBOX_STUB_JS + '\n')
    except OSError as e:
        print('WARN: failed to write %s: %s' % (path, e))

# ============================================================
# 多语言（i18n）常量 —— 与 js/i18n.js LANG_REGISTRY 保持一致
# hreflang 采用构建期常量：每个 locale 对应一个规范 URL（语言由 ?lang 客户端切换，
# 不做 ?lang 查询态 alternate，避免爬取/索引出现 404）。
# ============================================================
I18N_LOCALES = ['zh-CN', 'zh-TW', 'en-US']
I18N_STATIC_LOCALES = ['zh-CN', 'zh-TW']
I18N_STATIC_DIRS = {'zh-TW': 'zh-tw'}
I18N_XDEFAULT = 'zh-CN'
I18N_HREFLANG_MARKER = '<!-- TOOLBOX-HREFLANG -->'
I18N_HREFLANG_BLOCK_RE = re.compile(
    r'<!-- TOOLBOX-HREFLANG -->\s*'
    r'(?:<link rel="alternate" hreflang="[^"]+" href="[^"]*">\s*)+'
    r'(?:<meta property="og:locale(?::alternate)?" content="[^"]+">\s*)+',
    re.I,
)


def _loc_under(locale):
    """hreflang/og:locale 用连字符；OpenGraph 用下划线（zh_CN / en_US）"""
    return locale.replace('-', '_')


def localized_i18n_url(abs_url, locale):
    """Return the physical static URL for a locale; English remains runtime query mode."""
    if locale == 'zh-CN':
        return abs_url
    if locale == 'en-US':
        return abs_url + ('&' if '?' in abs_url else '?') + 'lang=en-US'
    prefix = I18N_STATIC_DIRS[locale]
    base = 'https://chenguangwu.github.io'
    suffix = abs_url[len(base):] if abs_url.startswith(base) else abs_url
    if suffix in ('', '/'):
        return base + '/' + prefix + '/'
    return base + '/' + prefix + suffix


def build_hreflang_block(abs_url, default_locale='zh-CN'):
    """生成全套 hreflang alternate 链接（含 x-default）+ og:locale。
    幂等：整体包裹在 I18N_HREFLANG_MARKER 注释内，重复构建不叠加。"""
    lines = [I18N_HREFLANG_MARKER]
    for loc in I18N_LOCALES:
        lines.append('<link rel="alternate" hreflang="%s" href="%s">'
                     % (loc, localized_i18n_url(abs_url, loc)))
    lines.append('<link rel="alternate" hreflang="x-default" href="%s">'
                 % localized_i18n_url(abs_url, I18N_XDEFAULT))
    lines.append('<meta property="og:locale" content="%s">'
                 % _loc_under(default_locale))
    for loc in I18N_LOCALES:
        if loc != default_locale:
            lines.append('<meta property="og:locale:alternate" content="%s">'
                         % _loc_under(loc))
    return '\n'.join(lines) + '\n'


def inject_hreflang(content, abs_url, default_locale='zh-CN'):
    """向 <head> 注入 hreflang / og:locale（幂等）。"""
    block = build_hreflang_block(abs_url, default_locale)
    if I18N_HREFLANG_MARKER in content:
        updated, count = I18N_HREFLANG_BLOCK_RE.subn(block, content, count=1)
        if count:
            return updated
        marker_pos = content.find(I18N_HREFLANG_MARKER)
        end_pos = content.find('</head>', marker_pos)
        if end_pos != -1:
            return content[:marker_pos] + block + content[end_pos:]
    if '</head>' in content:
        content = content.replace('</head>', block + '</head>', 1)
    return content


def _xhtml_alternates(abs_url):
    """sitemap <url> 内的 xhtml:link 多语言变体。

    中文为默认可索引版本（zh-CN / x-default 均自指本页）。
    英文态由 js/i18n.js 在 ?lang=en 时客户端切换；Google 跑 JS 后渲染为英文，
    故用 en-US -> 原URL?lang=en 声明英文变体（hreflang 语言信号优先级高于
    canonical，Google 会将其识别为英文版本）。百度/Bing 不跑/晚跑 JS 抓到中文态，
    会忽略或当作中文处理，无害。
    """
    base = re.sub(r'^https://chenguangwu\.github\.io/zh-(?:tw|hk)(?=/|$)',
                  'https://chenguangwu.github.io', abs_url)
    return '\n'.join(
        '    <xhtml:link rel="alternate" hreflang="%s" href="%s"/>'
        % (loc, localized_i18n_url(base, loc))
        for loc in I18N_LOCALES
    ) + '\n    <xhtml:link rel="alternate" hreflang="x-default" href="%s"/>' % localized_i18n_url(base, I18N_XDEFAULT)


def _localized_url_blocks(abs_url, today, freq, prio):
    """One compact <url> per crawlable Chinese static locale.

    Locale relationships already live in every page's hreflang head. Repeating
    the same alternate chain for every sitemap URL inflated sitemap.xml by more
    than ten megabytes without adding another crawlable page.
    """
    return [_url_block(localized_i18n_url(abs_url, loc), today, freq, prio)
            for loc in I18N_STATIC_LOCALES]

# ============================================================
# 工具级语义图标规则（2026-09-12）
# ------------------------------------------------------------
# 背景：早期批量生成的工具页把「行业 emoji」写进了每个工具的 meta icon，
# 造成同行业工具图标清一色（如 blasting 20 个工具全是 💣）；另有历史
# 348 个工具 meta 写死 🔧 占位。此处按工具名语义推导专属图标：
#   · 规则按「具体 → 泛化」排序，首个命中优先；
#   · 每工具取最多 5 个候选，再由 assign_tool_icons() 做行业内均衡去重，
#     从根上避免同一分类下图标千篇一律；
#   · 匹配对象 = 中文工具名 + 英文 slug（连字符转空格）。
# ★ 权威源：分类图标权威源是 INDUSTRY_DEFS[0]；工具图标权威源是本规则表，
#   例外是各工具页 meta 中已人工指定的「专属图标」（非占位时予以保留）。
# ============================================================
TOOL_ICON_RULES = [
    # 医疗「CKD 分期」须优先于财务「分期 → 🏠」规则，否则被误分到住房分类图标
    (r'ckd.staging|慢性肾病|慢性肾脏病', '🫘'),
    # ---------- 1) 唯一标识型对象（名词自证，优先级最高）----------
    (r'二维码|qrcode|qr code|^qr-|-qr-', '🔳'),
    (r'条形码|条码|barcode|codabar|code128|code39|ean-?1[238]|upc-a|tf-14|msi|pharmacode', '🏷️'),
    (r'wifi|wi-fi', '📶'),
    (r'摩斯|morse', '📻'),
    (r'凯撒|维吉尼亚|playfair|hill 密码|affine|atbash|bacon|polybius|adfgvx|a1z26|栅栏|埃特巴什|普莱费尔|仿射|培根|波利比奥斯|密文|cipher', '🕵️'),
    (r'哈希|摘要|hash|sha-?\d|md5|crc|hmac|校验和|checksum', '#️⃣'),
    (r'密码|口令|password|passphrase|pin 码|pin码|私钥|密钥|token|强密码', '🔑'),
    (r'加密|解密|aes|rsa|\bxor\b|des 加密', '🔐'),
    (r'编码|解码|encode|decode|base32|base58|base64|base85|uuencode|xxencode|punycode|quoted-printable|转义|escape|实体编解码', '🔤'),
    (r'颜色|色值|配色|调色板|色号|\brgb\b|\bhsl\b|cmyk|色差|色彩|对比度|明暗', '🎨'),
    (r'图片|图像|照片|\bpng\b|\bjpe?g\b|\bsvg\b|\bwebp\b|\bgif\b|像素画|取色|水印|裁剪|缩放|旋转|翻转|画布', '🖼️'),
    (r'字体|\bfont\b|字形|字号|字重|文字阴影', '🔤'),
    (r'头像|avatar|identicon|首字母|favicon|图标生成|徽章', '👤'),
    (r'身份证|护照|驾照|证件|税号|社保|\bsin\b|\bcpf\b|cnpj|curp|aadhaar|nric|\bird\b|\babn\b|\btfn\b|\bdni\b|\bnie\b', '🪪'),
    (r'银行卡|信用卡|借记卡|iban|\bbic\b|swift|路由号码|luhn|bin 查询|bin查询|\besn\b|iccid|imei|imsi|meid', '💳'),
    (r'邮箱|email|邮件|smtp|imap', '📧'),
    (r'手机号|电话号码|phone|msisdn|区号|短信|\bsms\b', '☎️'),
    (r'邮编|postcode|\bzip\b|收货地址', '📮'),
    (r'域名|domain|\bdns\b|\burl\b|短链接|tinyurl|slug', '🔗'),
    (r'ip 地址|ip地址|子网|掩码|cidr|网关|mac 地址|带宽|网络|wireless', '🌐'),
    (r'经纬度|坐标|度分秒|\bgis\b|geohash|缓冲区|坡度|地形', '🗺️'),
    (r'\bjson\b|\byaml\b|\btoml\b|\bxml\b|\bini\b|plist|protobuf|properties|schema', '📄'),
    (r'markdown|实时预览', '📝'),
    (r'\bcsv\b|\btsv\b|excel|电子表格', '📊'),
    (r'\bsql\b|mysql|postgres|sqlite|mongodb|redis|数据库', '🗄️'),
    (r'\bgit\b|版本控制|\bsvn\b', '🔀'),
    (r'docker|kubernetes|k8s|容器|nginx|linux|shell|bash|命令速查|tmux|\bvim\b|emacs|crontab|chmod|环境变量|\.env', '🖥️'),
    (r'正则|regex', '🔍'),
    (r'日志|log 分析', '📜'),
    (r'备份|backup', '💾'),
    (r'图表|可视化|直方图|散点|折线|饼图|仪表盘|dashboard|甘特|频数', '📈'),
    (r'代码|编程|\bsdk\b|函数|注释|语法树|\bast\b|编译|美化代码', '💻'),
    (r'时间戳|timestamp|utc|时区|iana', '⏲️'),
    (r'日期|日历|万年历|倒计时|工作日|\bdate\b', '📅'),
    (r'星期|节气|闰年|干支', '🗓️'),
    (r'随机|抽样|洗牌|打乱|抽签', '🎲'),
    (r'骰子|掷骰', '🎲'),
    (r'轮盘|转盘|抽奖|抽选|随机选择', '🎡'),
    (r'抛硬币|硬币|纪念币', '🪙'),
    (r'扑克|卡牌|21 点|扑克牌', '🃏'),
    (r'象棋|国际象棋|棋谱|围棋|将棋', '♟️'),
    (r'数独|迷宫|谜题|拼图|填字', '🧩'),
    # ---------- 2) 物理量 / 度量（按量纲给专属图标）----------
    (r'距离|长度|间距|行程|里程|厚度|深度|高度|直径|半径|周长|弦长|弧长', '📏'),
    (r'面积|截面|方量|用量|铺贴|体量', '📐'),
    (r'体积|容积|库容|容量|水箱|罐容', '🧊'),
    (r'重量|质量|克重|材积|载荷|荷载|承重|体重', '⚖️'),
    (r'温度|焓|熵|卡诺|传热|导热|比热|显热|潜热|绝热|玻意耳|查理|盖-吕萨克|饱和水汽压|露点|湿球|体感温度|风寒|湿热', '🌡️'),
    (r'压力|压强|压降|超压|气压|真空|水压|静水', '🎚️'),
    (r'速度|航速|加速度|速率|下落|沉降|终端速度|风级|风速', '🏎️'),
    (r'功率|效率|能耗|耗电|功耗|COP|发电量|转矩', '⚡'),
    (r'能量|热量|动能|焦耳|卡路里|比能量|电压|电流|电阻|电容|电感|阻抗|容抗|感抗|欧姆|三相|变压器|导线|电缆|电路|限流|分压|分流|运放|谐振|充电|电池|蓄电|熔断|断路|接地|漏电|绝缘', '⚡'),
    (r'流量|流速|水头|孔口|明渠|溢洪|堰流|水锤|渗流|水力|扬程|达西|雷诺数|伯努利|曼宁|流体|浮力|阿基米德|毛细|泊肃叶|斯托克斯', '💧'),
    (r'频率|波长|谐振|采样|滤波器|信号|增益|阻尼|阶跃|时间常数|截止', '📡'),
    (r'角度|弧度|三角|斜率|倾角|方位|斜坡', '📐'),
    (r'转速|扭矩|主轴|进给|切削|铣削|车削|刨削|镗削|磨削|钻削|锯切', '🔩'),
    (r'振动|噪声|噪音|分贝|声压|声强|混响|基频|拍频|多普勒|声学', '🔊'),
    (r'辐射|放射性|衰变|半衰期|活度|裂变|结合能|质量亏损|同位素|剂量率|碳十四', '☢️'),
    (r'量子|光子|光电效应|德布罗意|势阱|氢原子|海森堡|玻尔|康普顿|维恩|质能|里德伯|回旋频率', '⚛️'),
    (r'\bph\b|poh|酸碱|酸解离|缓冲液|摩尔|滴定|化学计量|电解质|溶解度|电镀|电解|腐蚀|氧化还原|化学反应', '🧪'),
    (r'数据存储|存储容量|字节|比特|数据速率|带宽换算', '💾'),
    (r'汇率|货币|外币|点值|点差|结汇|购汇', '💱'),
    (r'利率|利息|复利|贴现|折现|收益率|年化|内部收益率|irr|npv|久期|现值|终值', '🏦'),
    (r'贷款|按揭|月供|还款|房贷|分期|首付', '🏠'),
    (r'税|税率|个税|增值税|契税|关税|退税', '🧾'),
    (r'工资|薪酬|薪资|月薪|提成|奖金|加班费|社保公积金|经济补偿金', '💵'),
    (r'保险|保费|保额|理赔|赔付|免赔|寿险|车险', '🛡️'),
    (r'股票|证券|盈亏|波动率|布林|均线|技术指标|估值|股利|戈登|市盈率|资产负债表|现金流', '📈'),
    (r'基金|净值|持仓|组合收益|投资回报', '📊'),
    (r'成本|利润|毛利|预算|费用|报价|定价|加价率|烧钱率|盈亏平衡', '💰'),
    (r'折旧|贬值|减值|摊销', '📉'),
    (r'发票|账单|账务|凭证|账簿|报销|对账|\bAA\b 制|分摊', '🧾'),
    (r'转化率|漏斗|投递|排名|归一化', '🎯'),
    (r'广告|投放|\broi\b|\bcpm\b|\bcpc\b|曝光|落地页', '📣'),
    # ---------- 3) 医学与生命科学（器官/专科）----------
    (r'牙|口腔|义齿|颌|龋|正畸|牙槽|智齿|牙周|根管|咬合|牙弓', '🦷'),
    (r'肺|呼吸|哮喘|气胸|结核|氧合|气管|胸水|通气|戒烟|尼古丁|痰液', '🫁'),
    (r'卒中|帕金森|癫痫|偏头痛|头痛|眩晕|共济|面瘫|三叉|阿尔茨海默|不宁腿|神经|脑|moca|nihss|updrs|edss|adas|sara|twstrs|\bqmg\b|\bdhi\b|midas|ilae|brackmann', '🧠'),
    (r'心电图|心率|心脏|心梗|心血管|血压|胆固醇|冠|timi|grace|has-bled|\bmets\b', '❤️'),
    (r'视力|眼睛|瞳孔|角膜|泪膜|睑板|色觉|屈光|斜视|青光眼|眼底|视野|\biol\b|\boct\b|a 超|视功能', '👁️'),
    (r'听力|听觉|前庭|耳鸣|鼓膜|咽鼓管|声导抗|纯音', '👂'),
    (r'皮肤|皮炎|疤痕|色斑|毛孔|皱纹|皮脂|防晒|果酸|水光|微针|线雕|瘢痕|痤疮|激光美容', '🧴'),
    (r'精子|精液|睾丸|胚胎|受精|生殖|附睾|输精管|子宫|内膜|ivf|icsi|pgt|gardner', '🧬'),
    (r'风湿|狼疮|干燥综合征|血管炎|强直|痛风|尿酸|抗 ccp|anca|补体|白塞|皮肌炎|sapho|mctd', '🛡️'),
    (r'贫血|凝血|血小板|血友|淋巴瘤|骨髓|输血|血红蛋白|\bdic\b|血细胞|\bitp\b|红细胞|白细胞', '🩸'),
    (r'前列腺|排尿|残余尿|膀胱|逼尿肌|泌尿', '🚻'),
    (r'肾|肌酐|肾小球|kdigo|滤过率', '🫘'),
    (r'激素|内分泌|甲状腺|血糖|胰岛素|糖尿病|儿茶酚胺|性腺', '⚗️'),
    (r'抑郁|焦虑|强迫|恐慌|孤独症|自闭|人格|心理|精神|情绪|失眠|自杀|成瘾|物质依赖|注意力缺陷|冲动|社交恐惧|躯体化|生活事件|韧性', '💭'),
    (r'儿科|儿童|婴儿|婴幼儿|新生儿|喂养|生长发育|生长曲线|早产', '👶'),
    (r'老年|养老|高龄|失能|临终|退行', '🧓'),
    (r'康复|步态|平衡功能|辅助器具|失语|flacc|berg|疼痛行为|关节活动|肌力', '🦿'),
    (r'营养|膳食|维生素|蛋白质|膳食纤维|地中海饮食|\bdash\b|血糖生成指数|gi（', '🥗'),
    (r'药物|用药|剂量|处方|ld50|配伍|不良反应|\badr\b|抗生素|抗菌|给药', '💊'),
    (r'手术|术后|麻醉|缝合|无菌|消毒', '🩺'),
    (r'护理|照护|陪护|社工|查房|医嘱', '🧑⚕️'),
    (r'中医|中药|方剂|方歌|君臣佐使|性味归经|舌诊|中成药|辨证', '🌿'),
    (r'穴位|针刺|留针|拔罐|艾灸|针灸|骨度分寸|推拿', '📍'),
    (r'标本|检验|化验|实验室|质控|室间质评|参考区间', '🔬'),
    # ---------- 4) 行业对象 ----------
    (r'汽车|轮胎|刹车|制动|发动机|变速|汽油|柴油|车灯|车身|保养周期|驾驶|车载', '🚗'),
    (r'铁路|列车|轨道|道岔|信号联锁', '🚆'),
    (r'船舶|航运|港口|锚|航程|水尺', '🚢'),
    (r'飞机|航空|机翼|螺旋桨|升力|飞行', '✈️'),
    (r'航天|火箭|卫星|轨道速度|逃逸速度|齐奥尔科夫斯基|引力', '🚀'),
    (r'消防|火灾|灭火|着火|闪点|燃点|耐火|防火|烟气|疏散|避难', '🔥'),
    (r'救援|急救|应急|逃生|破拆|绳索|水上救援|搜救|缓降', '🚑'),
    (r'物流|运输|运价|快递|运费|配送|货运|逆向物流|托运', '🚚'),
    (r'仓储|库存|库位|盘点|货架', '🏬'),
    (r'农业|作物|种植|灌溉|土壤|肥料|化肥|农药|大棚|温室|收割|播种|农田|亩产', '🌾'),
    (r'林业|森林|采伐|造林|林分|郁闭度|蓄积量|苗木', '🌳'),
    (r'渔业|水产|鱼|养殖|盐度|投喂|虾', '🐟'),
    (r'畜牧|奶牛|饲料|育肥|产奶|生猪|肉牛|禽类', '🐄'),
    (r'宠物|犬|猫|兽医|驱虫|疫苗|宠物医院', '🐾'),
    (r'食品|烹饪|油炸|配料|保质期|food|食谱|菜谱', '🍳'),
    (r'餐饮|菜单|菜品|门店|翻台|出餐', '🍽️'),
    (r'纺织|面料|纱线|色牢度|染色|印染|服装|尺码|衣|衬布|绣花', '🧵'),
    (r'皮革|毛皮|鞣制', '🧳'),
    (r'珠宝|黄金|钻石|克拉|宝石|贵金属', '💎'),
    (r'木材|木工|榫|板材|原木|锯材', '🪵'),
    (r'陶瓷|陶艺|釉|烧制', '🏺'),
    (r'家具|沙发|桌椅|床垫|柜体', '🛋️'),
    (r'包装|纸箱|瓦楞|封箱|纸盒|缓冲材|木箱', '📦'),
    (r'印刷|色彩管理|专色|版式|折页|装订', '🖨️'),
    (r'园艺|花园|花卉|蔬菜种植|堆肥|浇水', '🌷'),
    (r'婚礼|婚纱|喜宴|婚庆', '💍'),
    (r'音乐|和弦|音阶|\bbpm\b|节拍|节奏|音准|乐理|歌曲|调式', '🎵'),
    (r'游戏|闯关|记忆游戏|猜数字|猜单词|猜颜色|打地鼠|老虎机|反应测试|点击速度|发音', '🎮'),
    (r'打字|键盘|输入法|键位', '⌨️'),
    (r'教育|学习|课程|测验|题库|单词|词汇|背诵|错题|考试|\bgpa\b|阅读速度', '📖'),
    (r'语言|翻译|语法|多语言|母语|词汇量', '🌐'),
    (r'历史|朝代|时间轴|纪年|文物|古籍', '📜'),
    (r'法律|法规|合规|合同|违约|诉讼|仲裁|继承|遗嘱|赔偿|诉讼费|文书|法务|判例', '⚖️'),
    (r'专利|知识产权|商标|著作权', '©️'),
    (r'招聘|人力|考勤|绩效|离职|员工|薪酬带宽|内推|培训体系|组织', '👥'),
    (r'客户|客服|话术|满意度|投诉|工单|响应时间|售后', '🎧'),
    (r'地产|房地产|租金|房价|物业|楼盘|按揭评估|房屋|小区', '🏠'),
    (r'装修|房间|油漆|墙面|地板|瓷砖|吊顶|预算报价', '🛠️'),
    (r'军事|国防|弹道|弹药|枪|炮|射击|瞄准|膛线|夜视|伪装|战术', '🎯'),
    (r'气象|天气|湿度|降雨|风力|干旱|云底|雾|潮汐|气压高度', '⛅'),
    (r'地震|震级|烈度|震源|余震|地震波', '🌋'),
    (r'环境|环保|碳排放|碳足迹|垃圾|回收|污水|废气|噪声治理', '♻️'),
    (r'展会|会展|展台|观众|巡展|布展', '🎪'),
    (r'舞蹈|舞伴|拉丁舞|芭蕾|街舞', '💃'),
    (r'瑜伽|冥想|体式|正念', '🧘'),
    (r'游泳|泳姿|划水|潜水', '🏊'),
    (r'足球|篮球|网球|羽毛球|乒乓|排球|棒球|高尔夫', '⚽'),
    (r'跑步|马拉松|配速|步频|步幅|长跑|越野', '🏃'),
    (r'武术|格斗|拳击|摔跤|跆拳道|柔道|击剑|散打', '🥋'),
    (r'攀岩|登山|徒步|露营|帐篷|绳降', '🧗'),
    (r'健身|力量|增肌|减脂|体脂|基础代谢|rm|肌肉', '🏋️'),
    (r'睡眠|恢复|疲劳|作息', '😴'),
    # ---------- 5) 功能操作（泛化规则，最后兜底）----------
    (r'生成器|生成|创建|批量造|造词|取名|名字|命名|口号|标语|文案|昵称|用户名|团队名|品牌名', '✨'),
    (r'校验|验证|检测有效性|合法性|合规性|资格|有效性|isvalid|checker', '✅'),
    (r'检查|检测|探查|扫描|识别|诊断|排查|审计|巡检|筛查|排查表', '🔍'),
    (r'速查|查询|查找|检索|对照表|字典|参考|指南|词典|字典表|手册', '📚'),
    (r'评分|评估|评价|量表|问卷|自评|分级|分期|分层|风险|严重度|指数|得分|打分|评级', '📋'),
    (r'对比|比较|差异|对照|pk|优劣', '⚖️'),
    (r'预测|预估|估算|趋势|外推|拟合|推算', '🔮'),
    (r'优化|调优|改进|提升|最佳|选型|择优选', '🚀'),
    (r'统计|汇总|报表|频数|占比|分布|聚类|回归|方差分析|相关|置信|显著性|检验', '📊'),
    (r'分析|解析|剖析|拆解|解构|诊断', '📊'),
    (r'设计|规划|方案|布局|排布|布置|排版设计|选型设计', '📐'),
    (r'清单|表单|清单生成|清单校验|模板|工单|目录', '📋'),
    (r'提醒|通知|到期|预警|告警|定时|周期提醒', '⏰'),
    (r'模拟|仿真|推演|沙盘', '🧪'),
    (r'测试|测验|考试|自测|题库|练习|测评', '📝'),
    (r'计时|计时器|秒表|耗时|时长|工期|周期', '⏱️'),
    (r'排序|去重|合并|拆分|拆分文本|分组|分组统计|归并|排列顺序', '🔀'),
    (r'提取|抽取|抓取|解析出|过滤|筛选|清洗', '🔎'),
    (r'格式化|美化|排版|缩进|对齐|整理|规范化', '🧹'),
    (r'压缩|精简|最小化|瘦身|minify', '🗜️'),
    (r'换算|转换|互转|互化|转换器|converter|进制转换|单位|换算器', '🔄'),
    (r'计算|计算器|求解|求值|估算值|calculator|算式', '🧮'),
    (r'矩阵|向量|行列式|转置|叉积|点积|模长', '🔢'),
    (r'方程|求根|解方程|方程组|不等式', '🧮'),
    (r'几何|圆|三角形|梯形|多边形|对角线|斜边|海伦|圆柱|圆锥|扇形|正多边形', '📐'),
    (r'概率|分布|泊松|正态|二项|超几何|贝叶斯|假设检验|抽样|显著性', '🎲'),
    (r'素数|质数|gcd|最大公约|最小公倍|阶乘|排列|组合|斐波那契|因式|约数', '🔢'),
    (r'对数|幂|平方根|立方根|指数|圆周率|π', '🧮'),
    (r'快照|截图|截屏|录屏', '📸'),
    (r'预览|编辑|编辑器|查看器|浏览器|reader', '👀'),
]

# 无规则命中时的最终兜底：行业图标 → 功能分类图标 → 中性图标
def _tool_icon_fallback(cat, industry):
    ind = INDUSTRY_DEFS.get(industry)
    if ind:
        return ind[0]
    cd = CAT_DEFS.get(cat)
    if cd:
        return cd[0]
    return '📦'

def tool_icon_candidates(name_zh, slug, cat, industry, limit=5):
    """按规则表给出该工具的候选图标（优先级从高到低，末尾为兜底）。"""
    hay = '%s %s' % (name_zh or '', (slug or '').replace('-', ' ').replace('_', ' '))
    cands = []
    for pat, emo in TOOL_ICON_RULES:
        if emo in cands:
            continue
        try:
            hit = re.search(pat, hay, re.I)
        except re.error:
            hit = None
        if hit:
            cands.append(emo)
            if len(cands) >= limit:
                break
    for tail in (_tool_icon_fallback(cat, industry), CAT_DEFS.get(cat, ('📦',))[0]):
        if tail and tail not in cands:
            cands.append(tail)
    return cands


def assign_tool_icons(tools, verbose=False):
    """在行业内部为每个工具分配图标，并对同图标数量设上限，避免清一色。

    候选顺序即优先级；只有当首选图标在该行业已用满上限时，才退到次选，
    因此绝大多数工具仍拿到语义上最贴切的图标，同时保证分类页图标多样。
    """
    from collections import Counter, defaultdict
    n_by = Counter(t['industry'] for t in tools)
    cap = {ind: max(2, (n + 3) // 4) for ind, n in n_by.items()}
    used = defaultdict(Counter)
    changed = 0
    for t in tools:
        keep = t.get('_icon_keep')
        if keep:
            t['icon'] = keep
            continue
        cands = t.get('_icon_cands') or ['📦']
        ind = t['industry']
        pick = None
        for c in cands:
            if used[ind][c] < cap[ind]:
                pick = c
                break
        if pick is None:
            # 所有候选都已达本行业上限：选当前用量最少的候选，尽量在行业内保持多样（避免清一色）。
            # 旧实现回退到 cands[0] 会突破 cap 把同一图标堆满整页，已修正。
            pick = min(cands, key=lambda c: used[ind][c])
        used[ind][pick] += 1
        if pick != t.get('icon'):
            changed += 1
        t['icon'] = pick
    if verbose:
        print('Tool icons: %d 个工具的图标按语义重新分配' % changed)
    return changed


# 工具页「自身图标位」：meta / h2(中英) / 按钮 / JS 结果标题。
# 不含相关工具卡 rt-icon —— 后者指向别的工具，由相关工具块单独刷新，
# 避免把本工具图标误写到别家卡片（造成相关工具图标错乱）。
_TOOL_ICON_POS_SELF = (
    r'(<meta name="toolbox"[^>]*icon=)%s(?=[,"])',
    r'(<h2[^>]*data-zh=")%s(?=\s)',
    r'(<h2[^>]*>)%s(?=\s)',
    r'(<button[^>]*>)%s(?=\s)',
    r'(margin-bottom:12px;">)%s(?=\s)',
)
# 相关工具卡图标位（指向别的工具，刷新时用目标工具当前图标）。
_TOOL_ICON_POS_RT = (
    r'(<span class="rt-icon">)%s(?=</span>)',
)


def normalize_tool_icon_in_page(content, old_icon, new_icon, pos_subs=None):
    """把工具页正文（meta/h2/按钮/结果标题/相关工具卡）里的旧图标换成新图标。

    仅作用于明确的「图标位」，不触碰正文里同名的装饰性 emoji。
    pos_subs 缺省为 _TOOL_ICON_POS_SELF（工具自身图标位）；相关工具卡 rt-icon
    用 _TOOL_ICON_POS_RT 处理。
    """
    if not old_icon or not new_icon or old_icon == new_icon:
        return content, 0
    pats = [re.compile(p % re.escape(old_icon)) for p in (pos_subs or _TOOL_ICON_POS_SELF)]
    hits = 0
    out = []
    for line in content.split('\n'):
        if old_icon in line:
            for pat in pats:
                line, n = pat.subn(lambda m: m.group(1) + new_icon, line)
                hits += n
        out.append(line)
    if not hits:
        return content, 0
    return '\n'.join(out), hits


def _refresh_breadcrumb_icon(content, ind_icon):
    """刷新面包屑中行业链接的前导图标为当前行业图标（幂等；根治历史 🔧 残留）。

    面包屑因「data-breadcrumb 已存在则跳过」而保留旧图标——早期 INDUSTRY_DEFS
    未修正时注入的 🔧 行业图标不会随分类图标修复而更新，此处补刷新。
    """
    if not ind_icon:
        return content
    pat = re.compile(r'(<span class="bc-sep">‹</span>\s*<a href="[^"]*index\.html">)[^<]*(?=\s)')
    return pat.sub(lambda m: m.group(1) + ind_icon, content)


# ============================================================
# Category definitions (functional)
# ============================================================
CAT_DEFS = {
    'text':      ('📝', '#e8eaf6', '文本处理'),
    'encode':    ('🔐', '#f3e5f5', '编码解码'),
    'convert':   ('🔄', '#e8eaf6', '格式转换'),
    'generate':  ('🎲', '#e3f2fd', '生成器'),
    'dev':       ('💻', '#fff3e0', '开发工具'),
    'design':    ('🎨', '#fce4ec', '设计工具'),
    'image':     ('🖼️', '#e8f5e9', '图片处理'),
    'math':      ('🧮', '#e8eaf6', '数学计算'),
    'calculator':('🔢', '#e3f2fd', '通用计算器'),
    'validator': ('✅', '#ffebee', '验证器'),
    'reference': ('📚', '#ede7f6', '速查表'),
    'game':      ('🎮', '#fff8e1', '游戏趣味'),
    'finance':   ('💰', '#fff8e1', '金融投资'),
    'health':    ('💪', '#e8f5e9', '健康医疗'),
    'engineer':  ('⚙️', '#e3f2fd', '工程计算'),
    'life':      ('🏠', '#fce4ec', '日常生活'),
    'daily':     ('🗓️', '#e1f5fe', '日常工具'),
    'edu':       ('📖', '#e0f7fa', '教育学习'),
    'legal':     ('⚖️', '#fce4ec', '法律合规'),
    'music':     ('🎵', '#f3e5f5', '音乐艺术'),
    'photo':     ('📷', '#e8f5e9', '摄影影视'),
    'travel':    ('✈️', '#e1f5fe', '旅行出行'),
    'marketing': ('📢', '#fff3e0', '营销推广'),
    # 专业/公式域分类（补足中文名，避免分类标签显示原始英文 slug）
    'accounting':      ('💼', '#e8eaf6', '会计'),
    'acoustics':       ('🔊', '#e3f2fd', '声学'),
    'aerospace':       ('🚀', '#e1f5fe', '航天工程'),
    'astronomy':       ('🔭', '#ede7f6', '天文学'),
    'banking':         ('🏦', '#e8f5e9', '银行学'),
    'chemistry':       ('🧪', '#e8f5e9', '化学'),
    'dynamics':        ('⚙️', '#e3f2fd', '动力学'),
    'economics':       ('📈', '#fff8e1', '经济学'),
    'electromagnetism':('⚡', '#fff3e0', '电磁学'),
    'energy':          ('🔋', '#e0f7fa', '能源'),
    'fluid':           ('💧', '#e1f5fe', '流体力学'),
    'fun':             ('🎮', '#fff8e1', '娱乐游戏'),
    'geometry':        ('📐', '#e8eaf6', '几何'),
    'insurance':       ('🛡️', '#fce4ec', '保险'),
    'investment':      ('📊', '#e3f2fd', '投资'),
    'kinematics':      ('🏃', '#e3f2fd', '运动学'),
    'materials':       ('🧱', '#f3e5f5', '材料科学'),
    'metrology':       ('📏', '#ede7f6', '计量学'),
    'nuclear':         ('☢️', '#fce4ec', '核物理'),
    'obstetrics':      ('🤱', '#fce4ec', '产科医学'),
    'optics':          ('🔬', '#e8f5e9', '光学'),
    'process':         ('⚙️', '#e0f7fa', '过程控制'),
    'quantum':         ('⚛️', '#ede7f6', '量子物理'),
    'robotics':        ('🤖', '#e3f2fd', '机器人学'),
    'securities':      ('📈', '#fff8e1', '证券'),
    'signal':          ('📡', '#e8eaf6', '信号与系统'),
    'statistics':      ('📊', '#e3f2fd', '统计学'),
    'structural':      ('🏗️', '#f3e5f5', '结构工程'),
    'surveying':       ('📐', '#e8eaf6', '测绘'),
    'tax':             ('💰', '#fff8e1', '税务'),
    'thermodynamics':  ('🌡️', '#fff3e0', '热力学'),
}

# ============================================================
# Industry definitions
# ============================================================
INDUSTRY_DEFS = {
    # Tech & Engineering
    'it':            ('💻', 'IT 开发'),
    'ai':            ('🤖', 'AI 人工智能'),
    'data':          ('📊', '数据分析'),
    'engineering':   ('⚙️', '工程计算'),
    'electronics':   ('⚡', '电子电路'),
    # Finance & Business
    'finance':       ('💰', '金融财务'),
    'biz':           ('💼', '商业办公'),
    'marketing':     ('📢', '营销推广'),
    'sales':         ('📈', '销售管理'),
    'startup':       ('🚀', '创业孵化'),
    # Design & Creative
    'design':        ('🎨', '设计创意'),
    'image':         ('🖼️', '图像处理'),
    'video':         ('🎬', '视频处理'),
    'music':         ('🎵', '音乐艺术'),
    'writing':       ('✍️', '写作创作'),
    # Life Services
    'life':          ('🏠', '日常生活'),
    'health':        ('❤️', '健康医疗'),
    'travel':        ('✈️', '旅行出行'),
    'food':          ('🍳', '美食烹饪'),
    'home':          ('🏡', '家居装修'),
    # Education & Culture
    'edu':           ('📖', '教育学习'),
    'language':      ('🌍', '语言'),
    'exam':          ('📝', '考试备考'),
    'history':       ('📜', '历史人文'),
    'literature':    ('📚', '文学阅读'),
    # Professional Tools
    'legal':         ('⚖️', '法律合规'),
    'science':       ('🔬', '科学研究'),
    'math':          ('🧮', '数学计算'),
    'stats':         ('📈', '统计分析'),
    'medical':       ('🏥', '医疗专业'),
    # Entertainment
    'fun':           ('🎮', '娱乐游戏'),
    'entertainment': ('🎬', '影视娱乐'),
    'sports':        ('⚽', '体育竞技'),
    # Chinese Culture
    'chinese':       ('🀄', '中华文化'),
    'yi':            ('📐', '周易八卦'),
    'fengshui':      ('🏔️', '风水命理'),
    'fortune':       ('🔮', '运势占卜'),
    # Physical Industries
    'agriculture':   ('🌾', '农业种植'),
    'construction':  ('🏗️', '建筑地产'),
    'manufacturing': ('🏭', '制造业'),
    'logistics':     ('🚚', '物流运输'),
    'energy':        ('⚡', '能源电力'),
    'environment':   ('🌱', '环保生态'),
    'automotive':    ('🚗', '汽车交通'),
    'beauty':        ('💄', '美容护肤'),
    'pet':           ('🐾', '宠物养护'),
    'parenting':     ('👶', '育儿亲子'),
    'gardening':     ('🌿', '园艺种植'),
    'mining':        ('⛏️', '矿业冶金'),
    'textile':       ('🧵', '纺织服装'),
    'chemical':      ('⚗️', '化工材料'),
    'fishery':       ('🎣', '渔业水产'),
    'forestry':      ('🌲', '林业资源'),
    'livestock':     ('🐄', '畜牧养殖'),

    'accessibility': ('♿', '无障碍辅助'),
    'accounting': ('🧾', '会计审计'),
    'acupuncture': ('🪡', '针灸推拿'),
    'admin': ('🗂️', '行政管理'),
    'advertising': ('📣', '广告设计'),
    'aerospace': ('🚀', '航空航天'),
    'antiques': ('🏺', '古董鉴定'),
    'aquaculture': ('🐟', '水产养殖'),
    'archaeology': ('🏺', '考古文博'),
    'archive': ('🗄️', '档案管理'),
    'astronomy': ('🔭', '天文观测'),
    'audio': ('🎧', '音频处理'),
    'auto-beauty': ('🚘', '汽车美容'),
    'automation': ('🛠️', '工业自动化'),
    'baking': ('🧁', '烘焙甜点'),
    'ballistics': ('🎯', '弹道武器'),
    'beekeeping': ('🐝', '蜜蜂养殖'),
    'beneficiation': ('⛏️', '选矿冶炼'),
    'blasting': ('💥', '爆破工程'),
    'bonding': ('🧷', '粘接密封'),
    'brand': ('🏷️', '品牌管理'),
    'bridge': ('🌉', '桥梁工程'),
    'building-material': ('🧱', '建筑材料'),
    'cable': ('🔌', '电缆电线'),
    'cardiology': ('🫀', '心血管科'),
    'casting': ('🔥', '铸造工程'),
    'ceramics': ('🏺', '陶瓷工艺'),
    'chess': ('♟️', '棋类游戏'),
    'chinese-cook': ('🥘', '中式烹饪'),
    'civil': ('🏗️', '土木工程'),
    'cleaning': ('🧹', '清洁保洁'),
    'clinical-lab': ('🔬', '临床检验'),
    'clinical-nursing': ('💉', '临床护理'),
    'cnc': ('🔲', '数控加工'),
    'community': ('🏘️', '社区管理'),
    'consulting': ('💬', '咨询顾问'),
    'content': ('✍️', '内容创作'),
    'convenience': ('🏪', '便利店务'),
    'cosmetic-derm': ('✨', '美容皮肤'),
    'cosmetics': ('💅', '化妆品'),
    'customer-service': ('🎧', '客户服务'),
    'daily-goods': ('🛒', '日用百货'),
    'dailychem': ('🧴', '日用化工'),
    'dance': ('💃', '舞蹈艺术'),
    'decor': ('🛋️', '室内装修'),
    'defense': ('🛡️', '国防军事'),
    'dentistry': ('🦷', '口腔医学'),
    'dermatology': ('🧴', '皮肤性病'),
    'discipline': ('📋', '规章制度'),
    'domestic': ('🧺', '家政服务'),
    'dyeing': ('🎨', '印染染色'),
    'ecommerce': ('🛍️', '电子商务'),
    'elderly': ('👴', '养老护理'),
    'electrical': ('🔌', '电气工程'),
    'embedded': ('🔲', '嵌入式'),
    'endocrinology': ('🧬', '内分泌科'),
    'ent': ('👂', '耳鼻喉科'),
    'event': ('🎪', '活动策划'),
    'exhibition': ('🎫', '会展服务'),
    'express': ('📦', '快递物流'),
    'film': ('🎞️', '电影影视'),
    'fire': ('🚒', '消防安全'),
    'fire-rescue': ('🚒', '消防救援'),
    'fitness': ('🏋️', '健身运动'),
    'floral': ('💐', '花艺设计'),
    'food-processing': ('🏭', '食品加工'),
    'food-safety': ('🥗', '食品安全'),
    'food-testing': ('🧫', '食品检测'),
    'forensic-medicine': ('⚖️', '法医学'),
    'forex': ('💱', '外汇交易'),
    'fresh': ('🧊', '生鲜冷链'),
    'funeral': ('⚱️', '殡葬服务'),
    'furniture': ('🪑', '家具制造'),
    'futures': ('📉', '期货交易'),
    'gas': ('🔥', '燃气工程'),
    'gastroenterology': ('🩻', '消化内科'),
    'general': ('🛠️', '通用工程'),
    'geology': ('🪨', '地质勘探'),
    'gis': ('🗺️', '地理信息'),
    'glass': ('🪟', '玻璃工艺'),
    'hardware': ('🪛', '五金建材'),
    'healthcare': ('🩺', '医疗保健'),
    'heattreat': ('🔥', '热处理'),
    'hematology': ('🩸', '血液科'),
    'hotel': ('🏨', '酒店管理'),
    'hr': ('👥', '人力资源'),
    'hvac': ('❄️', '暖通空调'),
    'hydraulic': ('💧', '水利工程'),
    'insurance': ('🛡️', '保险计算'),
    'interior': ('🖼️', '室内装饰'),
    'jewelry': ('💎', '珠宝首饰'),
    'knowledge': ('📚', '知识管理'),
    'labor-protection': ('🦺', '劳动保护'),
    'landscape': ('🌳', '园林绿化'),
    'leather': ('👜', '皮革加工'),
    'livestream': ('📹', '直播电商'),
    'machinery': ('⚙️', '机械制造'),
    'martial-arts': ('🥋', '武术格斗'),
    'mechanical': ('⚙️', '机械工程'),
    'media': ('📰', '媒体传播'),
    'metallurgy': ('🔩', '冶金材料'),
    'metalwork': ('🔨', '金属加工'),
    'meteorology': ('🌤️', '气象天气'),
    'mold': ('🧩', '模具工程'),
    'municipal': ('🚧', '市政工程'),
    'nephrology': ('🩺', '肾脏内科'),
    'network': ('🌐', '网络技术'),
    'neurology': ('🧠', '神经内科'),
    'niche': ('🎯', '垂直工具'),
    'nutrition': ('🥗', '营养膳食'),
    'obstetrics': ('🤱', '产科医学'),
    'office': ('📄', '办公文档'),
    'ophthalmology': ('👁️', '眼科医学'),
    'optical': ('👓', '视光科学'),
    'outdoor': ('🏕️', '户外运动'),
    'packaging': ('📦', '包装工程'),
    'paint': ('🎨', '油漆涂料'),
    'paper': ('📄', '造纸印刷'),
    'pediatrics': ('🧒', '儿科医学'),
    'pharma': ('⚗️', '制药工程'),
    'pharmacy': ('💊', '药学'),
    'photography': ('📸', '摄影摄像'),
    'pipe': ('🚰', '管道工程'),
    'plastic': ('🧴', '塑料橡胶'),
    'pneumatic': ('💨', '气动液压'),
    'port': ('🛥️', '港口工程'),
    'pr': ('📢', '公关传播'),
    'printing': ('🖨️', '印刷技术'),
    'procurement': ('🛒', '采购供应'),
    'project': ('📊', '项目管理'),
    'property': ('🏢', '物业管理'),
    'psychiatry': ('🧠', '精神心理'),
    'psychology': ('💭', '心理咨询'),
    'pulmonology': ('🫁', '呼吸内科'),
    'quality': ('✅', '质量管理'),
    'railway': ('🚆', '铁路工程'),
    'realestate': ('🏘️', '房地产'),
    'rehabilitation': ('🦾', '康复医学'),
    'rental': ('🔑', '租赁管理'),
    'reproductive-medicine': ('🧬', '生殖医学'),
    'research': ('🎓', '科研学术'),
    'rheumatology': ('🦴', '风湿免疫'),
    'road': ('🛣️', '道路工程'),
    'rubber': ('🧴', '橡胶制品'),
    'safety': ('🦺', '安全生产'),
    'securities': ('📈', '证券投资'),
    'security': ('🔒', '网络安全'),
    'security-guard': ('👮', '安保服务'),
    'seismology': ('🌐', '地震学'),
    'shipping': ('🚢', '船舶海运'),
    'sports-event': ('🏆', '体育赛事'),
    'stage': ('🎭', '舞台演出'),
    'steel': ('🏗️', '钢铁冶金'),
    'stone': ('🪨', '石材加工'),
    'supplychain': ('🚛', '供应链'),
    'surface': ('✨', '表面处理'),
    'surveying': ('📐', '测绘工程'),
    'tcm-chemistry': ('🌿', '中药化学'),
    'tcm-diagnosis': ('🩺', '中医诊断'),
    'tcm-pharmacy': ('🌿', '中药学'),
    'telecom': ('📡', '通信技术'),
    'timber': ('🪵', '木材加工'),
    'transport': ('🚚', '交通运输'),
    'tunnel': ('🚇', '隧道工程'),
    'uiux': ('🎨', 'UI/UX设计'),
    'unitedfront': ('🤝', '统战工作'),
    'urban': ('🏙️', '城市规划'),
    'urology': ('🩺', '泌尿外科'),
    'usedcar': ('🚙', '二手车'),
    'valve': ('🚰', '阀门工程'),
    'warehouse': ('🏬', '仓储管理'),
    'water': ('💧', '水利工程'),
    'wedding': ('💒', '婚礼策划'),
    'welding': ('🔥', '焊接工程'),
    'woodwork': ('🪚', '木工制作'),
    'yoga': ('🧘', '瑜伽冥想'),
    # P4 · 补全缺名目录中文行业名（对齐真实子目录）
    'acoustics': ('🔊', '声学'),
    'audit': ('📋', '审计合规'),
    'banking': ('🏦', '银行学'),
    'chemistry': ('🧪', '化学'),
    'dynamics': ('🌀', '动力学'),
    'eco': ('🌱', '生态环保'),
    'economics': ('📊', '经济学'),
    'edu2': ('📚', '教学辅助'),
    'electromagnetism': ('⚡', '电磁学'),
    'encode': ('🔐', '编码转换'),
    'fluid': ('💧', '流体力学'),
    'gardening2': ('🌿', '园艺养护'),
    'geometry': ('📐', '几何'),
    'investment': ('💹', '投资理财'),
    'kids': ('🧸', '儿童成长'),
    'kinematics': ('🏃', '运动学'),
    'legal2': ('⚖️', '劳动法律'),
    'library': ('📚', '图书档案'),
    'logistics2': ('📦', '仓储物流'),
    'maritime': ('⚓', '海事航运'),
    'martial': ('🥋', '武术运动'),
    'materials': ('🧱', '材料科学'),
    'medical2': ('🏥', '医疗运营'),
    'metrology': ('📏', '计量学'),
    'misc': ('🧮', '通用计算'),
    'misc2': ('🛠️', '生活杂项'),
    'museum': ('🏛️', '文博展陈'),
    'nuclear': ('☢️', '核物理'),
    'optics': ('🔭', '光学'),
    'pet-training': ('🐾', '宠物训练'),
    'petrochem': ('🛢️', '石油化工'),
    'pets': ('🐱', '宠物养护'),
    'photo': ('📷', '摄影参数'),
    'photo2': ('🎞️', '摄影后期'),
    'process': ('🏭', '过程控制'),
    'quantum': ('⚛️', '量子物理'),
    'restaurant': ('🍽️', '餐饮经营'),
    'robotics': ('🤖', '机器人学'),
    'service': ('🎧', '客户服务'),
    'signal': ('📡', '信号与系统'),
    'statistics': ('📊', '统计学'),
    'structural': ('🏗️', '结构工程'),
    'tax': ('💸', '税务'),
    'text': ('📝', '文本处理'),
    'textile2': ('🧵', '纺织印染'),
    'thermodynamics': ('🌡️', '热力学'),
    'woodworking': ('🪚', '木作工艺'),
    # P5 · 认知脑力与色觉无障碍
    'cognition': ('🧠', '认知与脑力训练'),
    'colorvision': ('🎨', '色觉与色彩无障碍'),
}

# ============================================================
# Manual category mappings for existing tools
# ============================================================
CAT_MAP = {}
def _init_cat_map():
    m = {}
    # Image
    for k in ['image-compress','image-to-ascii','pixel-art','image-resizer','image-rotator',
              'image-flipper','image-cropper','image-filters','image-watermark','image-color-picker',
              'image-to-base64','base64-to-image','svg-viewer','svg-minifier','svg-to-png','png-to-svg',
              'favicon-from-text','favicon-from-emoji','qr-code-styled']:
        m[k] = 'image'
    # Design
    for k in ['color-converter','color-picker','gradient','shadow-generator','color-palette',
              'material-color','tailwind-colors','aztec-code','data-matrix','color-scheme-generator',
              'mesh-gradient','pattern-generator','stripe-pattern','dot-pattern','grid-pattern',
              'checkerboard-generator','isometric-grid','blueprint-grid','shadow-generator-advanced',
              'neumorphism-generator','glassmorphism-generator','button-generator','card-generator',
              'toast-generator','skeleton-loader','spinner-generator','progress-bar-generator',
              'badge-generator','avatar-generator','initials-avatar','identicon-generator',
              'loading-dots','waveform-visualizer','spectrum-visualizer','ripple-effect',
              'gradient-from-color','typography-scale','spacing-scale','border-radius-generator',
              'text-shadow-generator','favicon-generator','signature-pad']:
        m[k] = 'design'
    # Generators
    for k in ['qrcode','password','uuid','random','lorem','pomodoro','stopwatch','typing-test',
              'ascii-art','fake-data','nanoid-generator','password-generator-advanced',
              'passphrase-generator','pin-generator','otp-generator','recovery-code-generator',
              'coupon-code-generator','serial-key-generator','invite-code-generator',
              'wifi-qr','vcard-qr','email-qr','sms-qr','location-qr','calendar-qr','url-qr',
              'phone-qr','text-qr','wifi-password-show','qr-decoder','barcode-upc','barcode-ean',
              'barcode-code128','barcode-code39','barcode-itf','barcode-codabar','barcode-msi',
              'barcode-pharmacode','barcode-generator','sn-generator','uuid-v4-generator',
              'uuid-v5-generator','uuid-v7-generator','ulid-generator','cuid-generator',
              'ksuid-generator','hash-id-generator','short-link-generator','tiny-url',
              'slug-generator-advanced','hashtag-generator','username-generator','nickname-generator',
              'gamertag-generator','team-name-generator','domain-name-generator','app-name-generator',
              'business-name-generator','product-name-generator','brand-name-generator',
              'tagline-generator','slogan-generator','motto-generator']:
        m[k] = 'generate'
    # Encode/Cipher
    for k in ['base64','url-encode','hash','morse','html-escape','base32-encode','base58-encode',
              'base85-encode','hex-encode','binary-encode','octal-encode','decimal-encode',
              'uuencode','xxencode','quoted-printable','punycode','url-encoder-advanced',
              'html-entities-encode','js-escape','css-escape','sql-escape','regex-escape',
              'c-string-escape','java-escape','python-escape','php-escape','go-escape',
              'rust-escape','char-encoder','text-to-binary','binary-to-text','text-to-hex',
              'hex-to-text','text-to-octal','text-to-decimal','morse-decode-advanced',
              'baudot-code','bacon-cipher','polybius-cipher','adfgvx-cipher','playfair-cipher',
              'hill-cipher','affine-cipher','rail-fence-cipher','rot-cipher','atbash-cipher',
              'a1z26-cipher','vigenere-visualizer','xor-cipher','aes-encryptor','hmac-generator',
              'crc-calculator','caesar-cipher']:
        m[k] = 'encode'
    # Validators
    for k in ['credit-card-validator','iban-validator','isbn-validator','vin-validator',
              'password-strength','credit-card-bin','credit-card-type','credit-card-luhn',
              'routing-number-validator','swift-bic-validator','bic-validator',
              'sort-code-validator-validator','aba-validator','bic-lookup','ifsc-validator',
              'pan-validator','gst-validator','ein-validator','tin-validator','npi-validator',
              'dea-validator','nric-validator','sin-validator','tfn-validator','ird-validator',
              'cnpj-validator','cpf-validator','curp-validator','rfc-validator','dni-validator',
              'nie-validator','abn-validator','gstin-validator','uan-validator','aadhaar-validator',
              'voter-id-validator','passport-validator','driver-license-validator',
              'license-key-validator','imei-validator','meid-validator','esn-validator',
              'iccid-validator','imsi-validator','msisdn-validator','zip-code-validator',
              'postal-code-validator']:
        m[k] = 'validator'
    # Dev
    for k in ['json-formatter','regex','cron','jwt','slugify','device-info','ip-calculator',
              'sql-formatter','url-parser','json-to-code','user-agent-parser','html-minifier',
              'css-minifier','js-minifier','http-headers','http-response-headers','http-methods',
              'http-cache','http-cookies','rest-api-cheatsheet','json-schema-generator',
              'json-path','json-diff','json-to-tsv','json-to-xml','json-to-yaml','json-to-toml',
              'xml-formatter','xml-to-json','yaml-formatter','toml-formatter','ini-parser',
              'properties-parser','plist-parser','graphql-formatter','protobuf-parser',
              'shell-script-formatter','python-formatter','html-formatter','css-formatter',
              'js-formatter']:
        m[k] = 'dev'
    # Reference
    for k in ['http-status','emoji-cheatsheet','nato-phonetic','mime-type','ascii-table',
              'country-flag','unicode-lookup','mac-lookup','ssl-info','dns-record-info',
              'html-tags','css-properties','js-methods','emoji-meaning','git-commands',
              'sql-cheatsheet','mysql-cheatsheet','postgresql-cheatsheet','sqlite-cheatsheet',
              'mongodb-cheatsheet','redis-cheatsheet','vim-cheatsheet','emacs-cheatsheet',
              'tmux-cheatsheet','docker-cheatsheet','kubernetes-cheatsheet','nginx-cheatsheet',
              'regex-cheatsheet','typescript-cheatsheet','python-cheatsheet','java-cheatsheet',
              'linux-cheatsheet','go-cheatsheet','rust-cheatsheet','cpp-cheatsheet','csharp-cheatsheet',
              'php-cheatsheet','ruby-cheatsheet','msisdn-lookup','phone-lookup','area-code-lookup',
              'country-code-lookup','currency-lookup','language-code-lookup','locale-lookup',
              'timezone-lookup','currency-symbol','html-entities']:
        m[k] = 'reference'
    # Convert
    for k in ['converter','timestamp','color-converter','base-convert','csv-json','date-diff',
              'number-to-chinese','yaml-json','timezone-converter','roman-numeral',
              'data-unit-converter','csv-to-markdown','markdown-to-html','calendar',
              'length-converter','weight-converter','temperature-converter','volume-converter',
              'area-converter','speed-converter','pressure-converter','energy-converter',
              'power-converter','angle-converter','time-converter','frequency-converter',
              'data-rate-converter','fuel-converter','density-converter','flow-rate-converter',
              'torque-converter','magnet-converter','radiation-converter','concentration-converter',
              'shoe-size-converter','ring-size-converter','clothing-size-converter',
              'bra-size-converter','cooking-converter','roman-to-number','chinese-number',
              'number-to-words','number-to-words-chinese','timezone-converter-advanced',
              'world-clock','countdown-timer','event-countdown','workday-calculator',
              'age-in-days','date-add-subtract','leap-year-checker','zodiac-calculator',
              'birthday-paradox']:
        m[k] = 'convert'
    # Math (general)
    for k in ['calculator','bmi-calculator','mortgage-calculator','tax-calculator',
              'percentage-calculator','fraction-calculator','quadratic-equation','prime-number',
              'fibonacci','pi-digits','age-calculator','discount-calculator','tip-calculator',
              'compound-interest','simple-interest','investment-calculator','retirement-calculator',
              'car-loan-calculator','provident-fund','salary-calculator','tax-bracket',
              'depreciation-calculator','roi-calculator']:
        m[k] = 'math'
    # Text
    for k in ['word-counter','markdown','text-diff','text-case','text-reverse','text-dedup',
              'text-extract','text-sort','text-wrap','text-to-speech','speech-to-text',
              'text-stats','char-frequency','word-frequency','text-compare','text-merge',
              'text-split','text-trim','text-pad','text-truncate','text-repeat','text-shuffle',
              'text-reverse-words','text-reverse-lines','text-prefix-suffix','text-line-numbers',
              'text-remove-numbers','text-keep-only','text-replace-advanced',
              'text-remove-duplicates-lines','text-sort-advanced','text-filter-lines',
              'text-extract-emails','text-extract-urls','text-extract-phones','text-extract-ips',
              'text-extract-numbers','text-extract-dates','text-extract-html-tags',
              'text-extract-chinese','text-extract-english','text-case-advanced',
              'fullwidth-halfwidth','simplified-traditional','unicode-normalize','fancy-text',
              'small-caps','superscript-text','zalgo-text','upside-down-text','mirror-text',
              'strawberry-text','text-to-banner','text-box-drawing','word-wrap','justify-text',
              'text-indent','comment-generator','markdown-quote','text-to-slug',
              'lorem-ipsum-advanced']:
        m[k] = 'text'
    # Games
    for k in ['tic-tac-toe','memory-game','number-guess','color-guess','dice-roller','coin-flipper',
              'spinner-wheel','magic-8-ball','rock-paper-scissors','hangman','word-scramble',
              'anagram-game','typing-game','math-quiz','trivia-quiz','country-quiz','capital-quiz',
              'flag-quiz','emoji-memory','reaction-tester','color-memory','pattern-memory',
              'sequence-memory','number-memory','word-memory','cps-test','aim-trainer',
              'click-speed','whack-a-mole','slot-machine','roulette-simulator',
              'blackjack-simulator','poker-hand-evaluator','chess-fen-viewer','sudoku-generator',
              'word-search','bingo-generator','lottery-picker','raffle-picker','random-picker',
              'coin-toss-streak','dice-statistics','fortune-cookie','daily-quote','dad-joke',
              'riddle-generator','tongue-twister','color-quiz','shape-memory','sequence-puzzle']:
        m[k] = 'game'
    return m

CAT_MAP.update(_init_cat_map())

# Industry mapping (filename -> industry) - overrides heuristic
INDUSTRY_MAP = {}

def assign_industry(name, cat):
    """Heuristic industry assignment."""
    n = name
    # Finance-specific categories
    if cat == 'finance': return 'finance'
    # Health-specific categories
    if cat == 'health': return 'health'
    # Engineering
    if cat == 'engineer': return 'science'
    # Education
    if cat == 'edu': return 'edu'
    # Legal
    if cat == 'legal': return 'legal'
    # Music
    if cat == 'music': return 'music'
    # Photo
    if cat == 'photo': return 'photo'
    # Travel
    if cat == 'travel': return 'travel'
    # Marketing
    if cat == 'marketing': return 'marketing'
    # Life
    if cat == 'life': return 'life'
    # IT/Dev
    if cat in ('dev', 'encode'): return 'it'
    # Cheatsheets -> it
    if 'cheatsheet' in n and any(x in n for x in ('sql','git','docker','kubernetes','nginx',
        'linux','vim','emacs','tmux','redis','mongodb','postgres','mysql','sqlite','java',
        'python','go','rust','cpp','csharp','php','ruby','typescript','regex','rest-api')):
        return 'it'
    # Design
    if cat == 'design' or cat == 'image': return 'design'
    # Finance keywords
    fin_kws = ['mortgage','tax','loan','interest','investment','retirement','salary','roi',
               'depreciation','discount','tip','compound','credit-card','iban','bic','currency',
               'percentage','invoice','vat','gst','accounting','budget','expense','stock','bond',
               'option','future','forex','crypto','bitcoin','insurance','pension','annuity',
               'npv','irr','amortization','apr','apy','dividend','yield','401k','roth','ira',
               'mortgage','loan','emi','ppf','fd','rd','sip','mf','nav']
    if any(x in n for x in fin_kws): return 'finance'
    # Health keywords
    health_kws = ['bmi','calorie','body-fat','pregnancy','due-date','ovulation','heart-rate',
                  'blood-pressure','sleep','water','bmr','tdee','macro','protein','carbs','fat',
                  'cholesterol','glucose','diabetes','bmi','whr','waist','hip','ideal-weight',
                  'bmr','tdee','fitness','workout','exercise','run','pace','vo2','hrv',
                  'smoking','alcohol','pregnancy','fertility','due-date','contraction','fetal',
                  'vaccine','dosage','medical','health','bp','ecg','blood-sugar','insulin']
    if any(x in n for x in health_kws): return 'health'
    # Engineering/Science keywords
    eng_kws = ['resistor','ohm','voltage','circuit','physics','chemistry','element','periodic',
               'ohms-law','force','newton','joule','watt','henry','farad','coulomb','ampere',
               'volt','hertz','pascal','weber','tesla','inductance','capacitance','impedance',
               'rf','antenna','gear','bearing','shaft','beam','column','stress','strain',
               'moment','inertia','torque','friction','velocity','acceleration','projectile',
               'kinematic','thermo','entropy','enthalpy','molar','avogadro','ideal-gas',
               'ph','molarity','molality','titration','half-life','decay','isotope']
    if any(x in n for x in eng_kws): return 'science'
    # Education
    edu_kws = ['quiz','flashcard','spelling','grammar','vocab','multiplication','division',
               'fraction','percent','algebra','geometry','chem','bio','physics','history',
               'geography','language','learn','study','exam','test-prep','homework']
    if cat == 'game' and any(x in n for x in ('quiz','math-quiz','typing-game','flag-quiz',
        'capital-quiz','country-quiz','trivia')): return 'edu'
    # Music/Art
    music_kws = ['chord','scale','bpm','metronome','tuner','music','note','rhythm','tempo',
                 'piano','guitar','chord-progression','circle-of-fifths','interval','transpose']
    if any(x in n for x in music_kws): return 'music'
    # Photo
    photo_kws = ['photo','camera','aperture','shutter','iso','exposure','depth-of-field',
                 'focal-length','bokeh','histogram','white-balance','resolution','megapixel',
                 'aspect-ratio','print-size']
    if any(x in n for x in photo_kws): return 'photo'
    # Legal
    legal_kws = ['nda','contract','nda','privacy-policy','terms-of-service','eula','copyright',
                 'trademark','patent','nda','liability','indemnification','governing-law',
                 'arbitration','jurisdiction','force-majeure','severability','waiver']
    if any(x in n for x in legal_kws): return 'legal'
    # Travel
    travel_kws = ['flight','hotel','baggage','visa','passport','customs','timezone','jet-lag',
                  'packing','itinerary','distance','fuel-cost','toll','currency-exchange',
                  'tip-calculator','luggage','airport','train','bus','transit','mileage']
    if any(x in n for x in travel_kws): return 'travel'
    # Marketing
    mkt_kws = ['seo','keyword','adwords','meta-tag','headline','cta','landing-page',
               'conversion-rate','roi','cpc','cpa','ctr','impression','reach','engagement',
               'hashtag','slogan','tagline']
    if any(x in n for x in mkt_kws): return 'marketing'
    # Business/Office
    biz_kws = ['invoice','business','resume','meeting','pdf','ppt','excel','roi',
               'business-name','tagline','slogan','motto','product-name','brand-name',
               'app-name','letterhead','proposal','contract','invoice','receipt']
    if any(x in n for x in biz_kws): return 'biz'
    # Life/daily
    life_kws = ['cooking','shoe-size','ring-size','clothing-size','bra-size','age-calculator',
                'zodiac','birthday','countdown','countdown-timer','event-countdown','workday',
                'date-','calendar','world-clock','timezone','cooking-converter','horoscope',
                'astrology','chinese-zodiac','bazi','fengshui','lucky','wedding','anniversary']
    if any(x in n for x in life_kws): return 'life'
    # Games -> fun
    if cat == 'game': return 'fun'
    # Math stats -> science
    sci_math = ['calculator','fraction','quadratic','prime','fibonacci','pi','gcd','lcm',
                'matrix','vector','trigono','log-','exp-','power-calc','root-calc','nth-root',
                'factorial','permutation','combination','probability','statistics',
                'standard-deviation','variance','mean','median','mode','range','quartile',
                'percentile','z-score','t-score','correlation','regression','binomial',
                'normal-distribution','poisson','exponential','uniform','hypergeometric',
                'chi-square','anova','confidence-interval','sample-size','margin-of-error',
                'p-value','hypothesis-test','effect-size','statistical-power','bayes-theorem']
    if cat == 'math' and any(x in n for x in sci_math): return 'science'
    # Text/writing -> biz
    if cat == 'text' and any(x in n for x in ('markdown','word-counter','text-case','fancy-text',
        'lorem','comment-generator','lorem-ipsum')): return 'biz'
    # Default by cat
    cat_to_ind = {
        'convert': 'life', 'generate': 'it', 'reference': 'it', 'validator': 'finance',
        'math': 'science', 'text': 'biz',
    }
    return cat_to_ind.get(cat, 'it')

def extract_meta(content, key):
    m = re.search(r'<meta\s+name=["\']' + re.escape(key) + r'["\']\s+content=["\']([^"\']+)["\']', content, re.I)
    return m.group(1).strip() if m else None

def strip_code_blocks_for_meta(html):
    """元数据抽取前剥离 script/style，避免把 JS 字符串或 JSON-LD 示例里的 <h1> 当成页面标题。"""
    html = re.sub(r'<script\b[^>]*>[\s\S]*?</script>', '', html, flags=re.I)
    html = re.sub(r'<style\b[^>]*>[\s\S]*?</style>', '', html, flags=re.I)
    return html


def parse_toolbox_meta(content):
    meta = extract_meta(content, 'toolbox')
    if not meta:
        return {}
    result = {}
    for part in meta.split(','):
        if '=' in part:
            k, v = part.split('=', 1)
            result[k.strip()] = v.strip()
    return result


_SHARED_SCRIPTS = None
SHARED_SCRIPT_MIN_FILES = 20   # 出现在 >=20 个页面的脚本块视为公共样板，不计入工具自身逻辑


def _shared_script_hashes(filepath):
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except Exception:
        return ()
    if 'TOOLBOX-REDIRECT' in content:
        return ()
    return {
        hashlib.md5(block.encode('utf-8')).hexdigest()
        for block in re.findall(r'<script>(.*?)</script>', content, re.S)
    }

def build_shared_script_index():
    """扫描全部工具页，统计脚本块出现频次，识别公共样板代码。

    站内存在若干注入型公共脚本（主题引导、SW 注册、tool-intro 折叠、
    通用双输入模板引擎等）。若把它们计入代码量，几乎所有工具都会被判为
    高质量，分级就失去意义。这里按内容哈希统计频次自动识别，
    未来新增样板脚本也无需改代码。
    """
    global _SHARED_SCRIPTS
    if _SHARED_SCRIPTS is not None:
        return _SHARED_SCRIPTS
    page_files = []
    for root, dirs, files in os.walk(TOOLS_DIR):
        for fn in files:
            if not fn.endswith('.html'):
                continue
            page_files.append(os.path.join(root, fn))

    workers = _configured_build_workers(len(page_files))
    with ThreadPoolExecutor(max_workers=workers) as executor:
        page_hashes = executor.map(_shared_script_hashes, page_files)

        freq = {}
        for seen in page_hashes:
            for h in seen:
                freq[h] = freq.get(h, 0) + 1
    _SHARED_SCRIPTS = {h for h, n in freq.items() if n >= SHARED_SCRIPT_MIN_FILES}
    return _SHARED_SCRIPTS


# 判定「真实公式说明面板」所需的最小可见正文字数（剥标签 / 图标 / 空白后）
FORMULA_BOX_MIN_TEXT = 20

_DIV_TOKEN = re.compile(r'<div\b|</div>', re.I)
# 图标区 + 空白 + 零宽字符：都不算「实质正文」
_ICON_WS = re.compile(r'[\s\u2300-\u23FF\u2600-\u27BF\U0001F000-\U0001FAFF\ufeff\u200b]')


def formula_box_text_len(content):
    """统计页面内所有 formula-box 块剥离标签 / 图标 / 空白后的可见正文总字数。

    背景（2026-09-16 实测）：原先 classify_quality 用 `'formula-box' in content` 作为
    A 级「有公式说明面板」的判据，但全站有 2817 页仅靠这一条就判 A，其中相当比例的
    formula-box 是**空壳**——只有 `<div class="formula-title">📐 工作原理与说明</div>`
    标题、正文为空（如 tools/accounting/analysis-46.html，own_len=0、inputs=1 仍判 A）。
    这里改为读取块内真实正文长度，空壳 / 占位 formula-box 自然被判为「无真实公式说明」，
    不能再把毫无自研逻辑的页面抬进 A 级。
    """
    total = 0
    idx = 0
    while True:
        i = content.find('formula-box', idx)
        if i == -1:
            break
        # 定位承载该 class 的开标签（'<div ... formula-box ... >'）
        open_i = content.rfind('<', 0, i)
        if open_i == -1:
            break
        gt = content.find('>', open_i)
        if gt == -1:
            break
        # 从 open_i 起按 div 嵌套计数找到配平的 </div>
        depth = 0
        pos = open_i
        end = -1
        while pos < len(content):
            m = _DIV_TOKEN.search(content, pos)
            if not m:
                break
            if m.group(0)[1] == '/':
                depth -= 1
                if depth == 0:
                    end = m.end()
                    break
            else:
                depth += 1
            pos = m.end()
        if end == -1:
            break
        inner = content[gt + 1:end]
        total += len(_ICON_WS.sub('', re.sub(r'<[^>]+>', '', inner)))
        idx = end
    return total


def classify_quality(content):
    """工具质量分级。

    A 专业级：有公式说明面板 / 图表可视化 / 大量自研计算逻辑
    B 标准级：具备完整可用的交互与计算能力（含通用模板计算器）
    C 轻量级：交互极简、以速查展示为主，属于待升级清单
    """
    shared = build_shared_script_index()
    inputs = len(re.findall(r'<(?:input|select|textarea)', content))
    own_len = 0
    for b in re.findall(r'<script>(.*?)</script>', content, re.S):
        if hashlib.md5(b.encode('utf-8')).hexdigest() not in shared:
            own_len += len(b)
    # `<script type="module">` 内联块同样是页面自研逻辑，须计入 own_len。
    # 背景（2026-10-12 实测）：tools/ai 下 5 个浏览器本地 AI 运行页
    # （ocr / image-classification / sentiment-analysis / speech-to-text /
    # text-summarization）的真实推理逻辑全部写在 module 脚本里
    # （Transformers.js pipeline 加载、进度回调、结果渲染、错误处理），
    # 而上面的正则只匹配无属性 <script>，导致这些页 own_len 被漏算、
    # 分级从 A 误降为 C/B（评级失真，非真实薄页）。module 块与普通内联块
    # 一样走 shared md5 去重，共享模板块不会凑数。
    for b in re.findall(r'<script type="module">(.*?)</script>', content, re.S):
        if hashlib.md5(b.encode('utf-8')).hexdigest() not in shared:
            own_len += len(b)
    # 外置的页面专属脚本（由 scripts/extract_inline_scripts.py 从内联块搬移到
    # js/tools/<name>.js）仍是本页自研逻辑，须计入 own_len；否则 HTML 瘦身会让
    # 这些页的 own_len 归零、质量分级从 A 误降为 B（2026-09-05 实测踩到）。
    # 这类文件与页面一一对应，不属于跨页共享模板，无需走 shared 去重。
    for _src in re.findall(r'<script src="(/js/tools/[^"]+\.js)"', content):
        _p = os.path.join(ROOT, _src.lstrip('/'))
        try:
            with open(_p, encoding='utf-8') as _f:
                own_len += len(_f.read())
        except OSError:
            pass
    # rich 必须是**真实信号**：
    #   · canvas / data-viz 本身就是真实的可视化产出，保留；
    #   · formula-box 必须含实质正文（>= FORMULA_BOX_MIN_TEXT 字），只写了个空标题的
    #     空壳面板不算——2026-09-16 实测大量占位页靠空壳 formula-box 拿到 A 级。
    rich = (('<canvas' in content) or ('data-viz' in content)
            or formula_box_text_len(content) >= FORMULA_BOX_MIN_TEXT)
    uses_template_engine = 'function getV0()' in content
    has_calc = 'function calc' in content
    has_intro = bool(re.search(r'<p style="font-size:13px;color:var\(--text-muted\);margin-bottom:\d+px;">', content))

    # rich 只是「专业形态」信号，仍须搭配自研代码量，避免单薄的占位页混进 A。
    # （原实现为 `rich or ...`，即只要有 formula-box 类名即判 A，失真正源于此。）
    if (rich and own_len >= 800) or own_len >= 6000 or (own_len >= 3000 and inputs >= 3):
        return 'A'
    if own_len >= 800 or inputs >= 3 or (uses_template_engine and inputs >= 2):
        return 'B'
    # 功能性计算器（有计算逻辑且有标准说明）即视为标准级，不应归为轻量级待升级
    if has_calc and has_intro:
        return 'B'
    return 'C'

def get_tool_info(filepath):
    """Get tool info from HTML file. Returns dict or None."""
    # Get relative path from tools/ directory
    rel_path = os.path.relpath(filepath, TOOLS_DIR).replace(os.sep, '/')
    fname = os.path.basename(filepath)
    name_base = fname.replace('.html', '')
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
    except:
        return None

    # Skip redirect stubs (generated by rename script to preserve old URLs)
    if 'TOOLBOX-REDIRECT' in content:
        return None

    tb_meta = parse_toolbox_meta(content)

    # Title：优先页面内 <h1>（纯工具名，稳定、不被 SEO 标题修饰污染——<title> 会被
    # 构建期加功能修饰，若从 <title> 取 name 会导致修饰嵌套），其次 toolbox meta 的
    # name=，最后 <title>（兜底并幂等剥离 SEO 修饰）。
    meta_content = strip_code_blocks_for_meta(content)
    h1_m = re.search(r'<h1[^>]*>([\s\S]*?)</h1>', meta_content)
    h1_title = re.sub(r'<[^>]+>', '', h1_m.group(1)).strip() if h1_m else ''
    h1_title = re.sub(r'^[\U0001F000-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\u2190-\u21FF]+\s*', '', h1_title).strip()
    title_m = re.search(r'<title>(.+?)\s*-\s*ToolBox\s*</title>', content)
    if not title_m:
        title_m = re.search(r'<title>([^<]+)</title>', content)
    title = _strip_seo_extra(tb_meta.get('name') or h1_title or (title_m.group(1).strip() if title_m else name_base))

    # Description from h2 or meta
    desc_m = re.search(r'<h2[^>]*>(.+?)</h2>', content, re.S)
    raw_desc = desc_m.group(1).strip() if desc_m else title
    raw_desc = re.sub(r'<[^>]+>', '', raw_desc)
    raw_desc = re.sub(r'^[\U0001F000-\U0001FAFF\u2600-\u27BF💰💪⚙️🏠📊🧪🎯📋📐🌈🎵📷🔬⚖️❤️📖💼💻✈️📢]+\s*', '', raw_desc).strip()
    desc = tb_meta.get('desc', raw_desc)
    if len(desc) > 60:
        desc = desc[:60] + '...'

    # Category
    cat = tb_meta.get('cat') or CAT_MAP.get(name_base)
    if not cat:
        if 'cipher' in name_base or 'encode' in name_base or 'escape' in name_base:
            cat = 'encode'
        elif '-calculator' in name_base or name_base.endswith('-calculator'):
            cat = 'math'
        elif 'validator' in name_base or 'luhn' in name_base:
            cat = 'validator'
        elif 'cheatsheet' in name_base or 'lookup' in name_base:
            cat = 'reference'
        elif 'qr' in name_base or 'barcode' in name_base or 'generator' in name_base:
            cat = 'generate'
        elif 'converter' in name_base:
            cat = 'convert'
        else:
            cat = 'dev'

    # Industry
    industry = tb_meta.get('industry') or INDUSTRY_MAP.get(name_base) or assign_industry(name_base, cat)

    # Icon and color from category
    cat_def = CAT_DEFS.get(cat, (INDUSTRY_DEFS.get(industry, ('🛠️', industry))[0], '#f5f5f5', cat))
    icon, bg, _ = cat_def

    # 图标决策（2026-09-12）：不再把 meta icon 当作「人工专属」保留。
    # 早期生成器把行业 emoji / 🔧 写进每个工具 meta——含 Task#1 修正前的旧行业 emoji
    # （如 blasting 旧 💣 已被改为 💥），它们与「当前行业图标」不等，会被误判为人工专属而保留，
    # 导致整个行业图标清一色。此处一律视为占位，交给 assign_tool_icons() 按工具名语义推导 +
    # 行业内部均衡去重（根治「清一色」与「图标不合适」两类问题）。
    # meta 图标在 process_tool_pages 阶段被规范化写成语义图标，作为下一轮构建输入（幂等）。
    meta_icon = (tb_meta.get('icon') or '').strip()
    if 'bg' in tb_meta:
        bg = tb_meta['bg']

    # URL: relative from root (tools/industry/file.html)
    url = 'tools/' + rel_path.replace(os.sep, '/')

    return {
        'name': title,
        'cat': cat,
        'industry': industry,
        'icon': icon,   # 初始值=cat 默认；assign_tool_icons 会用语义候选覆盖（keep 已废弃）
        '_meta_icon': meta_icon,
        '_icon_keep': None,
        '_icon_cands': tool_icon_candidates(title, name_base, cat, industry),
        'bg': bg,
        'url': url,
        'desc': desc,
        'file': fname,
        'path': rel_path,
        'quality': classify_quality(content),
    }

def generate_tools_js(tools):
    lines = ['const tools = [']
    for i, t in enumerate(tools):
        name = t['name'].replace("'", "\\'").replace('\n', ' ').strip()
        desc = t['desc'].replace("'", "\\'").replace('\n', ' ').strip()
        icon = t['icon']
        bg = t['bg']
        line = "  {name:'%s',cat:'%s',industry:'%s',icon:'%s',bg:'%s',url:'%s',desc:'%s'}" % (
            name, t['cat'], t['industry'], icon, bg, t['url'], desc
        )
        if i < len(tools) - 1:
            line += ','
        lines.append(line)
    lines.append('];');
    return '\n'.join(lines)

# ============================================================
# B5-01 Search alias / pinyin / synonym dictionary
# ============================================================
# Chinese tool-term -> English synonyms. Used to enrich the search index so
# that "二维码" also matches "qrcode", "计算器" matches "calculator", etc.
# Pinyin search is covered by the filename slug (B1-05 renamed tools to
# pinyin/English slugs), which we also add as an alias.
ZH_EN_SYNONYMS = {
    '计算器': 'calculator', '计算': 'calculate calc', '换算': 'convert conversion',
    '转换': 'convert converter', '生成': 'generate generator', '生成器': 'generator',
    '校验': 'validate validator check', '验证': 'verify validator', '检查': 'check checker',
    '加密': 'encrypt encryption', '解密': 'decrypt decryption', '编码': 'encode encoder',
    '解码': 'decode decoder', '二维码': 'qrcode qr', '条形码': 'barcode',
    '时间戳': 'timestamp', '哈希': 'hash hashing', '随机': 'random', '密码': 'password',
    '颜色': 'color colour', '单位': 'unit', '日期': 'date', '时间': 'time',
    '图片': 'image', '图像': 'image', '文本': 'text', '字符串': 'string',
    '字数': 'word count', '大小写': 'case', '正则': 'regex regular expression',
    '域名': 'domain', '网址': 'url', '邮件': 'email', '邮箱': 'email',
    '金额': 'money amount', '利率': 'interest rate', '利息': 'interest',
    '贷款': 'loan', '房贷': 'mortgage', '复利': 'compound interest',
    '税率': 'tax rate', '发票': 'invoice', '汇率': 'exchange rate',
    '货币': 'currency', '进制': 'base radix', '字节': 'byte', '文件': 'file',
    '压缩': 'compress compression', '格式化': 'format formatter', '解析': 'parse parser',
    '端口': 'port', '密钥': 'key', '签名': 'signature', '证书': 'certificate',
    '字体': 'font', '音频': 'audio', '视频': 'video', '长度': 'length',
    '重量': 'weight', '面积': 'area', '体积': 'volume', '温度': 'temperature',
    '速度': 'speed', '距离': 'distance', '角度': 'angle', '百分比': 'percentage percent',
    '比例': 'ratio', '分数': 'fraction', '指数': 'exponent', '对数': 'logarithm log',
    '矩阵': 'matrix', '向量': 'vector', '统计': 'statistics stat', '概率': 'probability',
    '平均值': 'average mean', '中位数': 'median', '标准差': 'standard deviation',
    '方差': 'variance', '积分': 'integral', '微分': 'derivative', '方程': 'equation',
    '营养': 'nutrition', '卡路里': 'calorie', '密码强度': 'password strength',
    'Markdown': 'markdown', '取色': 'color picker', '调色': 'color palette',
    'Base64': 'base64', '体脂': 'body fat', '健康': 'health',
}

CAT_EN = {
    'text': 'text', 'encode': 'encode', 'convert': 'convert', 'generate': 'generator',
    'dev': 'developer dev', 'design': 'design', 'image': 'image', 'math': 'math',
    'calculator': 'calculator', 'validator': 'validator', 'reference': 'reference',
    'game': 'game', 'finance': 'finance', 'health': 'health', 'engineer': 'engineering',
    'life': 'life', 'edu': 'education', 'legal': 'legal', 'music': 'music',
    'photo': 'photo', 'travel': 'travel', 'marketing': 'marketing',
}

def build_search_aliases(tool):
    """Build the search alias list for a tool (pinyin slug + English synonyms)."""
    al = set()
    slug = (tool.get('file') or '').replace('.html', '')
    if slug:
        al.add(slug)
        for tok in slug.split('-'):
            if len(tok) >= 2:
                al.add(tok)
    title = tool.get('name') or ''
    for zh, en in ZH_EN_SYNONYMS.items():
        if zh and zh in title:
            for w in en.split():
                if w:
                    al.add(w)
    cat_en = CAT_EN.get(tool.get('cat', ''))
    if cat_en:
        al.add(cat_en)
    ind = tool.get('industry', '')
    if ind:
        al.add(ind)
    al.discard('')
    return sorted(al)


# Self-contained pinyin map (no runtime pypinyin dependency). Generated by
# scripts/_extract_pinyin.py from all tool titles.
PINYIN_MAP = {}
_MAP_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scripts', '_pinyin_map.json')
try:
    with open(_MAP_PATH, 'r', encoding='utf-8') as _f:
        PINYIN_MAP = json.load(_f)
except Exception:
    PINYIN_MAP = {}

def title_pinyin(name):
    """Continuous pinyin (no tone) of a Chinese title, e.g. 二维码->erweima."""
    if not name:
        return ''
    return ''.join(PINYIN_MAP.get(ch, '') for ch in name).lower()


def title_pinyin_initials(name):
    """Pinyin initials of a Chinese title, e.g. 计算器->jsq (non-CJK kept as-is)."""
    if not name:
        return ''
    out = []
    for ch in name:
        py = PINYIN_MAP.get(ch, '')
        if py:
            out.append(py[0])
        else:
            out.append(ch.lower())
    return ''.join(out)


# 中文描述字段 d 的统一取源（治本）：运行时渲染器按 t.d(中文) || t.desc(英文) 取描述，
# 但此前 tools.json / industry-*.json 缺 d 字段，导致 SPA 行业网格在中文模式回退英文 desc。
# 此处补上 d，优先级与 tools.json（合并后的搜索单一数据源）保持一致：
#   i18n zh-CN.desc > zh-CN.intro > 工具自带 desc > 中文名；全无中文才回退英文原名。
_zh_desc_i18n_cache = {}
def _load_zh_desc_i18n(ind):
    if ind not in _zh_desc_i18n_cache:
        fp = os.path.join(ROOT, 'i18n', 'tools', ind + '.json')
        try:
            _zh_desc_i18n_cache[ind] = json.load(open(fp, encoding='utf-8')) if os.path.isfile(fp) else {}
        except Exception:
            _zh_desc_i18n_cache[ind] = {}
    return _zh_desc_i18n_cache[ind]

_DEEP_DIVE_DESC = None


def _deep_dive_desc():
    """延迟加载深度解析数据，供 compute_zh_desc 补足短描述（与 fix_tool_pages_seo 的局部 DEEP_DIVE 解耦）。"""
    global _DEEP_DIVE_DESC
    if _DEEP_DIVE_DESC is None:
        try:
            _DEEP_DIVE_DESC = json.load(open(os.path.join(ROOT, 'i18n', 'tools', 'content_deepdive.json'), encoding='utf-8'))
        except Exception:
            _DEEP_DIVE_DESC = {}
    return _DEEP_DIVE_DESC


def compute_zh_desc(t):
    """中文描述（写入 tools.json 的 d，供搜索/首页/导航消费）。

    注意：历史上这里只判「含中文」就返回，而 i18n 的 zh-CN.desc 往往就是标题本身
    （如「矩阵转置」），导致描述退化成名称。现统一走 TDS.zh_desc()，
    按 强desc → intro → 页面meta → 中文名 的优先级取真实描述。
    """
    d = TDS.zh_desc(t, max_len=80)
    # 短描述（<25 字）多为「名称 + 功能短语」，搜索卡片信息量不足。
    # 从该工具自己的深度解析 scenarios 取一条非公式、含中文的真实使用场景补足，
    # 不拼全站通用尾巴，避免 269 页描述同质化。
    if len(d) < 25:
        slug = t.get('path', '').replace('tools/', '').rsplit('.html', 1)[0]
        dd = _deep_dive_desc().get(slug) or {}
        cands = []
        for sc in (dd.get('scenarios') or []):
            sc = re.sub(r'<[^>]+>', '', str(sc)).strip()
            sc = re.sub(r'\s+', ' ', sc).rstrip('。；;')
            if 8 <= len(sc) <= 50 and re.search(r'[\u4e00-\u9fff]', sc) \
                    and '=' not in sc and '＝' not in sc and sc not in d:
                cands.append(sc)
        if cands:
            extra = max(cands, key=len)
            d = TDS.clip(d.rstrip('。；;') + '；' + extra, 80)
    # 仍不足 20 字（多为无深度解析场景的公式型工具）：回退到页面 meta 描述，
    # 去掉「X 是一款免费的在线 Y 工具，」模板前缀，保留真实输入/输出/用途说明。
    if len(d) < 20:
        md = TDS.meta_desc(t.get('path', ''))
        md = re.sub(r'^[^，]{1,80}?是一款免费的在线[^，]{1,30}工具，', '', md).strip()
        if len(md) >= 20 and re.search(r'[\u4e00-\u9fff]', md) and not md.startswith('本页收录'):
            d = TDS.clip(md, 80)
    return d


def generate_split_jsons(tools):
    """Generate per-industry JSON files and lightweight search index."""
    json_dir = os.path.dirname(TOOLS_JSON_FILE)
    os.makedirs(json_dir, exist_ok=True)

    # Per-industry JSON files
    industries = {}
    for t in tools:
        ind = t.get('industry', 'it')
        if ind not in industries:
            industries[ind] = []
        industries[ind].append(t)

    for ind, items in industries.items():
        for t in items:
            # 注意：t['en'] 已由主循环（main 中 for t in tools 统一赋值）设好，
            # 此处不可再无条件 translate_name 覆盖——translate_name 对未收录词会
            # 回退返回中文名，既污染「英文名称」字段，又会让下方 TDS.en_desc 误把
            # 中文名当英文前缀削掉，造成分类页与 tools.json 的 en/ed 双不一致。
            if 'en' not in t:
                t['en'] = translate_name(t.get('name', ''))
            # 先应用英文名称覆盖（与主循环顺序一致），确保 en_desc 用可靠英文名削前缀
            apply_en_override(t)
            t['ed'] = TDS.en_desc(t, max_len=60)   # 与 tools.json / 导航共用单一权威英文描述
            t['d'] = compute_zh_desc(t)   # 治本：补中文 d，消除 SPA 网格中文模式英文描述泄漏
        items = sorted(items, key=hot_sort_key)   # 行业内工具按热度降序（驱动运行时分类页/导航）
        path = os.path.join(json_dir, 'industry-%s.json' % ind)
        with open(path, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(items, f, ensure_ascii=False, indent=2)
        size_kb = os.path.getsize(path) / 1024
        print('  %-12s %3d tools  %5.1fKB' % (ind, len(items), size_kb))

    # 清理孤儿 industry json：优先物理删除；若环境不允许删除（如受限沙箱），
    # 回退为清空为 []，避免重建失败。两条路径都保证已下架行业的工具不再残留在
    # 懒加载索引里。（2026-09-29：此前只清空不删除，导致 7 个空壳长期滞留。）
    active_files = {'industry-%s.json' % ind for ind in industries}
    for filename in glob.glob(os.path.join(json_dir, 'industry-*.json')):
        base = os.path.basename(filename)
        # industry-groups.json 是 2 级分组导航产物，不在这里清理
        if base == 'industry-groups.json' or base in active_files:
            continue
        try:
            os.remove(filename)
            print('  removed orphan %s' % base)
        except OSError:
            with open(filename, 'w', encoding='utf-8', newline='\n') as f:
                json.dump([], f)
            print('  cleared orphan %s' % base)
    

# 全站 lastmod 映射（{url: 'YYYY-MM-DD'}），由 main() 在构建时填充为模块全局，
# _lastmod_for() 直接读取，避免逐处传参。数据持久化于仓库根 sitemap_lastmod.json。
_LASTMOD_MAP = {}


def _lastmod_map_path():
    return os.path.join(ROOT, 'sitemap_lastmod.json')


def load_lastmod_map():
    """读取持久化的 lastmod 映射；文件不存在/损坏返回 {}。"""
    p = _lastmod_map_path()
    if os.path.isfile(p):
        try:
            import json
            with open(p, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception:
            return {}
    return {}


def save_lastmod_map(m):
    """原子写回 lastmod 映射（先写 .tmp 再 os.replace）。"""
    import json
    p = _lastmod_map_path()
    tmp = p + '.tmp'
    with open(tmp, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(m, f, ensure_ascii=False, indent=0, sort_keys=True)
    os.replace(tmp, p)


def _canon_sitemap_url(url):
    """把 zh-TW 静态变体 URL 归一到 zh-CN 基准 URL。

    繁体页 zh-tw/<path> 与简体页同源、同批构建，lastmod 必须与 zh-CN 一致；
    映射表键域只有 zh-CN 形式，故查表前先剥掉 /zh-tw 前缀。
    """
    return re.sub(r'^https://chenguangwu\.github\.io/zh-tw(?=/|$)',
                  'https://chenguangwu.github.io', url)


def _local_file_for(url):
    """sitemap URL -> 本地源文件绝对路径；无法映射返回 None。"""
    try:
        from urllib.parse import urlparse
        p = urlparse(url).path
    except Exception:
        return None
    if not p or p.endswith('/'):
        p += 'index.html'
    return os.path.join(ROOT, p.lstrip('/'))


def _mtime_date(path):
    """源文件最后修改日期（YYYY-MM-DD）；路径无效/不存在返回 None。"""
    if not path:
        return None
    try:
        from datetime import datetime
        return datetime.fromtimestamp(os.path.getmtime(path)).strftime('%Y-%m-%d')
    except OSError:
        return None


def _is_ci_build():
    """CI（GitHub Actions）上 actions/checkout 会把所有文件 mtime 设为同一时刻，
    此时「文件修改时间」无信息量，必须沿用仓库内已提交的 lastmod 映射，
    保证线上产物与本地一致。
    """
    return os.environ.get('GITHUB_ACTIONS') == 'true' or os.environ.get('CI') == 'true'


def ensure_lastmod_map(all_urls, today):
    """构建/刷新全站 lastmod 映射（持久化 sitemap_lastmod.json）。

    取值来源 = 该 URL 对应源文件的文件系统 mtime：
    - 本地构建：逐 URL 取 mtime 刷新映射并原子写回（新增页自然带真实修改日）；
    - CI 构建：只读仓库里已提交的映射、不刷新（见 _is_ci_build 说明）。
    每轮都裁剪孤儿键（下架 / 改名 / 孤儿化的 URL），避免历史键无限累积。
    """
    lm = load_lastmod_map()
    if lm and _is_ci_build():
        return lm
    changed = False
    for u in all_urls:
        d = _mtime_date(_local_file_for(u)) or today
        if lm.get(u) != d:
            lm[u] = d
            changed = True
    # 裁剪孤儿键：仅保留本轮 all_urls 中的 URL（键域为 zh-CN 基准 URL）
    if all_urls:
        keep = set(all_urls)
        for u in [k for k in lm if k not in keep]:
            del lm[u]
            changed = True
    if changed:
        save_lastmod_map(lm)
    return lm


def _lastmod_for(url, today):
    """取该 URL 的 lastmod；zh-TW 变体与 zh-CN 同源同值。缺失则回退当天（兜底）。"""
    return _LASTMOD_MAP.get(_canon_sitemap_url(url), today)


def _site_last_updated():
    """站点级兜底日期：取已持久化 lastmod 映射的最大值，避免跨时区构建日漂移。"""
    vals = [v for v in _LASTMOD_MAP.values() if isinstance(v, str) and v]
    if vals:
        return max(vals)
    from datetime import datetime
    return datetime.now().strftime('%Y-%m-%d')


def generate_sitemap(tools, category_inds=None):
    today = _site_last_updated()
    lines = ['<?xml version="1.0" encoding="UTF-8"?>']
    lines.append('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
    lines.extend(_localized_url_blocks('https://chenguangwu.github.io/', today, 'daily', '1.0'))
    lines.extend(_localized_url_blocks('https://chenguangwu.github.io/sitemap.html', today, 'weekly', '0.9'))
    lines.extend(_localized_url_blocks('https://chenguangwu.github.io/search.html', today, 'weekly', '0.9'))
    # Category index pages
    if category_inds:
        for ind in sorted(category_inds):
            lines.extend(_localized_url_blocks('https://chenguangwu.github.io/tools/%s/index.html' % ind, today, 'weekly', '0.9'))
    # guides/ 指南页（自动扫描，避免重跑构建后丢失）
    # 若某指南存在同名 .en.html 英文版，则声明双向 hreflang（zh 文件 <-> en 文件）；
    # 否则沿用既有 ?lang=en 约定（与工具页一致），保持旧行为、最小 diff。
    guides_dir = os.path.join(ROOT, 'guides')
    if os.path.isdir(guides_dir):
        if os.path.isfile(os.path.join(guides_dir, 'index.html')):
            lines.extend(_localized_url_blocks('https://chenguangwu.github.io/guides/index.html', today, 'weekly', '0.9'))
        for fn in sorted(os.listdir(guides_dir)):
            if fn.endswith('.en.html'):
                continue  # 孤儿化：英文副本 .en.html 不进 sitemap（2026-09-21 老板指令，保留文件一个月后删）
            if fn.endswith('.html') and fn != 'index.html':
                # noindex 的重复指南（同一工具存在多份指南时）不进 sitemap
                try:
                    _head = open(os.path.join(guides_dir, fn), encoding='utf-8', errors='ignore').read(4096)
                except Exception:
                    _head = ''
                if re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', _head, re.I):
                    continue
                abs_url = 'https://chenguangwu.github.io/guides/%s' % fn
                lines.extend(_localized_url_blocks(abs_url, today, 'monthly', '0.8'))
    # games/ 独立游戏页（自动扫描，可索引页面纳入 sitemap；路径按 URL 编码）
    games_dir = os.path.join(ROOT, 'games')
    if os.path.isdir(games_dir):
        from urllib.parse import quote
        for fn in sorted(os.listdir(games_dir)):
            if not fn.endswith('.html'):
                continue
            try:
                _head = open(os.path.join(games_dir, fn), encoding='utf-8', errors='ignore').read(4096)
            except Exception:
                _head = ''
            if re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', _head, re.I):
                continue
            abs_url = 'https://chenguangwu.github.io/games/%s' % quote(fn)
            lines.extend(_localized_url_blocks(abs_url, today, 'monthly', '0.8'))
    # chains.html 工具链页（B3-05）
    if os.path.isfile(os.path.join(ROOT, 'chains.html')):
        lines.extend(_localized_url_blocks('https://chenguangwu.github.io/chains.html', today, 'weekly', '0.8'))
    # about.html 关于我们
    if os.path.isfile(os.path.join(ROOT, 'about.html')):
        lines.extend(_localized_url_blocks('https://chenguangwu.github.io/about.html', today, 'monthly', '0.7'))
    for t in tools:
        url = 'https://chenguangwu.github.io/' + t['url']
        lines.extend(_localized_url_blocks(url, today, 'monthly', '0.8'))
    lines.append('</urlset>')
    return '\n'.join(lines) + '\n'


def _url_block(url, today, freq, prio):
    return ('  <url>\n'
            '    <loc>%s</loc>\n'
            '    <lastmod>%s</lastmod>\n'
            '    <changefreq>%s</changefreq>\n'
            '    <priority>%s</priority>\n'
            '  </url>' % (url, _lastmod_for(url, today), freq, prio))


def _url_block_xhtml(url, today, freq, prio):
    """含多语言 xhtml:link 变体的 <url> 块。"""
    return ('  <url>\n'
            '    <loc>%s</loc>\n'
            '    <lastmod>%s</lastmod>\n'
            '    <changefreq>%s</changefreq>\n'
            '    <priority>%s</priority>\n'
            '%s\n'
            '  </url>' % (url, _lastmod_for(url, today), freq, prio, _xhtml_alternates(url)))


def _guide_alternates_xml(zh_url, en_url=None):
    """指南页 hreflang 变体 XML。

    en_url 给定时用「独立英文文件」互链（zh 文件 <-> en 文件，x-default 指向 zh）；
    为 None 时回退到既有 ?lang=en 约定（保持其他指南旧行为，最小 diff）。
    """
    if en_url:
        return ('    <xhtml:link rel="alternate" hreflang="zh-CN" href="%s"/>\n'
                '    <xhtml:link rel="alternate" hreflang="en-US" href="%s"/>\n'
                '    <xhtml:link rel="alternate" hreflang="x-default" href="%s"/>'
                ) % (zh_url, en_url, zh_url)
    return _xhtml_alternates(zh_url)


def _url_block_alts(url, today, freq, prio, alts_xml):
    """含指定多语言 xhtml:link 变体的 <url> 块（变体由调用方预生成）。"""
    return ('  <url>\n'
            '    <loc>%s</loc>\n'
            '    <lastmod>%s</lastmod>\n'
            '    <changefreq>%s</changefreq>\n'
            '    <priority>%s</priority>\n'
            '%s\n'
            '  </url>' % (url, _lastmod_for(url, today), freq, prio, alts_xml))


def generate_core_sitemap(today):
    """Root-level core URLs (home, html sitemap, search, guides) as a standalone sitemap."""
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
             'xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    lines.extend(_localized_url_blocks('https://chenguangwu.github.io/', today, 'daily', '1.0'))
    lines.extend(_localized_url_blocks('https://chenguangwu.github.io/sitemap.html', today, 'weekly', '0.9'))
    lines.extend(_localized_url_blocks('https://chenguangwu.github.io/search.html', today, 'weekly', '0.9'))
    if os.path.isfile(os.path.join(ROOT, 'about.html')):
        lines.extend(_localized_url_blocks('https://chenguangwu.github.io/about.html', today, 'monthly', '0.7'))
    # guides/ 目录下的指南页（自动扫描，避免重跑构建后丢失）
    guides_dir = os.path.join(ROOT, 'guides')
    if os.path.isdir(guides_dir):
        for fn in sorted(os.listdir(guides_dir)):
            if fn.endswith('.en.html'):
                continue  # 孤儿化：英文副本 .en.html 不进 sitemap（2026-09-21 老板指令，保留文件一个月后删）
            if fn.endswith('.html') and fn != 'index.html':
                lines.extend(_localized_url_blocks('https://chenguangwu.github.io/guides/%s' % fn,
                                                   today, 'monthly', '0.8'))
    lines.append('</urlset>')
    return '\n'.join(lines) + '\n'


def generate_industry_sitemap(ind, ind_tools, today):
    """Per-industry sitemap.xml placed under tools/<ind>/. Includes the category index page + all tools."""
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
             'xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    lines.extend(_localized_url_blocks('https://chenguangwu.github.io/tools/%s/index.html' % ind, today, 'weekly', '0.9'))
    for t in sorted(ind_tools, key=lambda x: x['name']):
        url = 'https://chenguangwu.github.io/' + t['url']
        lines.extend(_localized_url_blocks(url, today, 'monthly', '0.8'))
    lines.append('</urlset>')
    return '\n'.join(lines) + '\n'


def generate_sitemap_index(sub_urls, today):
    """Root sitemap.xml as a sitemap index referencing core + per-industry sub-sitemaps."""
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in sub_urls:
        lines.append('  <sitemap>')
        lines.append('    <loc>%s</loc>' % u)
        lines.append('    <lastmod>%s</lastmod>' % today)
        lines.append('  </sitemap>')
    lines.append('</sitemapindex>')
    return '\n'.join(lines) + '\n'


def generate_html_sitemap(tools):
    today = _site_last_updated()
    
    ind_tools = {}
    for t in tools:
        ind = t['industry']
        if ind not in ind_tools:
            ind_tools[ind] = []
        ind_tools[ind].append(t)
    # 分类聚合热度（分类自身按热度排序用）
    agg_hot = {ind: sum(t.get('hot', 0) for t in tl) for ind, tl in ind_tools.items()}
    
    ind_order = [
        'it','ai','data','engineering','electronics',
        'finance','biz','marketing','sales','startup',
        'design','image','video','music','writing',
        'life','health','travel','food','home',
        'edu','language','exam','history','literature',
        'legal','science','math','stats','medical',
        'fun','entertainment','sports',
        'chinese','yi','fengshui','fortune',
        'agriculture','construction','manufacturing','logistics',
        'energy','environment','automotive','beauty',
        'pet','parenting','gardening','mining',
        'textile','chemical','fishery','forestry','livestock',
    ]
    
    html = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="index,follow">
<title>站点地图 - ToolBox 免费在线工具集合</title>
<meta name="title-en" content="Sitemap - ToolBox Free Online Tools">
<meta name="description" content="ToolBox 在线工具站点地图：按 200+ 个行业分类浏览全部 5000+ 免费在线工具，支持搜索与繁体中文，快速定位需要的计算器与转换器。">
<meta name="desc-en" content="ToolBox sitemap: browse all 5000+ free online tools across 200+ industry categories. Search and Traditional Chinese supported — quickly locate the calculator or converter you need.">
<meta property="og:title" content="站点地图 - ToolBox 免费在线工具集合">
<meta property="og:description" content="ToolBox 在线工具站点地图：按 200+ 个行业分类浏览全部 5000+ 免费在线工具，支持搜索与繁体中文，快速定位需要的计算器与转换器。">
<meta property="og:type" content="website">
<meta property="og:url" content="https://chenguangwu.github.io/sitemap.html">
<meta property="og:site_name" content="ToolBox">
<meta property="og:image" content="https://chenguangwu.github.io/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="ToolBox - 5000+免费在线工具">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="站点地图 - ToolBox 免费在线工具集合">
<meta name="twitter:description" content="ToolBox 在线工具站点地图：按 200+ 个行业分类浏览全部 5000+ 免费在线工具，支持搜索与繁体中文，快速定位需要的计算器与转换器。">
<meta name="twitter:image" content="https://chenguangwu.github.io/og-image.png">
<meta name="twitter:image:alt" content="ToolBox - 5000+免费在线工具">
<link rel="canonical" href="https://chenguangwu.github.io/sitemap.html">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"CollectionPage","name":"站点地图 - ToolBox 免费在线工具集合","description":"ToolBox 在线工具站点地图：按 200+ 个行业分类浏览全部 5000+ 免费在线工具。","url":"https://chenguangwu.github.io/sitemap.html","inLanguage":"zh-CN","isPartOf":{"@type":"WebSite","name":"ToolBox","url":"https://chenguangwu.github.io/"}}</script>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/css/site-chrome.css">
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif; background: #FFFAF7; color: #1E1E2E; line-height: 1.6; padding: 20px; max-width: 1200px; margin: 0 auto; }
h1 { font-size: 2rem; margin-bottom: 10px; color: #FF6B35; }
h1 a { color: inherit; text-decoration: none; }
.subtitle { color: #6B7280; margin-bottom: 30px; }
h2 { font-size: 1.3rem; margin: 25px 0 15px; padding-bottom: 8px; border-bottom: 2px solid #FF6B35; color: #7C3AED; display: flex; align-items: center; gap: 8px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 10px; }
.tool-link { display: block; padding: 8px 12px; background: white; border-radius: 8px; text-decoration: none; color: #1E1E2E; border: 1px solid #E5E7EB; transition: all 0.2s; font-size: 14px; }
.tool-link:hover { background: #FFF5F0; border-color: #FF6B35; color: #FF6B35; transform: translateX(4px); }
.back { display: inline-block; margin-bottom: 20px; padding: 8px 16px; background: #FF6B35; color: white; text-decoration: none; border-radius: 8px; font-size: 14px; }
.back:hover { background: #E55A25; }
.count { font-size: 12px; color: #6B7280; font-weight: normal; margin-left: 8px; }
.footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; color: #9CA3AF; font-size: 12px; }
/* 中英双语：工具链接名称各含两层，由 html[lang] 切换显隐（与 css/common.css 的 .cat-tool 规则同构） */
html[lang="en-US"] .tool-link .t-zh{display:none !important;}
html:not([lang="en-US"]) .tool-link .t-en{display:none !important;}
</style>
<script>window.__tbq=window.__tbq||[];window.ToolBox=window.ToolBox||{};['initToolTheme','addToolStyles','showToast','toast','copyText','copyToClipboard','copyFromElement','downloadText','injectPrivacyBadge','toggleFavTool','addToRecentTool','toggleToolTheme','applyTheme'].forEach(function(k){if(typeof window.ToolBox[k]!=='function')window.ToolBox[k]=function(){window.__tbq.push([k,[].slice.call(arguments)]);};});(function(){var T=window.ToolBox;if(typeof T.escHtml!=='function')T.escHtml=function(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML;};if(typeof T.formatNumber!=='function')T.formatNumber=function(n,dec){if(typeof n!=='number'||isNaN(n))return String(n);dec=dec!=null?dec:0;return n.toLocaleString('zh-CN',{minimumFractionDigits:dec,maximumFractionDigits:dec});};if(typeof T.createTable!=='function')T.createTable=function(h,r){var x='<table><thead><tr>';h.forEach(function(t){x+='<th>'+T.escHtml(t)+'</th>';});x+='</tr></thead><tbody>';r.forEach(function(row){x+='<tr>';row.forEach(function(c){x+='<td>'+(c!=null?T.escHtml(String(c)):'')+'</td>';});x+='</tr>';});return x+'</tbody></table>';};if(typeof T.debounce!=='function')T.debounce=function(fn,ms){var t;return function(){var a=arguments,s=this;clearTimeout(t);t=setTimeout(function(){fn.apply(s,a);},ms);};};})();</script><!-- TOOLBOX-API-STUB -->
<script src="/js/i18n.js" defer></script>
<script src="/js/common.js" defer></script>
</head>
<body>
<main>
<a href="/" class="back" data-i18n="sitemap.back" data-i18n-fb="← 返回首页">← 返回首页</a>
<h1><a href="/">🧰 ToolBox</a></h1>
<p class="subtitle"><span data-i18n="sitemap.subtitle_a" data-i18n-fb="站点地图 · 共 ">站点地图 · 共 </span>%d<span data-i18n="sitemap.subtitle_b" data-i18n-fb=" 个免费在线工具 · 更新于 "> 个免费在线工具 · 更新于 </span>%s</p>
''' % (len(tools), today)
    
    for ind in sorted([i for i in ind_order if i in ind_tools], key=lambda i: -agg_hot.get(i, 0)):
        if ind not in ind_tools:
            continue
        tlist = ind_tools[ind]
        ind_def = INDUSTRY_DEFS.get(ind, ('🗂️', ind, ''))
        icon = ind_def[0]
        name = ind_def[1]
        html += f'<h2>{icon} <span data-i18n="ind_{ind}" data-i18n-fb="{name}">{name}</span><span class="count">({len(tlist)}<span data-i18n="sitemap.count_suffix" data-i18n-fb="个工具">个工具</span>)</span></h2>\n'
        html += '<div class="grid">\n'
        for t in sorted(tlist, key=hot_sort_key):
            html += f'  <a class="tool-link" href="/{t["url"]}"><span class="t-zh">{t["icon"]} {t["name"]}</span><span class="t-en">{t["icon"]} {t.get("en") or t["name"]}</span></a>\n'
        html += '</div>\n'
    
    for ind in sorted(ind_tools.keys(), key=lambda i: -agg_hot.get(i, 0)):
        if ind not in ind_order:
            tlist = ind_tools[ind]
            _def = INDUSTRY_DEFS.get(ind, ('🗂️', ind))
            html += f'<h2>{_def[0]} <span data-i18n="ind_{ind}" data-i18n-fb="{_def[1]}">{_def[1]}</span><span class="count">({len(tlist)}<span data-i18n="sitemap.count_suffix" data-i18n-fb="个工具">个工具</span>)</span></h2>\n'
            html += '<div class="grid">\n'
            for t in sorted(tlist, key=hot_sort_key):
                html += f'  <a class="tool-link" href="/{t["url"]}"><span class="t-zh">{t["icon"]} {t["name"]}</span><span class="t-en">{t["icon"]} {t.get("en") or t["name"]}</span></a>\n'
            html += '</div>\n'
    
    html += '''</main>
<div class="footer">
<p><a href="/sitemap.xml">XML Sitemap</a> · <a href="/" data-i18n="sitemap.back_home" data-i18n-fb="返回首页">返回首页</a></p>
<p data-i18n="sitemap.copyright" data-i18n-fb="© 2026 ToolBox - 免费在线工具集合">© 2026 ToolBox - 免费在线工具集合</p>
</div>
</body>
</html>'''
    # 模板里的 ToolBox 桩为硬编码旧版，统一走升级函数，与 TOOLBOX_API_STUB 常量保持同步
    html = inject_hreflang(html, 'https://chenguangwu.github.io/sitemap.html')
    return _upgrade_toolbox_api_stub(html)


def run_clarity_gate():
    """Run post-build check to ensure every public HTML page has /js/analytics.js."""
    checker = os.path.join(ROOT, 'scripts', 'check_clarity_refs.py')
    if not os.path.exists(checker):
        print('  skip: clarity checker not found')
        return
    proc = subprocess.run([sys.executable, checker], cwd=ROOT)
    if proc.returncode != 0:
        raise SystemExit(proc.returncode)


# ---------------------------------------------------------------------------
# Service Worker 版本戳同步
# ---------------------------------------------------------------------------
# 背景（2026-08-29）：sw.js 旧版缓存名为硬编码常量，发布后不变化，导致用户端
# CSS/JS/JSON 被永久钉死在首次安装的版本，必须无痕模式才能看到更新。
# 现改为「内容驱动版本戳」：sw.js 的 BUILD 常量由本函数按共享静态资源内容 hash
# 写入 —— 内容不变则戳不变（build 幂等），内容一变则缓存命名空间变化，
# 客户端 activate 时自动清理旧缓存，发布即生效。
SW_FILE = os.path.join(ROOT, 'sw.js')
SW_BUILD_RE = re.compile(r"^const BUILD = '[^']*';", re.M)


PHRASES_INDEX_FILE = 'phrases-index.json'


def sync_phrases_index():
    """生成 i18n/tools/phrases-index.json —— 列出真正有 phrases 数据的行业。

    背景：js/tool-i18n.js 运行时按需 fetch i18n/tools/<industry>-phrases.json，
    但全站仅部分行业生成过该数据（缺失行业会打到 404，虽被静默回退却是每页一次无谓请求）。
    前端改为先读本索引、只对清单内行业发请求 → 0 个 404；将来补生成 phrases 后，
    构建会自动把它纳入索引，无需再改前端。
    幂等：内容不变则不写盘（避免每次 build 产生无意义变更）。
    """
    i18n_dir = os.path.join(ROOT, 'i18n', 'tools')
    if not os.path.isdir(i18n_dir):
        return
    # common-phrases.json 是跨行业公共短语（全站加载一次），不是"行业"数据，须排除，
    # 否则索引里会多出一个名为 common 的伪行业。
    inds = sorted({
        fn[:-len('-phrases.json')]
        for fn in os.listdir(i18n_dir)
        if fn.endswith('-phrases.json') and fn != 'common-phrases.json'
    })
    text = json.dumps({'industries': inds, 'count': len(inds)},
                      ensure_ascii=False, indent=1) + '\n'
    out = os.path.join(i18n_dir, PHRASES_INDEX_FILE)
    try:
        with open(out, 'r', encoding='utf-8') as f:
            if f.read() == text:
                return  # 内容一致 → 不写盘，保持构建幂等
    except (IOError, OSError):
        pass
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)
    print('Generated %s (%d industries with phrase data)' % (PHRASES_INDEX_FILE, len(inds)))


def compute_sw_build():
    """按共享静态资源内容计算 SW 版本戳（纯内容驱动，保证构建幂等）。

    范围 = 会经 SW/CDN 缓存下发、且影响页面呈现的运行时资源：
    css/js 全量 + json 三个索引 + i18n 英文层字典 + SW 紧急开关。
    """
    h = hashlib.sha1()
    files = []
    for sub, exts in (('css', ('.css',)), ('js', ('.js',))):
        d = os.path.join(ROOT, sub)
        if os.path.isdir(d):
            for fn in sorted(os.listdir(d)):
                if fn.endswith(exts):
                    files.append(os.path.join(d, fn))
    kill_switch = os.path.join(ROOT, 'sw-kill.json')
    if os.path.isfile(kill_switch):
        files.append(kill_switch)
    jdir = os.path.join(ROOT, 'json')
    for name in ('tools.json', 'guides.json', 'channel.json',
                 'hot-tools.json', 'nav-groups.json', 'industry-groups.json'):
        p = os.path.join(jdir, name)
        if os.path.isfile(p):
            files.append(p)
    # 分类页懒加载的逐行业索引 /json/industry-<ind>.json（含 industry-groups.json）。
    if os.path.isdir(jdir):
        for fn in sorted(os.listdir(jdir)):
            if fn.startswith('industry-') and fn.endswith('.json'):
                p = os.path.join(jdir, fn)
                if os.path.isfile(p):
                    files.append(p)
    # 运行时 i18n 英文层（js/tool-i18n.js 第三层按需加载的 per-tool 字典与共享字典）：
    # 它不进页面 HTML，但同样受 SW/HTTP/CDN 缓存约束 —— 若不纳入版本戳，发布后 _swv 不变，
    # sw.js::busted() 生成的 URL 不变，CDN 会继续返回旧字典，客户端英文态停留在旧译文
    # （2026-09-28 EN 专项实测确认此盲区）。该子树纯人工维护、非构建产物，纳入安全。
    en_root = os.path.join(ROOT, 'i18n', 'tools', 'en')
    if os.path.isdir(en_root):
        for dirpath, dirnames, filenames in os.walk(en_root):
            dirnames.sort()
            for fn in sorted(filenames):
                if fn.endswith('.json'):
                    files.append(os.path.join(dirpath, fn))
    # 顶层的运行时共享字典：slug-en.json（相关工具卡片）、<行业>.json / -body.json /
    # *-phrases.json / common-phrases.json / phrases-index.json。它们由 js/tool-i18n.js
    # 运行时 fetch，不进入页面 HTML，但同样受 SW/CDN 缓存约束；漏纳入会导致字典更新后
    # _swv 不变、线上长期返回旧译文。下划线前缀的是构建期数据源（_en_override/_en_desc），跳过。
    i18n_root = os.path.join(ROOT, 'i18n', 'tools')
    if os.path.isdir(i18n_root):
        for fn in sorted(os.listdir(i18n_root)):
            if fn.endswith('.json') and not fn.startswith('_'):
                p = os.path.join(i18n_root, fn)
                if os.path.isfile(p):
                    files.append(p)
    # 指南英文层字典（js/guide-i18n.js 运行时按 slug fetch /i18n/guides/<slug>.json 与 _common.json）。
    guide_i18n_root = os.path.join(ROOT, 'i18n', 'guides')
    if os.path.isdir(guide_i18n_root):
        for dirpath, dirnames, filenames in os.walk(guide_i18n_root):
            dirnames.sort()
            for fn in sorted(filenames):
                if fn.endswith('.json'):
                    files.append(os.path.join(dirpath, fn))
    # i18n 顶层语言包：js/i18n.js 运行时 fetch /i18n/locale-zh-TW.json，industry-en.json 供 EN 态行业名消费。
    i18n_top = os.path.join(ROOT, 'i18n')
    if os.path.isdir(i18n_top):
        for fn in sorted(os.listdir(i18n_top)):
            if fn.endswith('.json'):
                p = os.path.join(i18n_top, fn)
                if os.path.isfile(p):
                    files.append(p)
    for p in files:
        try:
            with open(p, 'rb') as f:
                rel = os.path.relpath(p, ROOT).replace(os.sep, '/')
                h.update(rel.encode('utf-8'))
                data = f.read()
            # 行尾归一（2026-12-19）：Windows 工作区里被脚本写成 CRLF 的文本文件，
            # 与 CI（LF 检出）按原始字节哈希会得到不同版本戳 → 本地 build 写出的
            # sw.js 推到 CI 后 gate_build_idempotent 必红（第 1017 批实案）。
            # 哈希前统一 CRLF→LF，使版本戳与工作区行尾无关（LF 文件字节不变）。
            # 路径同样归一为 POSIX 分隔符：os.path.relpath 在 Windows 返回 `css\x.css`、
            # 在 Linux/CI 返回 `css/x.css`，此前未归一导致 Windows 本地与 CI 版本戳恒不同
            # （第 1018 批 CI 仍红 sw.js 的根因）。
            h.update(data.replace(b'\r\n', b'\n'))
        except OSError:
            pass
    return h.hexdigest()[:10]


def sync_service_worker_build():
    """把版本戳写回 sw.js；无变化则不落盘（避免无谓 diff）。"""
    if not os.path.isfile(SW_FILE):
        return
    build = compute_sw_build()
    with open(SW_FILE, encoding='utf-8') as f:
        src = f.read()
    new_src, n = SW_BUILD_RE.subn("const BUILD = '%s';" % build, src, count=1)
    if n == 0:
        print('[sw] WARN: 未匹配到 BUILD 常量，跳过版本戳更新')
        return
    if new_src != src:
        with open(SW_FILE, 'w', encoding='utf-8', newline='\n') as f:
            f.write(new_src)
        print('[sw] 版本戳更新 -> %s（客户端旧缓存将在下次激活时清理）' % build)
    else:
        print('[sw] 版本戳未变化 -> %s' % build)


def _count_xml_urls(path):
    with open(path, encoding='utf-8') as f:
        return sum(1 for line in f if '<loc>' in line)


def _build_consistency_check(tools, category_inds):
    import glob

    # 工具页必须带 <meta name="toolbox">（AGENTS「新增工具强制约束」）。缺 meta 的页面
    # 会被 parse_toolbox_meta 当成空字典而**静默排除出索引**（tools.json 少一条、导航/站点
    # 地图也少一页），此前构建仍判绿。行业聚合页 tools/<行业>/index.html 与重定向存根豁免。
    missing_meta = []
    for root, _dirs, filenames in os.walk(TOOLS_DIR):
        for filename in filenames:
            if not filename.endswith('.html') or filename == 'index.html':
                continue
            fp = os.path.join(root, filename)
            try:
                with open(fp, encoding='utf-8', errors='ignore') as fh:
                    content = fh.read()
            except OSError:
                missing_meta.append(os.path.relpath(fp, ROOT))
                continue
            if 'TOOLBOX-REDIRECT' in content:
                continue
            if not re.search(r'<meta\s+name=["\']toolbox["\']', content, re.I):
                missing_meta.append(os.path.relpath(fp, ROOT))
    if missing_meta:
        print('Build consistency failed: %d 个工具页缺少 <meta name="toolbox">'
              % len(missing_meta))
        for rel in sorted(missing_meta)[:20]:
            print('  ' + rel)
        if len(missing_meta) > 20:
            print('  ...（共 %d 个）' % len(missing_meta))
        return False

    expected_tools = len(tools)
    with open(TOOLS_JSON_FILE, encoding='utf-8') as f:
        tools_payload = json.load(f)
    actual_tools = len(tools_payload) if isinstance(tools_payload, list) else 0
    if expected_tools != actual_tools:
        print('Build consistency failed: tools.json count mismatch')
        print('  expected=%d actual=%d' % (expected_tools, actual_tools))
        return False

    industry_total = 0
    for fp in sorted(glob.glob(os.path.join(ROOT, 'json', 'industry-*.json'))):
        base = os.path.basename(fp)
        if base == 'industry-groups.json':
            continue
        with open(fp, encoding='utf-8') as f:
            data = json.load(f)
        if not isinstance(data, list):
            print('Build consistency failed: industry file not list -> %s' % base)
            return False
        industry_total += len(data)

    if expected_tools != industry_total:
        print('Build consistency failed: industry json total mismatch')
        print('  expected=%d actual=%d' % (expected_tools, industry_total))
        return False

    guides_dir = os.path.join(ROOT, 'guides')
    guides_count = 0
    if os.path.isdir(guides_dir):
        # noindex 的重复指南与 .en.html 英文副本一样不进 sitemap，计数口径需与 generate_sitemap 一致
        for fn in sorted(os.listdir(guides_dir)):
            if not fn.endswith('.html') or fn == 'index.html' or fn.endswith('.en.html'):
                continue
            try:
                _head = open(os.path.join(guides_dir, fn), encoding='utf-8', errors='ignore').read(4096)
            except Exception:
                _head = ''
            if re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', _head, re.I):
                continue
            guides_count += 1
    games_count = 0
    games_dir = os.path.join(ROOT, 'games')
    if os.path.isdir(games_dir):
        for fn in sorted(os.listdir(games_dir)):
            if not fn.endswith('.html'):
                continue
            try:
                _head = open(os.path.join(games_dir, fn), encoding='utf-8', errors='ignore').read(4096)
            except Exception:
                _head = ''
            if re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', _head, re.I):
                continue
            games_count += 1
    has_guides_index = 1 if os.path.isfile(os.path.join(ROOT, 'guides', 'index.html')) else 0
    has_chains = 1 if os.path.isfile(os.path.join(ROOT, 'chains.html')) else 0
    has_about = 1 if os.path.isfile(os.path.join(ROOT, 'about.html')) else 0
    # 孤儿化(2026-09-21 老板指令): .en.html 英文副本不再进 sitemap，仅保留文件一个月后删
    expected_sitemap_urls = (
        (expected_tools + 3 + len(category_inds) + guides_count + has_guides_index + games_count + has_chains + has_about)
        * len(I18N_STATIC_LOCALES)
    )
    actual_sitemap_urls = _count_xml_urls(SITEMAP_FILE)
    if expected_sitemap_urls != actual_sitemap_urls:
        print('Build consistency failed: sitemap url count mismatch')
        print('  expected=%d actual=%d' % (expected_sitemap_urls, actual_sitemap_urls))
        print('  formula: static Chinese variants (standalone English guides orphaned, 2026-09-21)')
        return False

    return True


def generate_opencc_static_locales():
    """Generate zh-tw/ only after every source HTML/JSON artifact is final."""
    script = os.path.join(ROOT, 'scripts', 'gen_opencc_locales.mjs')
    print('\nGenerating static OpenCC locales:')
    try:
        subprocess.run(['node', script], cwd=ROOT, check=True)
        subprocess.run(['node', script, '--check'], cwd=ROOT, check=True)
    except FileNotFoundError:
        raise SystemExit('OpenCC locale build requires Node.js. Run npm ci before python3 _build.py.')
    except subprocess.CalledProcessError as exc:
        raise SystemExit('OpenCC locale build failed: %s' % exc)


def _clip_zh_desc(s, n):
    """按句读边界截断中文描述，避免停在半个词上（2026-11-14）。

    历史实现直接 `[:120]` / `[:150]` 硬切，实测 179 页 meta description 以
    「…打开浏览器即可」「…纯」这类残句结尾，搜索摘要不可读。
    优先在句末标点处收口，其次逗号/顿号/冒号；都找不到才硬切并补省略号。
    """
    s = (s or '').strip()
    if len(s) <= n:
        return s
    head = s[:n]
    for pat in (r'[。！？；]', r'[，、：]'):
        ends = [m.end() for m in re.finditer(pat, head)]
        if ends and ends[-1] >= max(20, n // 2):
            out = head[:ends[-1]].rstrip()
            if out.endswith('；'):
                out = out[:-1] + '。'
            elif out.endswith(('，', '、', '：')):
                out = out[:-1] + '。'
            return out
    return head.rstrip('，、：；,;: ') + '…'



def fix_short_tool_desc():
    """给仍 <70 字的工具页描述补足（2026-11-23）。

    主流程的补写只在单页生成时触发，仍有 60 页因模板/隐私尾句清洗回落到 60–69 字。
    在全部页面落盘后统一再扫一次，只补 meta/og/twitter/WebApplication 描述，
    不碰可见正文；幂等标志为「可按本页参数」。
    """
    tail_flag = '可按本页参数'
    tag_re = re.compile(r'(<meta\s+name="description"\s+content=")([^"]*)(")')
    fixed = 0
    for path in sorted(glob.glob(os.path.join(ROOT, 'tools', '**', '*.html'), recursive=True)):
        if path.endswith('index.html'):
            continue
        src = open(path, encoding='utf-8', errors='ignore').read()
        if 'TOOLBOX-REDIRECT' in src:
            continue
        m = tag_re.search(src)
        if not m:
            continue
        cur = m.group(2)
        if len(cur) >= 70 or tail_flag in cur:
            continue
        cur = cur.replace('支持参数自定义、即时计算与结果解读。','').rstrip('。')
        mh = re.search(r'<h1[^>]*>(.*?)</h1>', strip_code_blocks_for_meta(src), re.S)
        nm = re.sub(r'<[^>]+>', '', mh.group(1)).strip() if mh else os.path.splitext(os.path.basename(path))[0]
        tail = '。可按本页参数完成「' + (nm or '本工具') + '」的快速估算与结果核对。'
        newv = cur.rstrip('。') + tail
        src = src.replace(m.group(0), m.group(1) + newv + m.group(3), 1)
        for attr in ('property="og:description"', 'name="twitter:description"'):
            src = re.sub(
                r'(<meta\s+%s\s+content=")([^"]*)(")' % attr,
                lambda mm, v=newv: mm.group(1) + v + mm.group(3), src, count=1)
        src = re.sub(r'("description":")([^"]*)(")',
                     lambda mm, v=newv: mm.group(1) + v + mm.group(3), src, count=1)
        open(path, 'w', encoding='utf-8', newline='\n').write(src)
        fixed += 1
    print('tool desc 补足: %d 页' % fixed)


def fix_zh_tw_short_desc():
    """繁简转换会让个别页 description 字符数跌破 Ahrefs 的 70 阈值
    （如「字符串→字串」少 1 字），中文页达标而繁体页仍报 too short。
    对 zh-tw/ 下 desc<70 的页追加繁体价值尾句，并同步 og/twitter/JSON-LD。
    幂等：已含尾句标志或已达标则跳过。
    """
    zt = os.path.join(ROOT, 'zh-tw')
    if not os.path.isdir(zt):
        return
    tail_flag = '適合日常快速計算與核對'
    tail = '。適合日常快速計算與核對，結果可一鍵複製，免費線上使用。'
    tag_re = re.compile(r'(<meta\s+name="description"\s+content=")([^"]*)(")')
    fixed = 0
    for dp, dn, fn in os.walk(zt):
        for f in fn:
            if not f.endswith('.html'):
                continue
            path = os.path.join(dp, f)
            with open(path, encoding='utf-8') as fh:
                html = fh.read()
            if 'TOOLBOX-REDIRECT' in html:
                continue
            m = tag_re.search(html)
            if not m:
                continue
            cur = m.group(2)
            if len(cur) >= 70 or tail_flag in cur:
                continue
            newv = cur.rstrip('。') + tail
            html = html.replace(m.group(0), m.group(1) + newv + m.group(3), 1)
            for attr in ('property="og:description"', 'name="twitter:description"'):
                html = re.sub(
                    r'(<meta\s+%s\s+content=")([^"]*)(")' % attr,
                    lambda mm, v=newv: mm.group(1) + v + mm.group(3), html, count=1)
            html = re.sub(r'("description":")([^"]*)(")',
                          lambda mm, v=newv: mm.group(1) + v + mm.group(3), html, count=1)
            with open(path, 'w', encoding='utf-8', newline='\n') as fh:
                fh.write(html)
            fixed += 1
    print('zh-tw desc 补足: %d 页' % fixed)


_GUIDE_BOIL_TAIL = ('本指南整理核心功能、适用场景、使用步骤与常见问题，'
                    '纯前端免费在线使用，数据不上传。')
# 2026-11-24：另一条 325 页共用的通用尾句，和 _GUIDE_BOIL_TAIL 同等处理。
# 它不属于页面专属信息，保留会在搜索结果与社交摘要中形成大规模重复。
_GUIDE_AUX_BOIL_TAIL = '页面提供详细操作步骤、参数说明与常见问题解答，可直接对照使用。'
_GUIDE_BOIL_TAILS = (_GUIDE_BOIL_TAIL, _GUIDE_AUX_BOIL_TAIL)
_GUIDE_GENERIC_SNIPPETS = (
    '在线输入参数即可即时得到结果，无需安装与注册',
    '在线输入参数即可即时得到结果，无需安装或注册',
)
# 正文里同样属于站内通用套话、不能当页面专属摘要的段落特征。
_GUIDE_BOIL_MARKERS = (
    '本指南', '纯前端', '不上传', '无需安装', '仅供参考',
    '在线输入参数即可', '本工具纯前端运行',
)
# 正文缺失时的兜底结构说明（不含「数据不上传」隐私套话）。
_GUIDE_STRUCT_TAIL = '本指南整理核心功能、适用场景、使用步骤与常见问题，并给出可照做的操作要点。'


def _guide_ngrams(text, n=8):
    text = re.sub(r'[^\u4e00-\u9fffA-Za-z0-9]', '', text or '')
    return set(text[i:i + n] for i in range(max(0, len(text) - n + 1)))


def _guide_first_distinct_para(src, core):
    """从指南正文挑第一段与 core 重叠度低、信息量足够的段落（去套话）。"""
    body = src.split('</head>', 1)[-1]
    body = re.sub(r'<(script|style)\b[^>]*>[\s\S]*?</\1>', '', body, flags=re.I)
    core_g = _guide_ngrams(core)
    for raw in re.findall(r'<p[^>]*>([\s\S]*?)</p>', body):
        t = html.unescape(re.sub(r'<[^>]+>', ' ', raw))
        t = re.sub(r'<[^>]+>', '', t)     # 解义后暴露的示例 HTML 标签也剥掉
        t = re.sub(r'\s+', ' ', t).strip()
        t = re.sub(r'[….]+$', '', t).strip()
        if not t.endswith(('。', '！', '？', '）', ')', '」', '】')):
            continue          # 源文本本身被截断，不能直接当摘要
        if len(t) < 24 or any(g in t for g in _GUIDE_BOIL_MARKERS):
            continue
        if any(g in t for g in _GUIDE_GENERIC_SNIPPETS):
            continue
        if t.startswith(('输入：', '输出：', '示例', '处理：')):
            continue
        if core and t[:12] in core:
            continue
        tg = _guide_ngrams(t)
        if core_g and tg and len(core_g & tg) / max(1, len(tg)) > 0.4:
            continue
        return t
    return ''



def _collapse_scenario_prefix(d):
    """折叠历史构建留下的多个“典型场景包括：”前缀。"""
    p = '典型场景包括：'
    if d.count(p) <= 1:
        return d
    head, *rest = d.split(p)
    body = '；'.join(r.strip('。； ') for r in rest if r.strip('。； '))
    return head + p + body


def _extend_short_guide_desc(d, src):
    """短指南描述补足到 70 字以上（2026-11-23）。

    792 页 description 短于 70 字（其中 414 页 40–49 字），搜索结果里只能显示
    半句话。这里从页面正文取第一段与现有描述不重复的信息句追加，最多补到 150 字。
    只追加正文里真实存在、已完整收句且不含套话的段落；取不到就保持原样，绝不
    拼接全站通用模板，避免再次制造 949 页重复尾句。
    """
    d = _collapse_scenario_prefix(d)
    if len(d) >= 70:
        return d
    snip = _guide_first_distinct_para(src, d)
    extra = ''
    if snip:
        for sent in re.split(r'(?<=[。！？])', snip):
            sent = sent.strip()
            if not sent or sent in d:
                continue
            if len(d) + len(extra) + len(sent) > 150:
                break
            extra += sent
            if len(d) + len(extra) >= 70:
                break
    out = d
    if out and out[-1] not in '。！？':
        out += '。'
    if extra:
        out += extra
        if out[-1] not in '。！？':
            out += '。'
    # 正文首段与描述重复时，退而用「典型使用场景」列表项补足：这些条目是
    # 页面独有内容，比拼接全站通用套话更能提升搜索摘要的信息量。
    if len(out) < 70:
        scen = _guide_scenario_snippet(src, out)
        max_len = 150 - len(out) - 5
        if scen and max_len > 12:
            if len(scen) > max_len:
                cut = max(scen.rfind('；', 0, max_len), scen.rfind('，', 0, max_len))
                scen = scen[:cut] if cut > 8 else scen[:max_len]
                scen = scen.rstrip('，；、 ') + '。'
            if '典型场景包括：' in out:
                out = out.rstrip('。') + '；' + scen
            else:
                out = out.rstrip('。') + '。典型场景包括：' + scen
            if out[-1] not in '。！？':
                out += '。'
    if len(out) < 70:
        rel = _guide_related_snippet(src, out)
        if rel and len(out) + len(rel) + 8 <= 150:
            out = out.rstrip('。') + '。相关工具：' + rel
            if out[-1] not in '。！？':
                out += '。'
    if len(out) < 70:
        # 仅剩余个位数页面：正文确有算例与注意事项，用真实页面结构补足，
        # 不再使用全站 325 页级通用描述。
        out = out.rstrip('。') + '。页面含算例参考与注意事项。'
    # 2026-11-24：删除“页面提供详细操作步骤……”通用尾句兜底。该句在 325 页
    # 重复出现，属于站内大规模重复描述；宁可保留页面专属的短描述，也不再补套话。
    return out


def _guide_related_snippet(src, core):
    """取页面内 1–2 个相关工具名，作为短描述的页面专属补充。"""
    body = src.split('</head>', 1)[-1]
    body = re.sub(r'<(script|style)\b[^>]*>[\s\S]*?</\1>', '', body, flags=re.I)
    names = []
    for m in re.finditer(r'<a[^>]*class="tool-chip"[^>]*>([\s\S]*?)</a>', body, re.I):
        t = html.unescape(re.sub(r'<[^>]+>', ' ', m.group(1)))
        t = re.sub(r'\s+', ' ', t).strip()
        if len(t) < 2 or len(t) > 32:
            continue
        if t in core or core in t or any(g in t for g in _GUIDE_BOIL_MARKERS):
            continue
        if t not in names:
            names.append(t)
        if len(names) >= 3:
            break
    return '、'.join(names)


def _guide_scenario_snippet(src, core):
    """从「典型使用场景 / 适用场景」列表取 1–2 条独有场景，拼成一句。"""
    body = src.split('</head>', 1)[-1]
    body = re.sub(r'<(script|style)\b[^>]*>[\s\S]*?</\1>', '', body, flags=re.I)
    heads = list(re.finditer(r'<h2[^>]*>([\s\S]*?)</h2>', body, re.I))
    picks = []
    for i, hm in enumerate(heads):
        title = re.sub(r'<[^>]+>', '', hm.group(1)).strip()
        if not any(k in title for k in ('使用场景', '适用场景', '应用场景', '适用人群', '典型场景', '适用对象')):
            continue
        end = heads[i + 1].start() if i + 1 < len(heads) else len(body)
        section = body[hm.end():end]
        for raw in re.findall(r'<li[^>]*>([\s\S]*?)</li>', section, re.I):
            t = html.unescape(re.sub(r'<[^>]+>', ' ', raw))
            t = re.sub(r'\s+', ' ', t).strip().rstrip('。；;')
            if len(t) < 4 or len(t) > 160:
                continue
            if any(g in t for g in _GUIDE_BOIL_MARKERS):
                continue
            if t in core or core in t:
                continue
            # 场景条目常超过 70 字，取到第一个冒号/逗号/分号为止，保留页面专属
            # 场景名而不是整段丢弃（2026-11-24 短描述补足）。
            if len(t) > 50:
                cut = min([x for x in (t.find('：'), t.find('，'), t.find('；')) if x >= 12] or [48])
                t = t[:cut].rstrip('，；：、 ')
            if len(t) < 4:
                continue
            if t not in picks:
                picks.append(t)
            if len(picks) >= 3:
                break
        if picks:
            break
    return '；'.join(picks)

def _rewrite_guide_desc(d, src):
    """用页面专属正文替换全站通用的「本指南整理…数据不上传」尾句（2026-11-14 409）。

    949 页指南共用同一段 41 字尾句，构成站内大规模重复描述。这里保留页面原本的
    信息核（工具名/用途），尾句换成正文首段去重后的第一句；正文只有套话的空壳指南
    保持原样，避免把描述改得更空。幂等：替换后不再含尾句。
    2026-11-21：不再用「本指南整理核心功能…」等通用结构句补长度——该句曾出现在
    625 个指南页描述/回退文本里，构成站内大规模重复；短描述保持页面专属内容。
    """
    d = (d or '').strip()
    # 先剥通用尾句，再做短描述补足。反过来会让尾句把长度“撑”到 70 字以上，
    # 从而跳过真正的页面专属补足（2026-11-24 325 页尾句清理时修正）。
    for tail in _GUIDE_BOIL_TAILS:
        if tail in d:
            if any(g in d for g in _GUIDE_GENERIC_SNIPPETS):
                return d
            d = d.split(tail)[0].strip().rstrip('，；：、 ')
            if d and d[-1] not in '。！？':
                d += '。'
            break
    d = _extend_short_guide_desc(d, src)
    if _GUIDE_STRUCT_TAIL and _GUIDE_STRUCT_TAIL in d:
        d = d.replace(_GUIDE_STRUCT_TAIL, '').strip()
        if d and d[-1] not in '。！？':
            d += '。'
    if d and len(d) > 150:
        cut = d[:145]
        i = max(cut.rfind('，'), cut.rfind('、'), cut.rfind('；'))
        d = (cut[:i] if i > 60 else cut) + '。'
    return _close_guide_desc(d)


def _dedupe_guide_desc(d):
    """压缩 description 中重复的句末标点与相邻重复句（2026-12-05）。"""
    d = (d or '').strip()
    if not d:
        return d
    d = re.sub(r'([。！？])\1+', r'\1', d)
    # 同一句被正文补足逻辑重复拼入时只保留一次；句长阈值避免误删短句。
    d = re.sub(r'([^。！？]{8,}[。！？])\1+', r'\1', d)
    d = re.sub(r'[ \t]+', ' ', d).strip()
    return d


def _close_guide_desc(d):
    """把被硬切在半个词上的描述收口到最后一个逗号/分号，并补句末标点。

    省略号收尾（2026-12-14）：早期生成器按字数硬切后补「…」，仍有 33 页把摘要
    停在「…用于确定…」这类断句上，搜索结果里就是一个悬空省略号。这里先去掉
    末尾省略号再按标点收口，保证最终以「。」等句末标点结束。
    """
    d = _dedupe_guide_desc(d)
    if not d:
        return d
    d = re.sub(r'(?:…|\.{3})+$', '', d).rstrip('，；：、,;: ')
    if not d:
        return d
    if d[-1] in '。！？）」』"”':
        return d
    cut = max(d.rfind('，'), d.rfind('；'), d.rfind('：'))
    if cut >= 40:
        d = d[:cut]
    return d.rstrip('，；：、,;: ') + '。'


def sync_guide_article_ld():
    """指南页 Article 结构化数据补齐 image / mainEntityOfPage / inLanguage（2026-11-22）。

    3,247 个可索引指南的 Article 均无 image；592 个缺少 mainEntityOfPage。
    两者都是 Google Article 富结果的可选但强烈建议字段。图片沿用页面 og:image，
    mainEntityOfPage 指回指南自身规范 URL；只补缺失字段，已有值一律不动。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    lastmods = {}
    try:
        with open(os.path.join(ROOT, 'sitemap_lastmod.json'), encoding='utf-8') as f:
            lastmods = json.load(f)
    except Exception:
        lastmods = {}
    block_re = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
    updated = 0
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html') or fn.endswith('.en.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'name="robots" content="noindex' in src or 'TOOLBOX-REDIRECT' in src:
            continue
        abs_url = 'https://chenguangwu.github.io/guides/%s' % fn
        lang_m = re.search(r'<html[^>]*\blang="([^"]+)"', src)
        page_lang = lang_m.group(1) if lang_m else 'zh-CN'
        og_img = re.search(r'<meta property="og:image" content="([^"]+)"', src)
        image_url = og_img.group(1) if og_img else 'https://chenguangwu.github.io/og-image.png'
        changed = [0]

        def _sub(m):
            try:
                obj = json.loads(m.group(2))
            except Exception:
                return m.group(0)
            if not isinstance(obj, dict) or obj.get('@type') != 'Article':
                return m.group(0)
            dirty = False
            if not obj.get('image'):
                obj['image'] = image_url
                dirty = True
            if not obj.get('mainEntityOfPage'):
                obj['mainEntityOfPage'] = {'@type': 'WebPage', '@id': abs_url}
                dirty = True
            if not obj.get('inLanguage'):
                obj['inLanguage'] = page_lang
                dirty = True
            if not obj.get('publisher'):
                obj['publisher'] = {
                    '@type': 'Organization', 'name': 'ToolBox',
                    'logo': {'@type': 'ImageObject',
                             'url': 'https://chenguangwu.github.io/logo-512.png'}}
                dirty = True
            _date = lastmods.get(abs_url)
            if _date:
                if not obj.get('datePublished'):
                    obj['datePublished'] = _date
                    dirty = True
                if not obj.get('dateModified'):
                    obj['dateModified'] = _date
                    dirty = True
            if not dirty:
                return m.group(0)
            changed[0] += 1
            return m.group(1) + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + m.group(3)

        out = block_re.sub(_sub, src)
        if changed[0]:
            with open(fp, 'w', encoding='utf-8', newline='\n') as f:
                f.write(out)
            updated += 1
    print('guides Article 字段补齐: %d 页' % updated)
    return updated


def fix_guide_empty_breadcrumb():
    """修复指南页可见面包屑末项为空（2026-11-22）。

    16 个旧模板指南的 `<span>` 是空壳，页头实际显示「ToolBox / 使用指南 / 」。
    以页面 h1 去掉末尾「使用指南」作为末项文本；保留 span 原属性。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    fixed = 0
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html') or fn.endswith('.en.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src:
            continue
        h1 = re.search(r'<h1[^>]*>(.*?)</h1>', strip_code_blocks_for_meta(src), re.S)
        if not h1:
            continue
        title = html.unescape(re.sub(r'<[^>]+>', '', h1.group(1))).strip()
        title = re.sub(r'\s*使用指南$', '', title).strip()
        if not title:
            continue
        span_re = re.compile(r'(<nav[^>]*class="breadcrumb"[^>]*>.*?<span[^>]*>)(\s*)(</span>)', re.S)
        m = span_re.search(src)
        if not m or re.sub(r'<[^>]+>', '', m.group(2)).strip():
            continue
        out = src[:m.start(2)] + esc_html_py(title) + src[m.end(2):]
        with open(fp, 'w', encoding='utf-8', newline='\n') as f:
            f.write(out)
        fixed += 1
    print('guides 可见面包屑空项修复: %d 页' % fixed)
    return fixed


def sync_guide_breadcrumb_ld():
    """为缺 BreadcrumbList 的可索引指南补结构化面包屑（2026-11-22）。

    583 个旧模板指南只有可见面包屑、没有 BreadcrumbList。这里直接读取
    `<nav class="breadcrumb">` 的链接与末项文本生成 itemListElement，
    名称与可见导航保持一致；已有 BreadcrumbList 的页跳过。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    updated = 0
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html') or fn.endswith('.en.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src or 'name="robots" content="noindex' in src:
            continue
        if 'BreadcrumbList' in src or 'class="breadcrumb"' not in src:
            continue
        nav = re.search(r'<nav[^>]*class="breadcrumb"[^>]*>(.*?)</nav>', src, re.S)
        if not nav:
            continue
        raw = nav.group(1)
        links = re.findall(r'<a[^>]+href="([^"]+)"[^>]*>(.*?)</a>', raw, re.S)
        span = re.search(r'<span[^>]*>(.*?)</span>', raw, re.S)
        if len(links) < 2 or not span:
            continue

        def _txt(x):
            return html.unescape(re.sub(r'<[^>]+>', '', x)).strip()

        items = []
        for i, (href, label) in enumerate(links, 1):
            items.append({'@type': 'ListItem', 'position': i,
                          'name': _txt(label), 'item': href})
        items.append({'@type': 'ListItem', 'position': len(items) + 1,
                      'name': _txt(span.group(1)),
                      'item': 'https://chenguangwu.github.io/guides/%s' % fn})
        obj = {'@context': 'https://schema.org', '@type': 'BreadcrumbList',
               'itemListElement': items}
        block = ('<script type="application/ld+json">%s</script>\n'
                 % json.dumps(obj, ensure_ascii=False, separators=(',', ':')))
        out = src.replace('</head>', block + '</head>', 1)
        with open(fp, 'w', encoding='utf-8', newline='\n') as f:
            f.write(out)
        updated += 1
    print('guides BreadcrumbList 补齐: %d 页' % updated)
    return updated


def sync_guide_breadcrumb_names():
    """同步指南 BreadcrumbList 名称与可见面包屑（2026-11-22）。

    6 个内容集群指南可见末项为「图片与视觉」「开发者工具」等短名，
    JSON-LD 仍写「…内容集群」，属名称漂移。这里只改 `name`，保留 item / position。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    block_re = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
    updated = 0
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html') or fn.endswith('.en.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src or 'name="robots" content="noindex' in src:
            continue
        nav = re.search(r'<nav[^>]*class="breadcrumb"[^>]*>(.*?)</nav>', src, re.S)
        if not nav:
            continue
        raw = nav.group(1)
        names = [html.unescape(re.sub(r'<[^>]+>', '', m)).strip()
                 for m in re.findall(r'<a[^>]*>(.*?)</a>|<span[^>]*>(.*?)</span>', raw, re.S)
                 for m in m if m]
        names = [n for n in names if n]
        if not names:
            continue
        changed = [0]

        def _sub(m):
            try:
                obj = json.loads(m.group(2))
            except Exception:
                return m.group(0)
            if not isinstance(obj, dict) or obj.get('@type') != 'BreadcrumbList':
                return m.group(0)
            items = obj.get('itemListElement', [])
            if len(items) != len(names):
                return m.group(0)
            dirty = False
            for item, name in zip(items, names):
                if isinstance(item, dict) and item.get('name') != name:
                    item['name'] = name
                    dirty = True
            if not dirty:
                return m.group(0)
            changed[0] += 1
            return m.group(1) + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + m.group(3)

        out = block_re.sub(_sub, src)
        if changed[0]:
            with open(fp, 'w', encoding='utf-8', newline='\n') as f:
                f.write(out)
            updated += 1
    print('guides 面包屑名称同步: %d 页' % updated)
    return updated


def sync_guide_faq_ld():
    """指南 FAQPage 与可见问答同步 / 补齐（2026-11-22）。

    583 个旧模板指南有可见「常见问题」<dl> 却没有 FAQPage；
    另有 5 个已有 FAQPage 的答案文本被截断或与可见内容不一致。
    这里从可见 <dt>/<dd> 重建 mainEntity，已有块只更新 mainEntity，缺块则插入。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    block_re = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
    updated = 0

    def _clean(x):
        return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()

    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html') or fn.endswith('.en.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src or 'name="robots" content="noindex' in src:
            continue

        faq = re.search(r'常见问题.*?<dl[^>]*>(.*?)</dl>', src, re.S)
        if not faq:
            faq = re.search(r'<dl class="faq">(.*?)</dl>', src, re.S)
        if not faq:
            div = re.search(r'<div class="faq">(.*?)</div>', src, re.S)
            inner = re.search(r'<dl[^>]*>(.*?)</dl>', div.group(1), re.S) if div else None
            faq = inner
        if not faq:
            continue

        qs = [_clean(x) for x in re.findall(r'<dt[^>]*>(.*?)</dt>', faq.group(1), re.S)]
        ans = [_clean(x) for x in re.findall(r'<dd[^>]*>(.*?)</dd>', faq.group(1), re.S)]
        if not qs or len(qs) != len(ans):
            continue
        items = [{'@type': 'Question', 'name': q,
                  'acceptedAnswer': {'@type': 'Answer', 'text': a}}
                 for q, a in zip(qs, ans)]

        changed = [0]
        found = [False]

        def _sub(m):
            try:
                obj = json.loads(m.group(2))
            except Exception:
                return m.group(0)
            if not isinstance(obj, dict) or obj.get('@type') != 'FAQPage':
                return m.group(0)
            found[0] = True
            if obj.get('mainEntity') == items:
                return m.group(0)
            obj['mainEntity'] = items
            changed[0] += 1
            return m.group(1) + json.dumps(obj, ensure_ascii=False, separators=(',', ':')) + m.group(3)

        out = block_re.sub(_sub, src)
        if not found[0]:
            obj = {'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': items}
            block = ('<script type="application/ld+json">%s</script>\n'
                     % json.dumps(obj, ensure_ascii=False, separators=(',', ':')))
            out = out.replace('</head>', block + '</head>', 1)
            changed[0] += 1
        if changed[0]:
            with open(fp, 'w', encoding='utf-8', newline='\n') as f:
                f.write(out)
            updated += 1
    print('guides FAQPage 同步/补齐: %d 页' % updated)
    return updated


def inject_image_alt():
    """补齐指南与核心页分享图的 alt（2026-11-22）。

    工具页已在第 436 批补齐；指南仍有 3,120 页缺 og:image:alt、480 页缺
    twitter:image:alt，search/chains/about 也缺。分享图统一为站点 og-image.png，
    alt 用与工具页一致的站点描述。
    """
    targets = []
    gdir = os.path.join(ROOT, 'guides')
    if os.path.isdir(gdir):
        targets += [os.path.join(gdir, fn) for fn in sorted(os.listdir(gdir))
                    if fn.endswith('.html') and not fn.endswith('.en.html')]
    targets += [os.path.join(ROOT, fn) for fn in
                ('search.html', 'chains.html', 'about.html')]
    alt = 'ToolBox - 5000+免费在线工具'
    updated = 0
    for fp in targets:
        if not os.path.isfile(fp):
            continue
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src or 'name="robots" content="noindex' in src:
            continue
        out = src
        for prop, needle in (('property', 'og:image'), ('name', 'twitter:image')):
            alt_needle = '%s="%s:alt"' % (prop, needle)
            if alt_needle in out:
                continue
            m = re.search(r'<meta %s="%s"[^>]*>\s*' % (prop, needle), out)
            if not m:
                continue
            insert = '<meta %s="%s:alt" content="%s">\n' % (prop, needle, alt)
            out = out[:m.end()] + insert + out[m.end():]
        if out != src:
            with open(fp, 'w', encoding='utf-8', newline='\n') as f:
                f.write(out)
            updated += 1
    print('分享图 alt 补齐: %d 页' % updated)
    return updated


def inject_core_hreflang():
    """根级核心页补齐 hreflang（2026-11-22）。

    sitemap.html / search.html / chains.html / about.html 均在常规 sitemap 中
    且已有 zh-tw 静态副本，但历史模板没有 alternate 声明；与指南页同一收口。
    index.html 已有 marker，由自身流程维护，不在本清单内。
    """
    names = ['sitemap.html', 'search.html', 'chains.html', 'about.html']
    updated = 0
    for fn in names:
        fp = os.path.join(ROOT, fn)
        if not os.path.isfile(fp):
            continue
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if '<head' not in src:
            continue
        abs_url = 'https://chenguangwu.github.io/' + fn
        if I18N_HREFLANG_MARKER in src:
            out = inject_hreflang(src, abs_url)
        else:
            src = re.sub(r'<link[^>]*\bhreflang="[^"]+"[^>]*>\s*', '', src, flags=re.I)
            src = re.sub(r'<meta property="og:locale(?::alternate)?" content="[^"]+">\s*', '', src, flags=re.I)
            out = inject_hreflang(src, abs_url)
        if out != src:
            with open(fp, 'w', encoding='utf-8', newline='\n') as f:
                f.write(out)
            updated += 1
    print('core hreflang 补齐: %d 页' % updated)
    return updated


def inject_guide_hreflang():
    """指南页补齐 hreflang / og:locale（2026-11-22）。

    工具页均有 zh-CN / zh-TW / en-US / x-default 四组 alternate，而 guides/*.html
    历史生成器未输出任何 hreflang；这些页面在常规 sitemap 中且已有 zh-tw 静态副本，
    缺少 alternate 会让搜索引擎把简繁两版当重复内容。英文仍沿用 ?lang=en-US 约定。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    updated = 0
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html') or fn.endswith('.en.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src or '<head' not in src:
            continue
        abs_url = 'https://chenguangwu.github.io/guides/%s' % fn
        # 有 marker 的页交给 inject_hreflang 整体替换：它会连同旧 alternate 与
        # og:locale 一起替换。旧实现先删 link 再注入，会留下"只有 marker 没有
        # link"的半截块，使 inject_hreflang 走 end_pos 兜底分支，把 marker 到
        # </head> 之间的 theme-color / JSON-LD 等内容一并清掉（2026-11-22 实测）。
        if I18N_HREFLANG_MARKER in src:
            out = inject_hreflang(src, abs_url)
        else:
            # 无 marker 的历史页：先清掉散落的旧 alternate 与 og:locale，再整体注入。
            src = re.sub(r'<link[^>]*\bhreflang="[^"]+"[^>]*>\s*', '', src, flags=re.I)
            src = re.sub(r'<meta property="og:locale(?::alternate)?" content="[^"]+">\s*', '', src, flags=re.I)
            out = inject_hreflang(src, abs_url)
        if out != src:
            with open(fp, 'w', encoding='utf-8', newline='\n') as f:
                f.write(out)
            updated += 1
    print('guides hreflang 补齐: %d 页' % updated)
    return updated


def normalize_guide_descriptions():
    """指南页 description 收口（2026-11-14）。

    各 gen_*_guides.py 按固定字数硬切摘要，实测 300 页描述停在半个词上
    （如「…用于产房新生儿初」「…适用于大样本或已知总体」），搜索结果摘要不可读。
    这里只做保守收口：缺句末标点时截到最后一个逗号/分号并补「。」；已收口的页跳过，幂等。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    meta_re = re.compile(
        r'(<meta (?:name="description"|property="og:description"|name="twitter:description")[^>]*?\scontent=")'
        r'((?:[^"\\]|\\.)*)(")')
    ld_re = re.compile(r'("description":")((?:[^"\\]|\\.)*)(")')
    fixed = 0
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src or 'name="robots" content="noindex' in src:
            continue
        changed = [0]

        def _sub_meta(m):
            d = html.unescape(m.group(2))
            nd = _close_guide_desc(_rewrite_guide_desc(d, src))
            # 即使正文无需收口，也统一按属性值转义输出：description 里出现的
            # `<10 mm`、`>20 mm` 等原始尖括号必须落成 &lt;/&gt;，否则社交抓取
            # 与结构化校验会把它们当成标签边界。
            esc = esc_html_py(nd)
            prefix = m.group(1)
            # 同一 meta 的 data-i18n-head-fb 必须与最终 content 同值；否则英文态
            # 字典缺键时会回退到旧描述，造成 description/OG/Twitter 三处分叉。
            if 'data-i18n-head-fb=' in prefix:
                prefix = re.sub(
                    r'data-i18n-head-fb="(?:[^"\\]|\\.)*"',
                    lambda mm: 'data-i18n-head-fb="' + esc + '"',
                    prefix, count=1)
            if prefix == m.group(1) and esc == m.group(2):
                return m.group(0)
            changed[0] += 1
            return prefix + esc + m.group(3)

        def _sub_ld(m):
            try:
                d = json.loads('"' + m.group(2) + '"')
            except Exception:
                return m.group(0)
            nd = _close_guide_desc(_rewrite_guide_desc(d, src))
            if nd == d:
                return m.group(0)
            changed[0] += 1
            return m.group(1) + json.dumps(nd, ensure_ascii=False)[1:-1] + m.group(3)

        out = meta_re.sub(_sub_meta, src)
        out = ld_re.sub(_sub_ld, out)
        if changed[0]:
            with open(fp, 'w', encoding='utf-8', newline='\n') as f:
                f.write(out)
            fixed += 1
    print('guides desc 收口: %d 页' % fixed)
    return fixed


def _update_readme_metrics(qc, tool_count, ind_count):
    if not os.path.exists(README_PATH):
        return

    total = max(tool_count, 1)
    a_rate = qc.get('A', 0) / total * 100
    b_rate = qc.get('B', 0) / total * 100
    c_rate = qc.get('C', 0) / total * 100

    block = (
        '<!-- TOOLBOX_STATS_START -->\n'
        '| 指标 | 实时值 |\n'
        '|---|---:|\n'
        '| 工具总数 | %d |\n'
        '| 行业总数 | %d |\n'
        '| A 级占比 | %.1f%% |\n'
        '| B 级占比 | %.1f%% |\n'
        '| C 级占比 | %.1f%% |\n'
        '<!-- TOOLBOX_STATS_END -->'
    ) % (tool_count, ind_count, a_rate, b_rate, c_rate)

    with open(README_PATH, encoding='utf-8') as f:
        text = f.read()

    pattern = re.compile(r'<!-- TOOLBOX_STATS_START -->.*?<!-- TOOLBOX_STATS_END -->', re.S)
    if pattern.search(text):
        text = pattern.sub(block, text)
    else:
        text = text.replace(
            '## 📊 工具统计（实时数据以 `json/tools.json` 为准）\n',
            '## 📊 工具统计（实时数据以 `json/tools.json` 为准）\n\n' + block + '\n'
        )

    with open(README_PATH, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text)


def update_index_html(index_path, tools_js, tool_count, cat_counts, ind_counts):
    with open(index_path, 'r', encoding='utf-8') as f:
        html = f.read()

    # Update title only if not already set correctly
    html = re.sub(r'<title>ToolBox - [^<]+</title>',
        '<title>ToolBox - 5000+免费在线工具集合，纯前端处理数据不上传 | 工具百科</title>', html)

    # Inject industry counts for sidebar (so all counts show on first load)
    ind_counts_js = json.dumps(ind_counts, ensure_ascii=False)
    if 'window.INDUSTRY_COUNTS' in html:
        # Update existing INDUSTRY_COUNTS (non-greedy match across newlines)
        html = re.sub(r'window\.INDUSTRY_COUNTS\s*=\s*\{.*?\};',
            'window.INDUSTRY_COUNTS = %s;' % ind_counts_js, html, flags=re.DOTALL)
    else:
        # Insert before app.js
        html = html.replace(
            '<script src="js/app.js" defer></script>',
            '<script>window.INDUSTRY_COUNTS = %s;</script>\n<script src="js/app.js" defer></script>' % ind_counts_js
        )

    # Update tool count in hero text (match pattern like "1010+")
    # P0-05 统计数字统一：首页各处的营销数字统一为品牌口径 5000+，
    # 不再注入真实工具数（避免与 title/description/og:image 等处的 5000+ 不一致）。
    html = re.sub(r'等\d+\+实用工具', '等5000+实用工具', html)

    # v2-02：首页构建期英文预渲染（高优先入口，首抓更友好）
    for key, text in HOME_PRE_RENDER_I18N_EN.items():
        html = _replace_data_i18n_text(html, key, text)

    with open(index_path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)
    return True

def esc_once(s):
    """幂等转义：先反转义消除历史污染，再统一转义一次。

    背景（已踩坑）：i18n/tools/_en_override.json 中的英文标题由 gen_en_override.py
    从构建产物（search-index）派生，可能已经带有一层转义（如 `&amp;#9989;`）。
    若直接对它再 esc_html_py，会累积成 `&amp;amp;#9989;`，且每跑一次 build 就多
    叠一层，页面 title / og:title 越来越烂。
    因此凡是把「可能已被转义过的文本」写入 HTML 的地方，一律走 esc_once。
    """
    if not s:
        return ''
    return esc_html_py(html.unescape(str(s)))


def esc_html_py(s):
    """Escape HTML entities in Python for building static HTML."""
    if not s:
        return ''
    s = str(s)
    s = s.replace('&', '&amp;')
    s = s.replace('<', '&lt;')
    s = s.replace('>', '&gt;')
    s = s.replace('"', '&quot;')
    return s


_HEAD_OPEN_RE = re.compile(r'<head(?:\s[^>]*)?>', re.I)
_HEAD_CLOSE_RE = re.compile(r'</head\s*>', re.I)


def _document_head_bounds(content):
    """Return the real document head boundaries, ignoring HTML fragments in JS strings."""
    opening = _HEAD_OPEN_RE.search(content)
    if not opening:
        return None
    # Pattern.search(..., pos) avoids copying the complete (sometimes multi-MB)
    # body merely to find a closing tag near the beginning of the document.
    closing = _HEAD_CLOSE_RE.search(content, opening.end())
    if not closing:
        return None
    return opening.start(), opening.end(), closing.start(), closing.end()


def _head_contains(content, needle):
    bounds = _document_head_bounds(content)
    return bool(bounds and needle in content[bounds[1]:bounds[2]])


def _sub_in_document_head(pattern, repl, content, count=0, flags=0):
    """Apply a regex only to the real document head, not a multi-MB body."""
    bounds = _document_head_bounds(content)
    if not bounds:
        return content
    head = content[bounds[1]:bounds[2]]
    updated = re.sub(pattern, repl, head, count=count, flags=flags)
    if updated == head:
        return content
    return content[:bounds[1]] + updated + content[bounds[2]:]


def _inject_into_document_head(content, block):
    bounds = _document_head_bounds(content)
    if not bounds:
        return content
    return content[:bounds[2]] + block + content[bounds[2]:]


# ============================================================
# 站内术语内链（§4.1.7「SEO 与专业性」）
#
# 把「深度解析」正文里出现的专业名词链到站内对应的工具页 / 指南页。
# 方案 = 站内内链（零死链、可校验），替代原计划的「权威站外链」。
#
# 术语来源：① 工具中文名；② 工具名剥通用后缀后的核心词（如「样本量计算器」→「样本量」）；
#           ③ 指南标题（去「使用指南」后缀）。
# 目标过滤：目标文件必须存在 + 不得是 TOOLBOX-REDIRECT 存根页 —— 结构性保证零死链。
# 约束：长词优先（短词不污染长词内部）、每个术语每页只链一次、每页上限
#       TERM_LINK_MAX_PER_PAGE 条、不链自身页面、ASCII 术语要求词边界
#       （防 `CSS` 命中 `CSS3`、`JSON` 命中 `JSONP`）。
# ============================================================
TERM_LINK_MAX_PER_PAGE = 6
TERM_LINK_MIN_LEN = 3
_TERM_LINK_SUFFIXES = (
    '计算器', '生成器', '转换器', '换算器', '查询工具', '查询', '检测工具', '检测',
    '计算工具', '换算工具', '生成工具', '工具', '器', '计算', '换算', '生成',
    '格式化', '转换', '分析', '评估', '对比', '诊断', '检查',
)
_TERM_LINK_CJK = re.compile(r'[\u4e00-\u9fff]')
_TERM_LINK_ALNUM = re.compile(r'[A-Za-z0-9]')
_TERM_LINK_CACHE = None


def _term_link_core_terms(name):
    """工具名 → 候选术语（原名 + 剥通用后缀后的核心词）。

    ⚠️ 原名同样受 TERM_LINK_MIN_LEN 约束：2 字词（如「公式」「温度」「阻力」）是泛词，
    做内链会大面积误链（实测「公式」曾命中 844 次）。
    """
    out = [name] if len(name) >= TERM_LINK_MIN_LEN else []
    for suf in _TERM_LINK_SUFFIXES:
        if name.endswith(suf) and len(name) - len(suf) >= TERM_LINK_MIN_LEN:
            short = name[:-len(suf)].strip('（()） ')
            if len(short) >= TERM_LINK_MIN_LEN:
                out.append(short)
    return out


def _term_link_is_live(rel):
    """rel 形如 'tools/it/foo.html' → 该页能否作为内链目标（存在 且 非重定向存根）。

    存根标记写在页面第 2 行，只读前 400 字节即可判定（与 audit_industry.py 同口径）。
    """
    p = os.path.join(ROOT, rel)
    if not os.path.isfile(p):
        return False
    try:
        with open(p, encoding='utf-8', errors='ignore') as fh:
            return 'TOOLBOX-REDIRECT' not in fh.read(400)
    except OSError:
        return False


def _term_link_data():
    """构建并缓存「术语 → 站内 URL」索引：(cand, first_map)。

    first_map[首字母] = [(术语, url), ...]，按术语长度降序 —— 供 linkify 逐字符扫描时
    只试「以当前字符开头」的少数候选（实测平均 4.3 个/首字母），避免每段文本遍历上万术语。
    """
    global _TERM_LINK_CACHE
    if _TERM_LINK_CACHE is not None:
        return _TERM_LINK_CACHE
    jdir = os.path.join(ROOT, 'json')
    cand = {}
    try:
        _tools = json.load(open(os.path.join(jdir, 'tools.json'), encoding='utf-8'))
    except Exception:
        _tools = []
    for t in _tools:
        name = (t.get('name') or '').strip()
        rel = (t.get('url') or ('tools/' + (t.get('path') or '').lstrip('/'))).lstrip('/')
        if not name or not rel or not _term_link_is_live(rel):
            continue
        url = '/' + rel
        for term in _term_link_core_terms(name):
            # 工具页优先于指南页（用户可直接试用），setdefault 保序
            cand.setdefault(term, url)
    try:
        _guides = json.load(open(os.path.join(jdir, 'guides.json'), encoding='utf-8'))
    except Exception:
        _guides = []
    for g in _guides:
        title = re.sub(r'使用指南$', '', (g.get('title') or '').strip()).strip()
        rel = re.sub(r'^(\.\./)+', '', (g.get('guide') or '').strip()).lstrip('/')
        if not title or not rel or not _term_link_is_live(rel):
            continue
        url = '/' + rel
        for term in _term_link_core_terms(title):
            cand.setdefault(term, url)
    first_map = {}
    for tm in sorted(cand, key=lambda s: (-len(s), s)):
        first_map.setdefault(tm[0], []).append((tm, cand[tm]))
    _TERM_LINK_CACHE = (cand, first_map)
    return _TERM_LINK_CACHE


def _term_link_state(own_slug=''):
    """一次 deep-dive 渲染的共享内链状态：跨「场景 / 示例 / FAQ」字段统一去重与配额。"""
    return {
        'own': ('/tools/%s.html' % own_slug) if (own_slug and '/' in own_slug) else '',
        'left': TERM_LINK_MAX_PER_PAGE,
        'urls': set(),
    }


def linkify_terms(text, own_slug='', state=None):
    """把 text 中的站内专业术语包成 <a class="term-link">，返回已转义的 HTML。

    算法：逐字符从左到右扫描，在每个位置试「以该字符开头」的候选（长度降序）
    ⇒ 天然「最长匹配优先」、天然不重叠；命中后跳过整个术语长度。
    own_slug 形如 'it/foo'（行业/文件名）；state 见 _term_link_state（同一页多次调用须共享）。
    """
    if not text:
        return ''
    st = state if state is not None else _term_link_state(own_slug)
    cand, first_map = _term_link_data()
    if not cand:
        return esc_html_py(text)
    raw = str(text)
    n = len(raw)
    spans = []
    i = 0
    while i < n and st['left'] > 0:
        for tm, url in first_map.get(raw[i], ()):
            if not raw.startswith(tm, i):
                continue
            end = i + len(tm)
            # 不链自身页面；同一目标页每页只链一次。若当前命中词的目标已链过，
            # 应跳过整个词，避免再落到它的短子串（如「质量摩尔浓度」→「摩尔浓度」）链到别的工具。
            if url == st['own'] or url in st['urls']:
                i = end
                break
            # 英文/数字边界（防 `CSS` 命中 `CSS3`、`JSON` 命中 `JSONP`，也防 `V 计算` 命中 `EV 计算`）
            # 只要术语首/尾字符是 ASCII 字母数字，就检查相邻字符；不再只限纯 ASCII 术语。
            if ((i > 0 and _TERM_LINK_ALNUM.match(raw[i - 1]) and _TERM_LINK_ALNUM.match(tm[0]))
                    or (end < n and _TERM_LINK_ALNUM.match(raw[end]) and _TERM_LINK_ALNUM.match(tm[-1]))):
                continue
            spans.append((i, end, url))
            st['urls'].add(url)
            st['left'] -= 1
            i = end
            break
        else:
            i += 1
    if not spans:
        return esc_html_py(raw)
    out, prev = [], 0
    for a, b, url in spans:
        out.append(esc_html_py(raw[prev:a]))
        out.append('<a class="term-link" href="%s">%s</a>' % (url, esc_html_py(raw[a:b])))
        prev = b
    out.append(esc_html_py(raw[prev:]))
    return ''.join(out)


# 深览示例允许携带排版标签（<p>/<strong>/<br> 等）。linkify_terms 会把整串转义，
# 导致 86 页的 dd-ex-body 把 `<p><strong>输入：</strong>…` 原样显示给用户（2026-11-15 修）。
# 仅白名单标签原样保留，标签之间的文本照常转义 + 术语内链，防止把正文里的 `<` 当标签。
_DD_FMT_BODY_RE = re.compile(r'<p>\s*<strong>', re.I)
_DD_TAG_RE = re.compile(
    r'(</?(?:p|strong|b|em|i|code|br|ul|ol|li|a|span|div|sub|sup)\b[^>]*>)', re.I)


def linkify_terms_html(text, own_slug='', state=None):
    """保留白名单 HTML 标签，逐段做术语内链 + 转义（供深览示例标题/正文使用）。"""
    if not text:
        return ''
    parts = _DD_TAG_RE.split(str(text))
    out = []
    for p in parts:
        if not p:
            continue
        if _DD_TAG_RE.fullmatch(p):
            out.append(p)
        else:
            out.append(linkify_terms(p, own_slug, state))
    return ''.join(out)


_FAQ_SCRIPT_RE = re.compile(
    r'<script type="application/ld\+json">([\s\S]*?)</script>', re.S)


def _strip_redundant_app_ld(src):
    """同页已有 WebApplication 时移除旧 SoftwareApplication 块（2026-11-22）。

    919 个页面同时输出 SoftwareApplication（旧模板）与 WebApplication（现行块），
    两个实体名称/URL 相同，Google 可能视为重复应用。仅当页面存在 WebApplication
    时删除 SoftwareApplication；只有 SoftwareApplication 的页面保持不动。
    """
    has_web = False
    spans = []
    for m in _FAQ_SCRIPT_RE.finditer(src):
        try:
            obj = json.loads(m.group(1))
        except Exception:
            continue
        if not isinstance(obj, dict):
            continue
        if obj.get('@type') == 'WebApplication':
            has_web = True
        elif obj.get('@type') == 'SoftwareApplication':
            spans.append(m.span())
    if not has_web or not spans:
        return src, False
    out = src
    for start, end in reversed(spans):
        if start > 0 and out[start - 1] == '\n':
            start -= 1
        out = out[:start] + out[end:]
    while '\n\n\n' in out:
        out = out.replace('\n\n\n', '\n\n')
    return out, True


_LABEL_FOR_RE = re.compile(
    r'(<label)([^>]*)>((?:(?!</label>).)*)</label>(\s*)'
    r'(<(?:input|select|textarea)\b[^>]*?\bid="([^"]+)")', re.I | re.S)


def _associate_labels(src):
    """给紧邻表单控件的无 for 标签补 for，恢复可访问名称（2026-11-22）。

    大量工具页写成 `<label>性别</label><select id="gender">`，标签与控件相邻
    但没有 for，屏幕阅读器无法关联。仅处理“label 结束后紧跟空白 + 带 id 的
    控件”这一确定结构；已有 for、控件无 id 或控件自带 aria-label 时不动。
    """
    def repl(match):
        attrs = match.group(2) or ''
        if re.search(r'\bfor\s*=', attrs, re.I):
            return match.group(0)
        control = match.group(5)
        if re.search(r'\b(?:aria-label|aria-labelledby)\s*=', control, re.I):
            return match.group(0)
        return (match.group(1) + attrs + ' for="' + match.group(6) + '">'
                + match.group(3) + '</label>' + match.group(4) + control)
    return _LABEL_FOR_RE.sub(repl, src)


_LABEL_TAG_RE = re.compile(r'<label\b([^>]*)>', re.I)


def _fix_invalid_label_for(src):
    """移除指向不存在 id 的 label for（2026-11-22）。

    13 处历史标记把“多选组标题”写成 `<label for="top">`，页面上没有对应
    控件，点击无目标、屏幕阅读器也读不出关系。仅在整页找不到该 id 时移除
    for，保留标签文本；仍有目标的 label 不受影响。
    """
    ids = set(re.findall(r'\bid="([^"]+)"', src))

    def repl(match):
        attrs = match.group(1) or ''
        fm = re.search(r'\s+for\s*=\s*"([^"]+)"', attrs, re.I)
        if not fm or fm.group(1) in ids:
            return match.group(0)
        return '<label' + attrs.replace(fm.group(0), '') + '>'
    return _LABEL_TAG_RE.sub(repl, src)


_CONTAINER_TAG_RE = re.compile(
    r'(<div\b[^>]*\bclass=(?:"[^"]*\bcontainer\b[^"]*"|\'[^\']*\bcontainer\b[^\']*\')[^>]*)>',
    re.I)


def _ensure_main_role(src):
    """无 <main> 时给主内容 .container 加 role="main"（2026-11-22）。

    32 个自绘测试/工具页使用 `.container` 作主内容容器但缺少 main 地标，
    屏幕阅读器无法跳转主内容。仅在整页既无 <main> 也无 role="main" 时，
    给首个 .container 标签补 role；已有 role 的标签不动。
    """
    if re.search(r'<main\b|role\s*=\s*["\']main["\']', src, re.I):
        return src
    match = _CONTAINER_TAG_RE.search(src)
    if not match:
        return src
    tag = match.group(1)
    if re.search(r'\brole\s*=', tag, re.I):
        return src
    return src[:match.start(1)] + tag + ' role="main"' + src[match.end(1):]


_TAB_BUTTON_RE = re.compile(
    r'(<button\b[^>]*\bclass="[^"]*\btab-btn\b[^"]*"[^>]*>)(\s*)(</button>)', re.I)
_TAB_ARIA_LABELS = {
    'chart': ('图表', 'tool.aria.chart'),
    'table': ('表格', 'tool.aria.table'),
    'out': ('输出', 'tool.aria.output'),
    'guide': ('指南', 'tool.aria.guide'),
}


def _label_empty_tab_buttons(src):
    """给空文本的 tab-btn 补可访问名称（2026-11-22）。

    140 个页面写着 `<button class="tab-btn" data-v="chart"></button>`，按钮无
    文本、无 aria-label，读屏只能读出“按钮”。仅处理带已知 data-v 且内部为空
    的 tab-btn；已有 aria-label 或其他 data-v 不动。
    """
    def repl(match):
        attrs = match.group(1)
        if re.search(r'\baria-label\s*=', attrs, re.I):
            return match.group(0)
        dv = re.search(r'\bdata-v="([^"]+)"', attrs, re.I)
        if not dv:
            return match.group(0)
        label = _TAB_ARIA_LABELS.get(dv.group(1))
        if not label:
            return match.group(0)
        new_attrs = attrs[:-1] + ' aria-label="%s" data-i18n-aria="%s">' % label
        return new_attrs + match.group(2) + match.group(3)
    return _TAB_BUTTON_RE.sub(repl, src)


_FORM_TAG_RE = re.compile(
    r'<(input|select|textarea)\b((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>', re.I)


def _placeholder_is_name(text):
    """判断 placeholder 是否可作为稳定的控件名称（2026-11-22）。

    排除示例值（“如 12”“高收入,2000”）、纯符号/纯数字（“?”、“#000000”）、
    单字单位（“分”“秒”）；保留“采样率”“课程名称”“Area (m²)”这类字段名。
    """
    if not text or len(text) < 2:
        return False
    if text.startswith(('如', '例如', '例：', 'e.g.', 'E.g.')):
        return False
    if '\n' in text or ',' in text or '，' in text:
        return False
    if '<' in text or '>' in text:
        return False
    if len(re.findall(r'[A-Za-z\u4e00-\u9fff]', text)) < 2:
        return False
    return True


def _label_placeholder_controls(src):
    """给只有 placeholder 的控件补 aria-label（2026-11-22）。

    434 个控件没有任何 label/aria 名称，其中约一半 placeholder 本身就是字段名
    （采样率、课程名称、搜索证书名称…）。仅在这些情况下把 placeholder 提升为
    aria-label；已有 for 关联、aria-label/title、或控件位于未闭合 label 内时不动。
    """
    label_ids = set(re.findall(r'<label[^>]+for="([^"]+)"', src))

    def repl(match):
        attrs = match.group(2) or ''
        if re.search(r'\b(?:aria-label|aria-labelledby|title)\s*=', attrs, re.I):
            return match.group(0)
        pm = re.search(r'\bplaceholder="([^"]*)"', attrs, re.I)
        if not pm:
            return match.group(0)
        ph = html.unescape(pm.group(1)).strip()
        if not _placeholder_is_name(ph):
            return match.group(0)
        idm = re.search(r'\bid="([^"]+)"', attrs, re.I)
        if idm and idm.group(1) in label_ids:
            return match.group(0)
        before = src[:match.start()]
        if before.rfind('<label') > before.rfind('</label>'):
            return match.group(0)
        clean = attrs.rstrip()
        if clean.endswith('/'):
            clean = clean[:-1].rstrip()
        return '<%s%s aria-label="%s">' % (match.group(1), clean,
                                           ph.replace('"', '&quot;'))
    return _FORM_TAG_RE.sub(repl, src)


def _sync_faq_ld(src):
    """用页面可见的 <dl class="dd-faq"> 重建 FAQPage JSON-LD。

    Google 要求 FAQ 结构化数据与页面可见问答一致；历史页面的 LD 是旧模板，
    与深度解析替换后的可见问答脱节（实测 236 页）。每次构建从可见内容重算，
    保证二者永不漂移。

    注意：必须逐个 <script> 块判断，不能用一个跨 script 的正则匹配 FAQPage；
    页面通常先有 WebApplication 块，跨块匹配会把两块之间的整个 body 一起吞掉
    （2026-11-22 构建曾因此截断 416 页）。
    """
    dl = re.search(r'<dl class="dd-faq">([\s\S]*?)</dl>', src)
    if not dl:
        return src, False
    pairs = re.findall(r'<dt[^>]*>([\s\S]*?)</dt>\s*<dd[^>]*>([\s\S]*?)</dd>', dl.group(1))
    qa = []
    for q, a in pairs:
        q = html.unescape(re.sub(r'<[^>]+>', '', q))
        a = html.unescape(re.sub(r'<[^>]+>', '', a))
        q = re.sub(r'\s+', ' ', q).strip()
        a = re.sub(r'\s+', ' ', a).strip()
        if q and a:
            qa.append({'@type': 'Question', 'name': q,
                       'acceptedAnswer': {'@type': 'Answer', 'text': a}})
    if not qa:
        return src, False
    payload = json.dumps({'@context': 'https://schema.org', '@type': 'FAQPage',
                          'mainEntity': qa}, ensure_ascii=False, indent=2)
    payload = payload.replace('</', '<\\/')
    new_block = '<script type="application/ld+json">\n%s\n</script>' % payload
    spans = []
    has_faq_block = False
    want = [(x['name'], x['acceptedAnswer']['text']) for x in qa]
    for m in _FAQ_SCRIPT_RE.finditer(src):
        raw = m.group(1)
        if '"FAQPage"' not in raw:
            continue
        has_faq_block = True
        try:
            obj = json.loads(raw)
        except Exception:
            continue
        if not (isinstance(obj, dict) and obj.get('@type') == 'FAQPage'):
            continue
        cur = []
        for q in obj.get('mainEntity') or []:
            if not isinstance(q, dict):
                continue
            ans = q.get('acceptedAnswer') or {}
            cur.append((str(q.get('name') or '').strip(),
                        str(ans.get('text') or '').strip()))
        if cur == want:
            continue
        spans.append(m.span())
    if not spans:
        if has_faq_block or '</head>' not in src:
            return src, False
        # 可见 FAQ 存在但页面从未输出 FAQPage：补一块，插在 </head> 前。
        out = src.replace('</head>', new_block + '\n</head>', 1)
        return out, True
    out = src
    for start, end in reversed(spans):
        out = out[:start] + new_block + out[end:]
    return out, True


def _sync_breadcrumb_ld(src):
    """用可见面包屑的当前项名称校正 BreadcrumbList JSON-LD 最后一项。

    部分页面可见标题已补全（如「播种日期计算器（按收获日倒推）」），而结构化
    面包屑仍是旧短名；Google 要求二者一致。只改最后一项 name，保留 url/position。
    """
    m = re.search(r'<span class="bc-current"[^>]*>([\s\S]*?)</span>', src)
    if not m:
        return src, False
    name = html.unescape(re.sub(r'<[^>]+>', '', m.group(1)))
    name = re.sub(r'\s+', ' ', name).strip()
    if not name:
        return src, False
    spans = []
    for sm in _FAQ_SCRIPT_RE.finditer(src):
        raw = sm.group(1)
        if '"BreadcrumbList"' not in raw:
            continue
        try:
            obj = json.loads(raw)
        except Exception:
            continue
        if not (isinstance(obj, dict) and obj.get('@type') == 'BreadcrumbList'):
            continue
        items = obj.get('itemListElement') or []
        if not items or not isinstance(items[-1], dict):
            continue
        if str(items[-1].get('name') or '').strip() == name:
            continue
        items[-1]['name'] = name
        new_block = '<script type="application/ld+json">\n%s\n</script>' % json.dumps(
            obj, ensure_ascii=False, indent=2)
        spans.append((sm.start(), sm.end(), new_block))
    if not spans:
        return src, False
    out = src
    for start, end, block in reversed(spans):
        out = out[:start] + block + out[end:]
    return out, True


def _build_deep_dive_html(d, own_slug=''):
    """构建「内容深度」区块 HTML：独有使用场景 / 实际示例 / FAQ，打掉模板化页过滤。"""
    if not isinstance(d, dict):
        return ''
    title = esc_html_py((d.get('title') or '').strip())
    parts = []
    parts.append('<!-- TOOLBOX-DEEP-DIVE -->')
    parts.append('<style>')
    parts.append(
        '.deep-dive{max-width:960px;margin:16px auto 0;padding:0;}\n'
        '.deep-dive > .card{margin-bottom:0;}\n'
        '@media(max-width:600px){.deep-dive{margin:14px auto 0;}}\n'
        '.deep-dive .dd-list{margin:8px 0 16px;padding-left:20px;}\n'
        '.deep-dive .dd-list li{margin:6px 0;line-height:1.75;}\n'
        '.deep-dive .dd-example{background:var(--card-bg,#fff);border:1px solid var(--border,#eee);border-radius:10px;padding:12px 14px;margin:8px 0 16px;}\n'
        '.deep-dive .dd-ex-title{font-weight:600;color:var(--tool-accent,#FF6B35);margin-bottom:6px;}\n'
        '.deep-dive .dd-ex-body{font-size:13px;line-height:1.85;color:var(--text,#333);word-break:break-word;}\n'
        '.deep-dive .dd-faq{margin:8px 0 4px;}\n'
        '.deep-dive .dd-faq dt{font-weight:600;margin-top:10px;color:var(--text,#333);}\n'
        '.deep-dive .dd-faq dd{margin:4px 0 0;font-size:13px;line-height:1.85;color:var(--text-muted,#666);}\n'
        '.deep-dive a.term-link{color:var(--tool-accent,#FF6B35);text-decoration:none;border-bottom:1px dashed currentColor;}\n'
        '.deep-dive a.term-link:hover{border-bottom-style:solid;}\n'
    )
    parts.append('</style>')
    parts.append('<section class="deep-dive" data-deep-dive="1">')
    parts.append('<div class="card">')
    parts.append('<h2>📚 深度解析：%s</h2>' % title)
    # §4.1.7：正文专业名词 → 站内工具页 / 指南页内链。
    # _lk 为整页共享状态：跨「场景 / 示例 / FAQ」统一计数去重 ⇒ 单页总上限 TERM_LINK_MAX_PER_PAGE。
    _lk = _term_link_state(own_slug)
    _sc = d.get('scenarios') or []
    if _sc:
        parts.append('<h3>💡 常见使用场景</h3>')
        parts.append('<ul class="dd-list">')
        for s in _sc:
            parts.append('<li>%s</li>' % linkify_terms(s, state=_lk))
        parts.append('</ul>')
    for e in (d.get('examples') or []):
        # 只有「<p><strong>输入：</strong>…」这种排版式正文才保留标签；
        # 其余含 < 的正文是代码样例/数学比较式（如 <div>、x < y），必须整体转义后显示。
        body = e.get('body', '')
        body_html = (linkify_terms_html(body, state=_lk)
                     if _DD_FMT_BODY_RE.search(body) else linkify_terms(body, state=_lk))
        _ex_i18n = ''
        if e.get('i18n'):
            _ex_i18n = ' data-i18n="%s" data-i18n-fb="%s"' % (
                e['i18n'], html.escape(e.get('body', ''), quote=True))
        parts.append('<div class="dd-example"><div class="dd-ex-title">%s</div><div class="dd-ex-body"%s>%s</div></div>'
                    % (linkify_terms(e.get('title', ''), state=_lk), _ex_i18n, body_html))
    _fq = d.get('faqs') or []
    if _fq:
        parts.append('<h3>❓ 常见问题（FAQ）</h3>')
        parts.append('<dl class="dd-faq">')
        for f in _fq:
            parts.append('<dt>%s</dt><dd>%s</dd>' % (linkify_terms(f.get('q', ''), state=_lk),
                                                   linkify_terms(f.get('a', ''), state=_lk)))
        parts.append('</dl>')
    parts.append('</div>')
    parts.append('</section>')
    return '\n'.join(parts)


_DEEP_DIVE_BLOCK_RE = re.compile(
    r'<!-- TOOLBOX-DEEP-DIVE -->\s*'
    r'<style>\s*\.deep-dive[\s\S]*?</style>\s*'
    r'<section class="deep-dive"[^>]*>[\s\S]*?</section>',
    re.I,
)


def _css_nonblocking(content):
    """仅把非关键 nav-menu.css 改为非阻塞加载。

    common.css 包含运行时注入的统一顶部导航样式。若将它异步加载，common.js
    可能先插入搜索框，导致首屏短暂显示浏览器默认的大输入控件。因此 common.css
    必须保持阻塞加载；只有二级菜单样式可以延后。

    幂等关键点：二次 build 时 content 已含 preload + <noscript><link rel=stylesheet>...</noscript>，
    若直接 re.sub 会再次匹配 noscript 内部的回退 stylesheet 并嵌套 <noscript>，破坏结构。
    故先 stash 所有 <noscript> 块（占位符保护），在块外安全替换阻塞 link，再还原 noscript。
    """
    nss = {}
    def _stash(m):
        k = '\x00NS%d\x00' % len(nss)
        nss[k] = m.group(0)
        return k
    # 旧构建产物把 common.css 写成 preload + noscript。先还原为普通 stylesheet，
    # 并移除对应的 noscript 回退，避免后续构建遗留重复标签。
    content = re.sub(
        r'<link rel="preload" as="style" href="([^"]*common\.css)" onload="this\.onload=null;this\.rel=\'stylesheet\'">\s*'
        r'<noscript><link rel="stylesheet" href="\1"></noscript>',
        r'<link rel="stylesheet" href="\1">',
        content,
    )
    c2 = re.sub(r'<noscript>.*?</noscript>', _stash, content, flags=re.S)

    def _repl(m):
        href = m.group(1)
        return ('<link rel="preload" as="style" href="%s" onload="this.onload=null;this.rel=\'stylesheet\'">\n'
                '<noscript><link rel="stylesheet" href="%s"></noscript>' % (href, href))

    c2 = re.sub(r'<link rel="stylesheet" href="([^"]*nav-menu\.css)">', _repl, c2)
    for k, v in nss.items():
        c2 = c2.replace(k, v)
    return c2


# 旧桩特征：<script>window.__tbq= ... </script><!-- TOOLBOX-API-STUB -->
_TOOLBOX_STUB_OLD_RE = re.compile(
    r'<script>window\.__tbq=[\s\S]*?</script>' + re.escape(TOOLBOX_API_STUB_MARKER)
)


def _upgrade_toolbox_api_stub(content):
    """把页面里任何内联形式的 ToolBox 桩（旧版或当前版），原地替换为外链引用。

    背景：外链化后 /js/toolbox-stub.js 由 _build.py 构建期生成，永远是最新版，
    故无需 __stubV 版本号判断；只要识别到内联桩即替换为外链引用即可。

    幂等：正则 _TOOLBOX_STUB_OLD_RE 仅匹配内联桩（<script>window.__tbq=...</script>）；
    已是外链形式（<script src=...）不匹配 → subn 返回 n=0 → 原样返回。
    时序等价：外链 <script src> 为阻塞式、位于 <head> 同位置，与原内联桩执行时机一致；
    common.js 为 defer，仍在桩之后执行，replayToolBoxQueue 回放机制不受影响。
    """
    if TOOLBOX_API_STUB_MARKER not in content:
        return content
    new_stub = TOOLBOX_API_STUB_EXT.rstrip('\n')
    # 必须用 lambda 传入替换串：stub 内含 \w、\( 等正则转义，直接作为模板会被 re 解析而报 bad escape
    new_content, n = _TOOLBOX_STUB_OLD_RE.subn(lambda _m: new_stub, content, count=1)
    return new_content if n else content


def fix_tool_pages_seo(tools, target_tools=None, report=True, existing_html_paths=None):
    """Post-process all tool pages: ensure h1, add breadcrumbs, related tools, structured data."""
    by_industry = {}
    for t in tools:
        ind = t['industry']
        by_industry.setdefault(ind, []).append(t)

    # 同分类（目录）分组：行业池不足 2 个时回退补相关工具，保证每页站内互链 ≥2。
    # 曾致 36 页 related 卡片 <2（含完全无块的页）⇒ crosslink 不达标，跨工具导流与 SEO 双失。
    by_catdir = {}
    for t in tools:
        by_catdir.setdefault(os.path.dirname(t['path']), []).append(t)

    # 预加载指南映射：工具 basename -> (指南相对路径, 标题)，用于工具页注入"使用指南"链接
    # 注意：basename 在同一行业外会重名（如 calc-1.html 存在于 42 个行业目录），
    # 仅按 basename 匹配会把「增值税计算使用指南」注入到消防/医疗等无关页面。
    # 因此额外构建「行业/basename」精确映射 GUIDE_MAP_IND，注入时优先命中。
    GUIDE_MAP = {}
    GUIDE_MAP_IND = {}
    GUIDE_INDS = {}          # basename -> set(已确认归属行业)，用于识别跨行业重名
    GUIDE_OWNERS = {}        # 指南相对路径 -> set(归属行业)，用于自愈历史错链
    _guide_json_path = os.path.join(ROOT, 'json', 'guides.json')
    if os.path.isfile(_guide_json_path):
        try:
            for _g in json.load(open(_guide_json_path, encoding='utf-8')):
                _gt = _g.get('tool')
                if _gt:
                    _title = _g.get('title', '') or ''
                    # 兜底：老指南生成器未带"使用指南"后缀时自动补，确保工具页注入文案统一
                    if _title and '使用指南' not in _title:
                        _title = _title + '使用指南'
                    GUIDE_MAP[_gt] = (_g.get('guide', ''), _title)
                    # 反查指南页正文里指向归属工具页的绝对 URL，得到精确行业归属
                    _gp = os.path.join(ROOT, (_g.get('guide', '') or '').replace('../../', ''))
                    if os.path.isfile(_gp):
                        try:
                            _gs = open(_gp, encoding='utf-8', errors='ignore').read()
                            for _m in re.finditer(
                                r'(?:https://chenguangwu\.github\.io)?/tools/([A-Za-z0-9_-]+)/([A-Za-z0-9_.-]+\.html)',
                                    _gs):
                                _gind, _gbase = _m.group(1), _m.group(2)
                                if _gbase == _gt:
                                    GUIDE_MAP_IND.setdefault(_gind + '/' + _gt, (_g.get('guide', ''), _title))
                                    GUIDE_INDS.setdefault(_gt, set()).add(_gind)
                                    _grel = (_g.get('guide', '') or '').replace('../../', '')
                                    GUIDE_OWNERS.setdefault(_grel, set()).add(_gind)
                                    break
                        except Exception:
                            pass
        except Exception:
            pass

    # 内容深度（content-depth）试点数据：it/ 等高频工具独有使用场景 / 示例 / FAQ
    DEEP_DIVE = {}
    _dd_path = os.path.join(ROOT, 'i18n', 'tools', 'content_deepdive.json')
    if os.path.isfile(_dd_path):
        try:
            DEEP_DIVE = json.load(open(_dd_path, encoding='utf-8'))
        except Exception:
            DEEP_DIVE = {}

    # 人工策划的「相关工具」覆盖表：tools/ 相对路径 -> 同类工具路径列表。
    # 默认逻辑是按行业随机取前 6 个，会出现「样本量计算器」推荐「提取电话号码」这类无关卡片；
    # 命中本表的页面改用策划列表，按功能/输入输出类型匹配（SEO-C）。
    CURATED_RT = {}
    _crt_path = os.path.join(ROOT, 'json', 'related-tools-curated.json')
    if os.path.isfile(_crt_path):
        try:
            _crt = json.load(open(_crt_path, encoding='utf-8'))
            CURATED_RT = {k: v for k, v in _crt.items() if not k.startswith('_')}
        except Exception:
            CURATED_RT = {}
    # 跨行业引用需要按路径查工具元数据（name/desc/icon）
    _tools_by_path = {t['path']: t for t in tools}
    # 相关工具卡指向「已合并的重定向存根」时，改写为 canonical 新址，并按新页权威
    # 数据刷新卡名/描述（2026-11-14）。重复页合并后历史 inline 卡片的 href 未同步：
    # 实测 322 张卡仍指向 6 个存根页；旧键在 slug-en.json 已无映射 ⇒ 英文态泄漏中文。
    _rt_redirect_cache = {}

    def _rt_canonical_abs(abs_target):
        """存根页 → canonical 目标绝对路径；非存根/无有效目标返回 None。"""
        if abs_target in _rt_redirect_cache:
            return _rt_redirect_cache[abs_target]
        _out = None
        try:
            with open(abs_target, encoding='utf-8', errors='ignore') as _fh:
                _head = _fh.read(1500)
            if 'TOOLBOX-REDIRECT' in _head:
                _m = re.search(
                    r'<link rel="canonical" href="https://chenguangwu\.github\.io/([^"]+)"',
                    _head)
                if _m:
                    _p = os.path.join(ROOT, _m.group(1))
                    if os.path.isfile(_p):
                        _out = _p
        except OSError:
            pass
        _rt_redirect_cache[abs_target] = _out
        return _out

    if existing_html_paths is None:
        existing_html_paths = {
            os.path.normpath(os.path.join(root, filename))
            for root, _, filenames in os.walk(TOOLS_DIR)
            for filename in filenames
            if filename.endswith('.html')
        }
    curated_applied = 0
    curated_missing = []

    fixed_h1 = 0
    fixed_h1_sem = 0
    fixed_bc = 0
    fixed_rt = 0
    fixed_rt_removed = 0
    fixed_rt_rebuilt = 0   # 全死链 ⇒ 重建为保证 ≥4 的相关工具块
    fixed_rt_topped = 0    # 已有块被删死链后 <4 张 ⇒ 保留原卡片并补齐到 4 张
    fixed_nav = 0
    dropped_crit = 0
    i18n_dir = os.path.join(ROOT, 'i18n', 'tools')
    _ind_cache = {}

    def _zh_title_of(ind, base):
        # 取 per-industry 字典 zh-CN.title（真实中文工具名）；懒加载并缓存。
        if ind not in _ind_cache:
            fp = os.path.join(i18n_dir, ind + '.json')
            try:
                _ind_cache[ind] = json.load(open(fp, encoding='utf-8')) if os.path.isfile(fp) else {}
            except Exception:
                _ind_cache[ind] = {}
        return _ind_cache[ind].get(base, {}).get('zh-CN', {}).get('title')

    def _zh_desc_of(rt):
        # 相关工具卡片描述：先走唯一权威源 scripts/tool_desc_source.py（i18n 非弱 desc →
        # intro → 人工精翻表 → 页面 meta → name），与分类页/搜索/首页/导航四处同源。
        # 旧实现只判「含中文」就返回，而 i18n 的 zh-CN.desc 常常就是标题本身
        # （如「成本（核算/分析/控制）方法」）→ 7913 张卡片 rt-desc 退化成工具名，导流文案等于没有。
        try:
            _auth = TDS.zh_desc(rt, max_len=80)
        except Exception:
            _auth = ''
        _nm = rt.get('name', '') or ''
        if _auth and _auth != _nm and _has_cjk(_auth):
            return _auth
        # 兜底：贪心取首个含中文候选（与搜索索引/hot-tools 同源修复），
        # 避免中文模式相关工具卡片显示英文 proper-noun（如 "Grace Score"）。
        # 候选优先级：i18n zh-CN.desc > zh-CN.intro > tools.json 自带 desc > 中文名；全无中文才回退英文原名。
        ind = rt.get('industry', 'it')
        base = (rt.get('file') or '').replace('.html', '')
        _zh_title_of(ind, base)            # 确保 i18n 缓存已加载
        zhe = (_ind_cache.get(ind, {}) or {}).get(base, {}) or {}
        zhe = zhe.get('zh-CN', {}) or {}
        for cand in (zhe.get('desc'), zhe.get('intro'), rt.get('desc', ''), rt.get('name', '')):
            if isinstance(cand, str) and _has_cjk(cand):
                return cand
        return rt.get('name', '')

    def _rt_desc_html(rt, max_len=50):
        """相关工具卡片的 rt-desc 文本（已转义）。

        四个历史缺陷（2026-11-14 实测）：
        1. 描述与工具名完全相同 ⇒ 卡片上下两行是同一个词（全站 9004 张，31.8%）。
           描述槽位没有信息量，故与 name 相同则返回空串。
        2. 硬截断 `[:50]` 不看句读 ⇒ 7671 张卡片停在半个词上（末字多为「器/算/化」）。
        3. 只在逗号/顿号处收口 ⇒ 卡片以「，」「、」结尾，像话没说完（实测 7137 张）。
           故只认句末标点（。！？；），找不到就硬切补「…」。
        4. 源描述本身以「：」结尾（后面本该跟列表）⇒ 卡片挂个冒号同样像没写完，
           统一换成「…」。
        """
        d = (_zh_desc_of(rt) or '').strip()
        nm = rt.get('name', '') or ''
        if not d or d == nm:
            return ''
        if len(d) > max_len:
            head = d[:max_len]
            cut = max([m.end() for m in re.finditer(r'[。！？；]', head)] or [0])
            if cut >= 15:
                d = head[:cut]
            else:
                # 硬切时去掉尾部悬空的标点，再补省略号，避免「…，」这类叠标点
                d = head.rstrip(' \t，、：；,;:') + '…'
        if d and d[-1] in '，、：,;:':
            d = d[:-1].rstrip() + '…'
        return esc_html_py(d)

    # 校验/错误提示串特征：这些是 JS 运行时提示，绝不能当 meta description
    # （曾导致 33 个页面 description 变成「误差范围必须 > 0」之类，搜索结果摘要不可读 → 零点击）
    _BAD_DESC_PAT = re.compile(
        r'(^\s*(请输入|请填写|请选择|请检查)|'
        r'必须\s*[>≥＞]|必须\s*[<≤＜]|必须大于|必须小于|必须等于|必须介于|'
        r'必须为正|必须为整数|不能为空|不可为空|不能为负|'
        r'格式错误|格式不正确|输入无效|参数无效|'
        r'至少需要\s*\d|至少\s*\d+\s*(个|位|项|条)|'
        r'个数必须相等|长度必须|超出范围|不在允许范围|'
        r'(值|参数|输入)\s*(有误|无效)$|^\s*(⚠️|❌)|'
        # 游戏/运行时提示文案（如「💰 余额耗尽！点击"重置"重新开始」）
        r'重新开始|点击此处|余额耗尽|游戏结束|再来一次|'
        r'抢跳|答对了|答错了|正确率是|本轮得分|'
        # JS 字符串拼接残留（如「行列式 |A| = '+fmt(d)+'」「第 '+(idx+1)+' 条」）
        r"'\s*\+\s*\(|\)\s*\+\s*'|\+\s*'\s*\+)"
    )

    def _strip_js_blocks(html):
        # 剔除 <script>/<style> 块：其中的字符串常量（错误提示、模板字面量）不是页面正文，
        # 不能被 extract_zh_desc 当作 description 来源。
        return re.sub(r'<(script|style)\b[\s\S]*?</\1\s*>', ' ', html, flags=re.I)

    _DESC_BOILER = '纯前端运行、数据不上传、无需注册，打开浏览器即可使用。'

    def _dedupe_desc_boiler(txt):
        """清理历史构建叠加的模板描述（2026-11-14）。

        老页面的 meta description 曾被写成「XX是一款免费的在线YY工具，」+ 旧描述 + 固定尾句，
        旧描述本身又含同一模板，逐轮构建后同一句模板出现两遍（全站 51 页）。
        这里只针对这两类已知模板片段去重，不改动页面自有文案。
        """
        s = (txt or '').strip()
        if not s:
            return s
        # 1) 固定尾句最多保留一次
        while s.count(_DESC_BOILER) > 1:
            s = s.replace(_DESC_BOILER, '', 1)
        # 2) 开头重复的「…是一款免费的在线…工具，」只保留一次
        m = re.match(r'^(.*?是一款免费的在线[^，。；]*?工具，)\1', s)
        if m:
            s = m.group(1) + s[m.end():]
        # 3) 清理去重后可能出现的连续标点
        s = re.sub(r'([，。；、])\1+', r'\1', s)
        s = s.replace('；。', '。')
        return s.strip()

    # 描述候选的低价值判定（2026-11-14）：正文 <p>/data-zh 里混杂标题、导航文案、FAQ 问句
    # 与生成器隐私套话；历史实现只判「含中文且够长」，导致 meta description 退化成
    # 「XX是一款免费的在线YY工具，🧮 XX。免费在线工具，纯前端处理…」名称重复 + 三连套话（实测 55 页）。
    _DESC_BOILER_PAT = re.compile(
        r'免费在线工具[，,]\s*纯前端处理|'
        r'专业计算[，,]\s*数据本地处理|'
        r'纯前端处理[，,]\s*数据不上传|'
        r'数据不上传[，,]\s*保护隐私安全|'
        r'本(?:开发|计算|在线)?工具(?:为|是)?(?:纯前端|本地)'
    )
    _DESC_NAV_PAT = re.compile(
        r'使用指南|深度解析|公式与标准|是做什么的|如何使用|^关于|^📖|^📚|^🔗'
    )

    def _desc_low_value(txt, name):
        """候选是否只是工具名/标题的复述（如 h2 data-zh「🧮 火锅食材分量计算器」）。"""
        a, b = _seo_skel(txt), _seo_skel(name or '')
        if not a or not b:
            return False
        return a == b or (a.startswith(b) and len(a) <= len(b) + 8)

    def _desc_candidate_ok(txt, name):
        return (not _DESC_BOILER_PAT.search(txt)
                and not _DESC_NAV_PAT.search(txt)
                and not _desc_low_value(txt, name)
                and not txt.endswith('？') and not txt.endswith('?'))

    def extract_zh_desc(content, t, industry, entry):
        # 中文优先 meta description 提取（2026-08-29 反转：目标用户以中文为主）。
        # 优先 per-industry 字典 zh-CN.intro/desc（零成本、有实质内容、不套话），
        # 其次页面首个含中文、非模板、非 JS 校验提示的 <p>，再次中文 h2，兜底中文标题 + 固定后缀。
        base = os.path.splitext(os.path.basename(t['path']))[0]
        zh_title = _zh_title_of(industry, base) or t.get('name') or ''
        if industry not in _ind_cache:
            fp = os.path.join(i18n_dir, industry + '.json')
            try:
                _ind_cache[industry] = json.load(open(fp, encoding='utf-8')) if os.path.isfile(fp) else {}
            except Exception:
                _ind_cache[industry] = {}
        _ind = _ind_cache.get(industry, {})
        zh = _ind.get(base, {}).get('zh-CN', {}) if isinstance(_ind, dict) else {}
        intro = zh.get('intro') or zh.get('desc') or ''
        # 部分历史 intro 以工具名开头（「债券定价计算器。输入面值…」），外层模板已加
        # 「名是一款免费的在线X工具，」，不剥掉会形成名称重复（实测 55 页）。
        intro = TDS.clean_zh_candidate(intro, zh_title)
        if re.search(r'[\u4e00-\u9fff]', intro or '') and len(intro.strip()) >= 8:
            return intro.strip()
        # 只在剔除 script/style 后的正文里找 <p>，避免抓到 JS 内的错误提示串
        body = _strip_js_blocks(content)
        paras = re.findall(r'<p[^>]*>([\s\S]*?)</p>', body)
        for p in paras:
            txt = re.sub(r'<[^>]+>', '', p).strip()
            txt = re.sub(r'\s+', ' ', txt)
            # 段落常以「工具名。真实说明」开头，去掉重复主语（外层模板已带名称）。
            txt = TDS.clean_zh_candidate(txt, zh_title)
            if '${' in txt or '<' in txt:
                continue
            if _BAD_DESC_PAT.search(txt):
                continue
            if not _desc_candidate_ok(txt, zh_title):
                continue
            # 跳过公式串（等号多但中文少，如「年折旧 = (n−k+1)/SYD × (C−S)」），
            # 公式不适合当 meta description（用户不可读）。
            if txt.count('=') >= 1 and len(re.findall(r'[\u4e00-\u9fff]', txt)) < 10:
                continue
            if re.search(r'[\u4e00-\u9fff]', txt) and len(txt) >= 8:
                return txt
        # 生成页正文经英文预渲染后，中文原文保存在 data-zh 属性里（2026-11-14）。
        # 正文没有中文 <p> 时优先取 data-zh，避免整页回落成「输入参数即可实时得出结果」的通用模板描述。
        # 注意：data-zh 按文档顺序排列，第一个常是 h2 标题（「🧮 火锅食材分量计算器」），
        # 必须用 _desc_candidate_ok 过滤，否则描述会退化成「模板 + 工具名 + 模板」。
        for attr in re.findall(r'data-zh="([^"]*)"', body):
            txt = re.sub(r'\s+', ' ', attr).strip()
            txt = TDS.clean_zh_candidate(txt, zh_title)
            if not txt or '${' in txt or '#' in txt:
                continue
            if len(re.findall(r'[\u4e00-\u9fff]', txt)) < 8:
                continue
            if _BAD_DESC_PAT.search(txt):
                continue
            if not _desc_candidate_ok(txt, zh_title):
                continue
            if txt.count('=') >= 1 and len(re.findall(r'[\u4e00-\u9fff]', txt)) < 10:
                continue
            return txt
        h2 = re.search(r'<h2[^>]*>([\s\S]*?)</h2>', body)
        if h2:
            txt = re.sub(r'<[^>]+>', '', h2.group(1)).strip()
            txt = re.sub(r'\s+', ' ', txt)
            if re.search(r'[\u4e00-\u9fff]', txt) and not _BAD_DESC_PAT.search(txt) \
                    and _desc_candidate_ok(txt, zh_title):
                return txt
        _ind_n = INDUSTRY_DEFS.get(industry, ('', industry))[1]
        return ('%s是一款免费的在线%s工具，输入参数即可实时得出结果；'
                '纯前端运行、数据不上传、无需注册，打开浏览器即可使用。' % (zh_title, _ind_n))

    for t in target_tools if target_tools is not None else tools:
        filepath = os.path.join(TOOLS_DIR, t['path'])
        if not os.path.exists(filepath):
            continue
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()

        # ------------------------------------------------------------------
        # ToolBox API 桩升级（2026-09-05）
        # 各生成器脚本（scripts/gen_*.py） historically 把「只覆盖 13 个无返回值方法」的旧桩
        # 硬编码进页面（存量 5000+）。页面内联脚本若在顶层调用 escHtml / formatNumber /
        # createTable 这类有返回值的纯函数，会因方法不存在抛 TypeError，整页功能直接不可用。
        # 此处在构建期把旧桩原地升级为含纯函数早期实现的新桩。
        # 注意：必须放在 `original = content` 之后——只有 content != original 才会写回磁盘。
        # 幂等：新桩自带 T.escHtml 指纹，已升级页面直接返回原内容。
        # ------------------------------------------------------------------
        original = content
        content = _upgrade_toolbox_api_stub(content)

        industry = t['industry']
        ind_def = INDUSTRY_DEFS.get(industry, ('🗂️', industry))
        ind_icon, ind_name = ind_def[0], ind_def[1]
        tool_name_esc = esc_html_py(t['name'])
        # 工具正文英文预渲染：把 -body.json 英文 title/intro 预渲染进静态 HTML（利于无 JS 首抓/英文 SEO）。
        # 已用 data-i18n 管理的手工页（含 6 个 Top + 其余 8 个）走原机制；其余生成页统一预渲染 +
        # 加 data-zh 保存中文原文，运行时 applyToolBody 对中文用户用 data-zh 还原，英文用户走 -body.json。
        slug = os.path.splitext(os.path.basename(t['path']))[0]
        entry = _load_tool_body(i18n_dir, industry, slug)
        key_prefix = '%s.%s' % (industry, slug)
        if ('data-i18n="%s.title"' % key_prefix) in content:
            # 已有 data-i18n 管理的手工页：走原机制（中文由 data-i18n-fb 还原）
            tool_title = (entry.get('title') or t.get('en') or tool_name_esc)
            tool_intro = (entry.get('intro') or t.get('ed') or '')
            content = _replace_data_i18n_text(content, key_prefix + '.title', tool_title)
            content = _replace_data_i18n_text(content, key_prefix + '.intro', tool_intro)
            content = _replace_h1_text(content, tool_title)
        else:
            # 生成页：预渲染英文 + data-zh 中文原文
            content = _prerender_tool_body(content, entry)

        # 1. Ensure h1 exists (idempotent)
        if '<h1' not in content:
            h1_tag = '\n<h1 class="sr-only">%s</h1>\n' % tool_name_esc
            content = content.replace('<body>', '<body>' + h1_tag, 1)
            fixed_h1 += 1

        # 1.5 h1 语义规范化（§4.1.7）：错配闭标签 / 无语义 h1 换中文名 / 多余可见 h1 降级
        _dd_entry = DEEP_DIVE.get(industry + '/' + slug) or {}
        content, _h1_sem = normalize_tool_h1(
            content, _zh_title_of(industry, slug), _dd_entry.get('title', ''))
        fixed_h1_sem += _h1_sem

        # 2. Add breadcrumb nav (idempotent via data-breadcrumb)
        if 'data-breadcrumb' not in content:
            bc_ind_url = 'tools/' + industry + '/index.html'
            bc_tool_dir = 'tools/' + os.path.dirname(t['path'])
            bc_href = os.path.relpath(bc_ind_url, bc_tool_dir).replace(os.sep, '/')
            bc_html = '\n<nav class="breadcrumb" aria-label="面包屑导航" data-breadcrumb="1">\n  <a href="../../index.html">首页</a>\n  <span class="bc-sep">‹</span>\n  <a href="%s">%s %s</a>\n  <span class="bc-sep">‹</span>\n  <span class="bc-current" aria-current="page">%s</span>\n</nav>\n' % (bc_href, ind_icon, ind_name, tool_name_esc)
            if '<div class="container">' in content:
                content = content.replace('<div class="container">', bc_html + '<div class="container">', 1)
            elif '<div class="card">' in content:
                content = content.replace('<div class="card">', bc_html + '<div class="card">', 1)
            else:
                content = content.replace('<body>', '<body>' + bc_html, 1)
            fixed_bc += 1
        else:
            # 已存在面包屑：刷新行业图标（根治历史 🔧 面包屑——行业图标已修正但旧面包屑因幂等跳过未更新）
            content = _refresh_breadcrumb_icon(content, ind_icon)

        # 2.3 工具页自身图标规范化：把 meta / h2 / 按钮 / JS 结果标题的旧图标写成语义推导图标。
        # （相关工具卡 rt-icon 不在此处理，由下方相关工具块刷新；图标位不含正文装饰性 emoji）
        _new_tool_icon = t.get('icon')
        _old_tool_icon = t.get('_meta_icon') or ''
        if _new_tool_icon and _old_tool_icon and _old_tool_icon != _new_tool_icon:
            content, _ni_hits = normalize_tool_icon_in_page(content, _old_tool_icon, _new_tool_icon)

        # 2.5 Add "使用指南" link (idempotent via data-guide-link)
        _tb = os.path.basename(t['path'])
        # 优先用「行业/basename」精确命中；若该 basename 已确认归属别的行业
        # （如 calc-1.html 属于 accounting），则不得回退到 basename 全局匹配，
        # 否则会把「增值税计算使用指南」注入消防 / 医疗等无关页面。
        _gitem = GUIDE_MAP_IND.get(industry + '/' + _tb)
        if not _gitem and _tb not in GUIDE_INDS:
            _gitem = GUIDE_MAP.get(_tb)

        def _guide_block(url, title):
            return ('<div class="tool-guide-link" data-guide-link="1">\n'
                    '  <a href="%s">📖 查看「%s」</a>\n'
                    '</div>') % (url, esc_html_py(title))

        if 'data-guide-link' not in content:
            if _gitem:
                _g_url, _g_title = _gitem
                if _g_url:
                    gl_html = '\n' + _guide_block(_g_url, _g_title) + '\n'
                    if '<div class="container' in content:
                        # 前缀匹配以兼容 V2 模板的 '<div class="container xxx">'（如 cb-wrap）
                        _cidx = content.find('<div class="container')
                        _cend = content.find('>', _cidx) + 1
                        content = content[:_cend] + gl_html + content[_cend:]
                    elif '<div class="card">' in content:
                        content = content.replace('<div class="card">', gl_html + '<div class="card">', 1)
        elif not _gitem and _tb in GUIDE_INDS and industry not in GUIDE_INDS[_tb]:
            # 清理：basename 已确认归属别的行业，但本页仍残留历史按 basename
            # 兜底注入的「使用指南」错链（如 general/calc-13 指向农业 calc-13
            # 指南）。本行业没有对应指南时不再保留，避免把用户带到无关指南。
            _blk = re.search(r'<div class="tool-guide-link"[^>]*>[\s\S]*?</div>\s*', content)
            if _blk:
                _hm = re.search(r'href="([^"]+)"', _blk.group(0))
                _cur_rel = re.sub(r'^(?:\.\./)+|^/', '', _hm.group(1)) if _hm else ''
                _owners = GUIDE_OWNERS.get(_cur_rel, set())
                if _cur_rel and _owners and industry not in _owners:
                    content = content.replace(_blk.group(0), '', 1)
        elif _gitem and _gitem[0]:
            # 自愈：历史构建在「跨行业重名」页面上按 basename 兜底注入过错链
            # （如 fitness/calc-2 → hydraulic 的 calc-2-guide.html）。注入本身幂等，
            # 不主动改写会永久残留。仅当「现有链接归属别行业」且「精确映射指向本行业
            # 的另一个指南文件」时才替换，避免误改人工指定的指南链接。
            _blk = re.search(r'<div class="tool-guide-link"[^>]*>[\s\S]*?</div>', content)
            if _blk:
                _hm = re.search(r'href="([^"]+)"', _blk.group(0))
                _cur_rel = re.sub(r'^(?:\.\./)+|^/', '', _hm.group(1)) if _hm else ''
                _want_rel = (_gitem[0] or '').replace('../../', '')
                _owners = GUIDE_OWNERS.get(_cur_rel, set())
                if _cur_rel and _cur_rel != _want_rel and _owners and industry not in _owners:
                    content = content.replace(_blk.group(0), _guide_block(_gitem[0], _gitem[1]), 1)

        # 3. Add BreadcrumbList structured data (idempotent)
        if 'BreadcrumbList' not in content:
            bc_json = '\n<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"首页","item":"https://chenguangwu.github.io/"},{"@type":"ListItem","position":2,"name":"%s","item":"https://chenguangwu.github.io/tools/%s/index.html"},{"@type":"ListItem","position":3,"name":"%s","item":"https://chenguangwu.github.io/%s"}]}\n</script>' % (ind_name, industry, esc_html_py(t['name']), t['url'])
            content = _inject_into_document_head(content, bc_json + '\n')

        # 3.5 Add shared tool runtime bootstrap (SW + theme + tool-intro interaction)
        clarity_block = '\n<script src="/js/analytics.js" defer></script>\n' + CLARITY_MARKER + '\n'
        runtime_block = '\n' + LANG_BOOT_BLOCK + '\n<script src="/js/tool-page-runtime.js" defer></script>\n' + TOOL_RUNTIME_MARKER + '\n'
        old_marker_pattern = re.compile(
            r'<!-- toolbox-theme-bootstrap -->\s*'
            r'<!-- toolbox-sw-register -->\s*'
            r'<script>.*?</script><script>.*?</script>\s*',
            re.S
        )

        # Ensure tool runtime script is loaded, while preserving compatibility with old inline bootstrap blocks.
        if not _head_contains(content, '/js/tool-page-runtime.js'):
            replaced = False
            if '<!-- toolbox-theme-bootstrap -->' in content and '<!-- toolbox-sw-register -->' in content:
                content, n = old_marker_pattern.subn(runtime_block, content, count=1)
                if n:
                    replaced = True
            if not replaced:
                content = _inject_into_document_head(content, runtime_block)

        # 3.5a Ensure early language bootstrap exists even when the runtime block was already present.
        if LANG_BOOT_MARK not in content:
            content = _inject_into_document_head(content, '\n' + LANG_BOOT_BLOCK + '\n')

        # 3.5b Add generic tool UX enhancement (copy/download bar, validation hint, input persistence, a11y)
        # 注：实际注入移到下方「写回前」(2337 附近)，因为在 2079–2336 的 head 重写流程里
        # 早注入的 <script> 会被覆盖；放最后一步注入可保证落盘且幂等。

        # 3.5 Add WebApplication structured data（按 script 块稳态覆盖，避免老版本多语言残留）
        app_cat_map = {
            'dev': 'DeveloperApplication', 'encode': 'DeveloperApplication',
            'text': 'DeveloperApplication', 'convert': 'UtilitiesApplication',
            'validator': 'UtilitiesApplication', 'reference': 'UtilitiesApplication',
            'calculator': 'UtilitiesApplication', 'math': 'UtilitiesApplication',
            'finance': 'FinanceApplication', 'game': 'GameApplication',
            'health': 'MedicalApplication',
            'image': 'MultimediaApplication', 'design': 'MultimediaApplication',
        }
        app_cat = app_cat_map.get(t['cat'], 'UtilitiesApplication')
        if t.get('path','').endswith('garden-calendar.html'):
            app_cat = 'LifestyleApplication'
        # 临床评分/分期页历史 meta cat 被误标 finance，导致 applicationCategory
        # 输出 FinanceApplication（2026-11-23 扫描 17 页）。这里按行业纠正；
        # 成本类（health/smoking-cost-calculator、tcm-pharmacy/tcm-pharmacoeconomics）
        # 语义上仍属财务，保留 FinanceApplication。
        if app_cat == 'FinanceApplication' and industry in {
                'cardiology', 'neurology', 'nephrology', 'urology',
                'psychiatry', 'hematology', 'rehabilitation'}:
            app_cat = 'MedicalApplication'
        # 中文优先：JSON-LD description 与 meta 描述同源取中文（extract_zh_desc），
        # 避免中文模式页面结构化数据里塞英文 t['desc']（与 meta/og 描述保持一致）
        # SEO 描述统一治理（2026-09-23 续）：提取真实中文描述后，若字符数 < 70
        # （Ahrefs desc too-short 阈值为 70 字符）则补真实价值句到 70-120 字符；
        # 与下方 meta description 同源同口径，保证 JSON-LD 与 head 元数据完全一致。
        _seo_desc_raw = _dedupe_desc_boiler(
            extract_zh_desc(content, t, industry, entry) or t.get('name') or '')
        _seo_desc_raw = _seo_desc_raw.replace('支持参数自定义、即时计算与结果解读。', '').rstrip()
        _seo_desc_raw = re.sub(r'。?可按本页参数完成「[^」]*」的快速估算与结果核对。', '', _seo_desc_raw).rstrip()
        if len(_seo_desc_raw) < 70:
            _d_base = os.path.splitext(os.path.basename(t['path']))[0]
            # 主语优先用真实工具名（中文、非公式）：_zh_title_of 在部分页面返回的是
            # 公式型标题（「工程应变（ε = (L − L₀) / L₀）」），拿它当主语会得到
            # 「公式是一款免费的在线X工具，…」的怪异描述（实测 86 页）。
            _name_c = t.get('name') or ''
            if re.search(r'[\u4e00-\u9fff]', _name_c) and not TDS.is_formula_only(_name_c):
                _d_name = _name_c
            else:
                _d_name = _zh_title_of(industry, _d_base) or _name_c
            _d_core = _seo_desc_raw.strip().rstrip('。')
            # 描述主体若重复工具名，先剥掉（模板已带「XX是一款…工具，」）
            _d_core = TDS.strip_name_prefix(_d_core, _d_name).strip().rstrip('。')
            # 主体已含隐私套话时不再叠加模板尾句，避免同一句出现两遍（实测 91 页）
            _d_core = re.sub(r'[，,；;]\s*纯前端运行[^。]*', '', _d_core)
            _d_core = re.sub(r'[，,；;]?\s*纯前端运行(?:、数据不上传)?[。.]?$', '', _d_core)
            _d_core = _d_core.rstrip('，,；;、 ')
            _d_bad = (bool(re.search(
                r'工作与生活中的相关计算与查询|相关计算与查询|帮助计算.{0,10}(指标|需求)|'
                r'相关日常任务|相关计算与查询需求', _d_core))
                # 公式串（等号多但中文少）不适合当描述；含等号但有足够中文的完整句
                # 仍是可读描述，不能一刀切（实测 445 页因此退回通用模板）。
                or (_d_core.count('=') >= 1
                    and len(re.findall(r'[\u4e00-\u9fff]', _d_core)) < 10)
                or _d_core == _d_name)
            if len(re.findall(r'[\u4e00-\u9fff]', _d_core)) >= 6 and not _d_bad \
                    and '是一款免费的在线' not in _d_core:
                _seo_desc_raw = ('%s是一款免费的在线%s工具，%s。'
                                 '纯前端运行、数据不上传、无需注册，打开浏览器即可使用。'
                                 % (_d_name, ind_name, _d_core))
            else:
                _seo_desc_raw = ('%s是一款免费的在线%s工具，输入参数即可实时得出结果；'
                                 '纯前端运行、数据不上传、无需注册，打开浏览器即可使用。'
                                 % (_d_name, ind_name))
        # 436（2026-11-16）：页面 meta / og / twitter / JSON-LD 的 description 不再保留
        # 生成器隐私尾句。卡片描述早已由 tool_desc_source.clean_zh_candidate 用同一正则
        # 清掉该句（json/tools.json 的 d 字段为 0），但历史构建源在三处主动把它拼回页面，
        # 造成 4022 页 description 尾部雷同、与卡片口径不一致。这里复用卡片同一正则统一
        # 收口：循环截掉 core 可能自带的同类尾句，只保留有效功能描述；隐私承诺仍在页面
        # 可见区与 footer 承载，不是信息丢失。截短后不足 70 字符则补真实价值句。
        for _tail_round in range(3):
            _no_tail = TDS._PRIVACY_TAIL_RE.sub('', _seo_desc_raw).rstrip('；;，, ')
            if _no_tail == _seo_desc_raw:
                break
            _seo_desc_raw = _no_tail
        # 描述过短时优先补该工具自己的真实使用场景（content_deepdive.scenarios），
        # 不再拼全站同一句模板尾巴（2026-11-21）。
        if len(_seo_desc_raw) < 70:
            _dd_slug = t['path'].replace('tools/', '').rsplit('.html', 1)[0]
            _dd_sc = (DEEP_DIVE.get(_dd_slug) or {}).get('scenarios') or []
            _extras = []
            if _dd_sc:
                _extras.append(str(_dd_sc[0]))
            _dd_ul = re.search(r'<ul class="dd-list">(.*?)</ul>', content, re.S)
            if _dd_ul:
                _extras.extend(re.findall(r'<li>(.*?)</li>', _dd_ul.group(1), re.S)[:3])
            for _cls in ('intro-scenes', 'intro-features'):
                _ul = re.search(r'<ul class="%s">(.*?)</ul>' % _cls, content, re.S)
                if _ul:
                    _extras.extend(re.findall(r'<li>(.*?)</li>', _ul.group(1), re.S)[:2])
            for _extra in _extras:
                if len(_seo_desc_raw) >= 70:
                    break
                _extra = re.sub(r'<[^>]+>', '', _extra).strip()
                _extra = re.sub(r'\s+', ' ', _extra).rstrip('。')
                if len(_extra) >= 8 and _extra[:8] not in _seo_desc_raw:
                    _seo_desc_raw = _seo_desc_raw.rstrip('。') + '。' + _extra
            # 无场景/特性列表可补的 76 页短描述（多为 55–69 字）：补一句真实产品能力，
            # 避免搜索结果只显示半句。只在此兜底触发，不污染已有 70+ 的页面。
            if not _seo_desc_raw.endswith(('。', '！', '？')):
                _seo_desc_raw += '。'
        # 最终兜底：上面模板+隐私尾句清洗可能把描述再次压到 70 字以下，
        # 在落盘前统一补足一次，确保 meta / og / twitter / JSON-LD 四处同源达标。
        # JSON-LD 中 description 必须是字面文本，不能沿用 HTML meta 的实体转义：
        # 否则 &quot; / &lt; / &amp; 会被搜索引擎当作正文显示（实测 48 页）。
        # 先还原实体，再交给 json.dumps 负责引号、反斜杠与控制字符转义。
        app_desc_ld = json.dumps(
            html.unescape(_clip_zh_desc(_seo_desc_raw, 150)), ensure_ascii=False)
        tool_name_ld = json.dumps(html.unescape(t['name']), ensure_ascii=False)
        app_json_block = '\n<!-- TOOLBOX-WEBAPP-LD -->\n<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"WebApplication","name":%s,"url":"https://chenguangwu.github.io/%s","applicationCategory":"%s","operatingSystem":"Any","browserRequirements":"Requires JavaScript","inLanguage":%s,"description":%s,"image":"https://chenguangwu.github.io/og-image.png","isAccessibleForFree":true,"offers":{"@type":"Offer","price":"0","priceCurrency":"CNY"}}\n</script>' % (tool_name_ld, t['url'], app_cat, json.dumps(I18N_LOCALES, ensure_ascii=False), app_desc_ld)

        def _replace_webapp_ld(src):
            # 注意：标记注释位于 <script> 之外，必须一并纳入匹配范围，
            # 否则旧注释会被留在原地、每次构建再插一个新注释（历史累积过 14 个）。
            # 前后换行统一归一，保证多次构建结果完全一致（幂等）。
            pattern = re.compile(
                r'(?:<!--\s*TOOLBOX-WEBAPP-LD\s*-->\s*)*'
                r'<script type="application/ld\+json">.*?</script>', re.S)
            matches = []
            for match in pattern.finditer(src):
                # 不能只匹配紧凑串 `"@type":"WebApplication"`：历史页存在缩进
                # 美化版 `"@type": "WebApplication"`，会被漏掉并再插一个新块，
                # 造成同页两个 WebApplication（实测 17 页）。改为解析 JSON 判断。
                sm = re.search(r'<script type="application/ld\+json">(.*?)</script>',
                               match.group(0), re.S)
                if not sm:
                    continue
                try:
                    obj = json.loads(sm.group(1))
                except Exception:
                    continue
                if isinstance(obj, dict) and obj.get('@type') == 'WebApplication':
                    matches.append(match)
            if not matches:
                return src, False

            # Remove all historical duplicates from the end, then put exactly
            # one normalized block back at the first block's original position.
            insert_at = matches[0].start()
            updated = src
            for index, match in reversed(list(enumerate(matches))):
                start = match.start()
                if index > 0 and start > 0 and updated[start - 1] == '\n':
                    start -= 1
                updated = updated[:start] + updated[match.end():]
            head = updated[:insert_at].rstrip('\n')
            tail = updated[insert_at:].lstrip('\n')
            return head + app_json_block + '\n' + tail, True

        content, app_ld_found = _replace_webapp_ld(content)
        if not app_ld_found:
            content = content.replace('</head>', app_json_block + '\n</head>', 1)
        content, _redundant_app_removed = _strip_redundant_app_ld(content)
        content = _associate_labels(content)
        content = _label_placeholder_controls(content)
        content = _fix_invalid_label_for(content)
        content = _ensure_main_role(content)
        content = _label_empty_tab_buttons(content)

        # 4. Add og:image / twitter:image (idempotent)
        if 'og:image' not in content:
            image_meta = '\n<meta property="og:image" content="https://chenguangwu.github.io/og-image.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="ToolBox - 5000+免费在线工具">\n<meta name="twitter:image" content="https://chenguangwu.github.io/og-image.png">\n<meta name="twitter:image:alt" content="ToolBox - 5000+免费在线工具">\n'
            content = content.replace('</head>', image_meta + '</head>', 1)
        # 已有 og:image 但缺 alt 的页面（历史页面 86 个）：单独补齐，避免重复整块注入。
        if 'og:image:alt' not in content:
            content = content.replace(
                '</head>',
                '<meta property="og:image:alt" content="ToolBox - 5000+免费在线工具">\n</head>', 1)
        if 'twitter:image:alt' not in content:
            content = content.replace(
                '</head>',
                '<meta name="twitter:image:alt" content="ToolBox - 5000+免费在线工具">\n</head>', 1)

        # 4.0 中文优先 <title>（2026-08-29 反转：目标用户以中文为主）。
        # 初始 <title> 渲染为中文（per-industry 字典 zh-CN.title 或中文名），英文标题存
        # <meta name="title-en"> 供前端 en-US 模式切回（见 js/i18n.js syncTitle）。
        # og:title / twitter:title 跟随中文。注意：title-en 注入到 I18N_HREFLANG_MARKER 之前，
        # 否则 inject_hreflang 会截断 marker→</head> 间内容导致丢失（已踩坑修复）。
        _seo_slug = _slug_of(t)
        _seo_override = EN_OVERRIDE.get(_seo_slug, {})
        _en_t = _seo_override.get('en')
        if not _en_t:
            # 38 个页面只有行业字典 en-US.title，没有 _en_override 条目；原先不会写
            # title-en，导致 EN 态 document.title 无法切换。此处从行业字典回退。
            _en_base = os.path.splitext(os.path.basename(t['path']))[0]
            _en_entry = ((_ind_cache.get(industry, {}) or {}).get(_en_base, {}) or {}).get('en-US', {}) or {}
            _en_title_fb = (_en_entry.get('title') if isinstance(_en_entry, dict) else '') or ''
            if _en_title_fb and not TDS.has_cjk(_en_title_fb):
                _en_t = _en_title_fb
        # 优先覆盖字典 ed；无覆盖时回落权威英文描述 TDS.en_desc（内含套话剥离 + CJK 防护）。
        # 关键修复：旧构建曾给「无覆盖页」注入退化 desc-en（如 "X - online utility on ToolBox."），
        # 而空 _en_desc 不会触发下方清理，导致退化串永久残留。此处补回退，确保每页 desc-en 非退化。
        _en_desc = _clean_en_desc(_seo_override.get('ed') or '')
        # 退化守卫：_en_override 的 ed 有 3,539 条被生成器写成了工具名（与 en 完全相同），
        # 直接采用会让 desc-en 与 title-en 重复、SEO 描述失去信息量。
        # 此类与标题相同或短于 20 字的 ed 一律视为无效，回落到 TDS.en_desc（
        # i18n en-US.intro → 人工精翻表 → _en_desc.json → 词典翻译，均为真实描述）。
        if _en_desc and _en_t and _en_desc.strip() == _en_t.strip():
            _en_desc = ''
        if _en_desc and len(_en_desc.strip()) < 20:
            _en_desc = ''
        if not _en_desc:
            _ed_fb = TDS.en_desc(t, max_len=160)
            if _ed_fb and not TDS.has_cjk(_ed_fb):
                if not (_en_t and _ed_fb.strip() == _en_t.strip()) and len(_ed_fb.strip()) >= 20:
                    _en_desc = _ed_fb
        _m_t = re.search(r'<title>([^<]*)</title>', content)
        _obsolete_meta_names = []
        if _en_t:
            _obsolete_meta_names.extend(('title-zh', 'title-en'))
        # 始终清理遗留 desc-en：空 _en_desc 时也要移除旧构建注入的退化串，避免残留
        _obsolete_meta_names.append('desc-en')
        if _obsolete_meta_names:
            # [^>]* 吃掉 content 之后可能追加的属性（如 data-page-node-id="..."）与自闭合 />，
            # 确保任何形态的历史 desc-en/title-en/title-zh 残留标签都被移除，避免重建后新旧双标签并存。
            content = _sub_in_document_head(
                r'[ \t]*<meta name="(?:%s)"[^>]*>[ \t]*\n?'
                % '|'.join(_obsolete_meta_names), '', content)

        # 标题块不再以 _en_t 为门控：非英文覆盖页同样需要中文 SEO 标题与社交标题
        # （原门控会让未进 _en_override.json 的工具页整块跳过，标题永久停留在旧值）。
        if _m_t:
            _base = os.path.splitext(os.path.basename(t['path']))[0]
            _zh_title = _zh_title_of(industry, _base) or t.get('name') or tool_name_esc
            # 残片标题（`公式` / `mod b` / `与 ∛x` / `≥ ħ / 2` 等历史自动派生残留）
            # → 回退到页面 h1 的纯工具名。
            if (_seo_is_fragment_title(_zh_title) and t.get('name')
                    and len(t['name']) > len(_zh_title) + 1):
                _zh_title = t['name']
            # SEO 标题增强（2026-09-23，老板批准）：纯工具名过短时追加干净功能修饰。
            # 仅影响 <title>/og:title/twitter:title 等 head 元数据；页面内可见的工具名
            # （h1 / 分类卡片 / 列表）保持不变（老板要求：分类内仍只显示纯工具名，否则太长不好看）。
            _seo_zh = ((_ind_cache.get(industry, {}) or {}).get(_base, {}) or {}).get('zh-CN', {}) or {}
            _zh_t = seo_tool_title(_zh_title, _seo_zh.get('intro') or '',
                                   _seo_zh.get('desc') or '', ind_name)
            content = content.replace(_m_t.group(0), '<title>%s</title>' % esc_once(_zh_t), 1)
            if _en_t:
                _en_full = _strip_seo_extra(_en_t)
                # 旧 title-zh/title-en/desc-en 已在一次 head 扫描中统一清理。
                _en_meta = '<meta name="title-en" content="%s">' % esc_once(_en_full)
                if I18N_HREFLANG_MARKER in content:
                    content = content.replace(I18N_HREFLANG_MARKER, _en_meta + '\n' + I18N_HREFLANG_MARKER, 1)
                else:
                    content = content.replace('</head>', _en_meta + '\n</head>', 1)
            # og:title / twitter:title 跟随中文。正则容忍标签带额外属性
            # （页面标注工具注入过 data-page-node-id="…"）并原样保留它们；
            # 同时修复历史源头损坏的 `content="content="…` 畸形标签（全站 1 例）。
            _og_t = esc_once(_zh_t)
            if 'content="content="' in content:
                content = content.replace('content="content="', 'content="')
            for _tag_attr in ('property="og:title"', 'name="twitter:title"'):
                # 只在真实 document head 内替换：早期版本用全文 re.sub(count=1)，
                # 会误命中内联 JS 里的字符串字面量（如 meta-tags-generator 的
                # L.push('<meta name="twitter:title" content="'+t+'">')），把工具的运行
                # 逻辑改写成硬编码 SEO 文案。head 内无该标签时 _sub_in_document_head
                # 原样返回，JS 保持不变。
                content = _sub_in_document_head(
                    r'<meta %s([^>]*?)content="[^"]*"([^>]*)>' % _tag_attr,
                    lambda m, a=_tag_attr: '<meta %s%scontent="%s"%s>' % (a, m.group(1), _og_t, m.group(2)),
                    content, count=1)

        # 4.1 Add meta description / og:title / og:description / twitter:* / canonical (idempotent, 补齐老模板工具页缺失的社交与 SEO 标签)
        # 锚点优先用 I18N_HREFLANG_MARKER，避免被 inject_hreflang 的 marker→</head> 截取逻辑丢弃注入的标签
        m_title = re.search(r'<title>([^<]*)</title>', content)
        page_title = m_title.group(1).strip() if m_title else tool_name_esc
        og_title = page_title[:-len(' - ToolBox')] if page_title.endswith(' - ToolBox') else page_title
        # 4.1a 中文优先 meta description（2026-08-29 反转：目标用户以中文为主）。
        # 初始 description 渲染为中文（优先 per-industry 字典 zh-CN.intro/desc，其次页面中文正文），
        # 英文描述存 <meta name="desc-en"> 供前端 en-US 切换（见 js/i18n.js syncDesc）。
        # 与 JSON-LD 同源：复用 _seo_desc_raw（已在上方统一补写到 70+ 字符），
        # 不再独立阈值补写，保证 head 元数据与结构化数据描述完全一致（§4.1.7）。
        # 【六轮修复 2026-09-23】清理老模板残留的「单引号」description 标签：
        # 部分页面源文件 head 是老单引号风格，自带一条偏短 description，位置在下方
        # 注入/覆写的规范双引号标签之前；搜索引擎取首个 → Ahrefs 仍报 too short
        # （全站已核实 15 页 tools + 其 zh-tw 派生页）。删除单引号形式，统一由下方逻辑注入规范标签。
        content = re.sub(r"<meta\s+name='description'[^>]*>\s*", '', content)
        _zh_desc_raw = _seo_desc_raw
        seo_desc = esc_once(_clip_zh_desc(_zh_desc_raw, 120))
        anchor = I18N_HREFLANG_MARKER if I18N_HREFLANG_MARKER in content else '</head>'
        seo_tags = ''
        if 'name="description"' not in content:
            seo_tags += '\n<meta name="description" content="%s">' % seo_desc
        else:
            # 已存在 description：强制覆写为中文（中文优先，确保爬虫首抓即中文）
            # 容忍 content 之后的其他属性（如运行时注入的 data-page-node-id），用 [^>]* 收尾；
            # 内层 replace 用函数式 repl，避免 seo_desc 含反斜杠（转义类工具）被当作正则转义
            content = re.sub(r'<meta name="description" content="[^"]*"[^>]*>',
                             lambda m: re.sub(r'content="[^"]*"', lambda mm: 'content="%s"' % seo_desc, m.group(0), count=1), content, count=1)
        if 'og:title' not in content:
            seo_tags += '\n<meta property="og:title" content="%s">' % esc_html_py(og_title)
        if 'og:description' not in content:
            seo_tags += '\n<meta property="og:description" content="%s">' % seo_desc
        else:
            content = re.sub(r'<meta property="og:description" content="[^"]*"[^>]*>',
                             lambda m: re.sub(r'content="[^"]*"', lambda mm: 'content="%s"' % seo_desc, m.group(0), count=1), content, count=1)
        # 英文描述存 desc-en（供 JS en-US 切换）：注入到 I18N_HREFLANG_MARKER 之前，
        # 否则 inject_hreflang 会截断 marker→</head> 间内容导致丢失（已踩坑修复）。
        if _en_desc:
            _en_d = '<meta name="desc-en" content="%s">' % esc_once(_en_desc[:160])
            if I18N_HREFLANG_MARKER in content:
                content = content.replace(I18N_HREFLANG_MARKER, _en_d + '\n' + I18N_HREFLANG_MARKER, 1)
            else:
                content = content.replace('</head>', _en_d + '\n</head>', 1)
        if 'twitter:title' not in content:
            seo_tags += '\n<meta name="twitter:title" content="%s">' % esc_html_py(og_title)
        if 'twitter:description' not in content:
            seo_tags += '\n<meta name="twitter:description" content="%s">' % seo_desc
        else:
            # 同上：仅改 document head，避免全文 re.sub 误伤内联 JS 字符串字面量。
            content = _sub_in_document_head(
                r'<meta name="twitter:description" content="[^"]*"[^>]*>',
                lambda m: re.sub(r'content="[^"]*"', lambda mm: 'content="%s"' % seo_desc, m.group(0), count=1),
                content, count=1)
        if 'rel="canonical"' not in content:
            seo_tags += '\n<link rel="canonical" href="https://chenguangwu.github.io/%s">' % t['url']
        if 'og:type' not in content:
            seo_tags += '\n<meta property="og:type" content="website">'
        if 'og:url' not in content:
            seo_tags += '\n<meta property="og:url" content="https://chenguangwu.github.io/%s">' % t['url']
        if 'twitter:card' not in content:
            seo_tags += '\n<meta name="twitter:card" content="summary">'
        if seo_tags:
            content = content.replace(anchor, seo_tags + '\n' + anchor, 1)

        # 4.5 Add baseline security response meta (idempotent, B5-08)
        if 'TOOLBOX-SECURITY' not in content:
            sec_meta = '\n<meta http-equiv="Referrer-Policy" content="strict-origin-when-cross-origin">\n<meta http-equiv="X-Content-Type-Options" content="nosniff">\n<meta http-equiv="Permissions-Policy" content="camera=(), microphone=(), geolocation=(), interest-cohort=()">\n<!-- TOOLBOX-SECURITY -->\n'
            content = content.replace('</head>', sec_meta + '</head>', 1)

        # 4.6 Load privacy data-management module (idempotent, B5-08)
        # 绝对路径 + defer：在 common.js（同步）之后执行，扩展 window.ToolBox.Privacy
        if 'TOOLBOX-PRIVACY-SCRIPT' not in content:
            priv_script = '\n<script src="/js/privacy.js" defer></script>\n<!-- TOOLBOX-PRIVACY-SCRIPT -->\n'
            content = content.replace('</head>', priv_script + '</head>', 1)

        # 4.7 Load privacy-first metrics collector (idempotent, B5-10)
        # 默认关闭（opt-in），仅记录匿名聚合事件，绝不向第三方发送数据
        if 'TOOLBOX-METRICS-SCRIPT' not in content:
            metrics_script = '\n<script src="/js/metrics.js" defer></script>\n<!-- TOOLBOX-METRICS-SCRIPT -->\n'
            content = content.replace('</head>', metrics_script + '</head>', 1)

        # 4.8 Load i18n engine + tool-page i18n runtime (idempotent, 多语言批次3)
        # i18n.js 暴露 window.I18n（自动 init：检测语言、应用 data-i18n、挂载切换器到 .nav）
        # tool-i18n.js 翻译公共框架（面包屑/相关工具/使用说明）+ 加载 per-industry 字典
        if 'TOOLBOX-I18N-SCRIPT' not in content:
            i18n_script = '\n<script src="../../js/i18n.js" defer></script>\n<script src="../../js/tool-i18n.js" defer></script>\n<!-- TOOLBOX-I18N-SCRIPT -->\n'
            content = content.replace('</head>', i18n_script + '</head>', 1)

        # 4.9 多语言 SEO：hreflang + og:locale（构建期常量，幂等，批次4）
        abs_url = 'https://chenguangwu.github.io/' + t['url']
        content = inject_hreflang(content, abs_url)

        # 5. Related tools section — 修剪模式（根治删除工具后残留死链，且不引入算法回归）
        #  - 已有块：仅删除指向「文件已不存在」的卡片（即被删工具的死链），保留历史相关工具选取；整块变空则移除整块
        #  - 无块：按行业生成（原逻辑），保持向后一致
        _rt_block_pat = re.compile(
            r'(?:<!--\s*相关工具\s*-->\s*)?<div class="related-tools"[^>]*>.*?</div>\s*</div>\s*',
            re.S
        )
        # 5a. 策划表命中：先整块移除旧的（可能是行业随机凑的无关卡片），再按策划列表重建
        _curated = CURATED_RT.get(t['path'])
        if _curated:
            _valid = []
            for _p in _curated:
                if _p == t['path']:
                    continue
                if _p not in _tools_by_path:
                    curated_missing.append('%s -> %s' % (t['path'], _p))
                    continue
                _valid.append(_tools_by_path[_p])
            if _valid:
                content = _rt_block_pat.sub('', content)
                rt_html = '<!-- 相关工具 -->\n<div class="related-tools" data-related-tools="1">\n  <h3 class="related-tools-title">🔗 相关工具</h3>\n  <div class="related-tools-grid">\n'
                rt_tool_dir = 'tools/' + os.path.dirname(t['path'])
                for rt in _valid:
                    rt_name = esc_html_py(rt['name'])
                    rt_desc = _rt_desc_html(rt)
                    rt_icon = rt.get('icon', '🛠️')
                    rt_href = os.path.relpath(rt['url'], rt_tool_dir).replace(os.sep, '/')
                    rt_html += '    <a href="%s" class="related-tool-card">\n      <span class="rt-icon">%s</span>\n      <span class="rt-info"><span class="rt-name">%s</span><span class="rt-desc">%s</span></span>\n    </a>\n' % (rt_href, rt_icon, rt_name, rt_desc)
                rt_html += '  </div>\n</div>\n'
                if '<div class="tool-intro' in content:
                    content = content.replace('<div class="tool-intro', rt_html + '<div class="tool-intro', 1)
                elif '<!-- /注意事项区块 -->' in content:
                    content = content.replace('<!-- /注意事项区块 -->', '<!-- /注意事项区块 -->\n' + rt_html, 1)
                elif '</div>\n</div>\n<script>' in content:
                    content = content.replace('</div>\n</div>\n<script>', '</div>\n</div>\n' + rt_html + '<script>', 1)
                else:
                    content = content.replace('</body>', rt_html + '</body>', 1)
                curated_applied += 1

        # 保证 ≥4 的相关工具：行业池不足则回退同分类（目录）兄弟，再不足回退全站。
        # 目的：DEV-PLAN §1.1 要求每页 ≥4 条跨工具内链（旧口径只保 ≥2，实测 241 页仍只有 2–3 条）。
        def _guarantee_rel(rel):
            rel = list(rel)
            if len(rel) >= 4:
                return rel
            seen = {t['url']} | {rt['url'] for rt in rel}
            for pool in (by_catdir.get(os.path.dirname(t['path']), []), tools):
                for rt in pool:
                    if len(rel) >= 6:
                        break
                    if rt['url'] in seen:
                        continue
                    seen.add(rt['url'])
                    rel.append(rt)
                if len(rel) >= 4:
                    break
            return rel

        # 已有块被删死链后只剩 2–3 张：保留原卡片（人工/策划选取优先），只做补齐到 4 张
        def _topup_cards(block, need):
            if need <= 0:
                return ''
            _d = 'tools/' + os.path.dirname(t['path'])
            seen = {t['url']}          # 统一成 'tools/<dir>/<slug>.html' 全路径，避免去重失效塞重复卡片
            for _m in re.finditer(r'<a href="([^"]+)" class="related-tool-card">', block):
                _h = _m.group(1)
                if _h.startswith('/tools/'):
                    seen.add(_h[1:])
                elif not _h.startswith('http'):
                    seen.add(os.path.normpath(os.path.join(_d, _h)).replace(os.sep, '/'))
            out = ''
            for pool in (by_industry.get(industry, []), by_catdir.get(os.path.dirname(t['path']), []), tools):
                for rt in pool:
                    if need <= 0:
                        break
                    if rt['url'] in seen:
                        continue
                    seen.add(rt['url'])
                    out += ('    <a href="%s" class="related-tool-card">\n'
                            '      <span class="rt-icon">%s</span>\n'
                            '      <span class="rt-info"><span class="rt-name">%s</span>'
                            '<span class="rt-desc">%s</span></span>\n    </a>\n') % (
                        os.path.relpath(rt['url'], _d).replace(os.sep, '/'),
                        rt.get('icon', '🛠️'),
                        esc_html_py(rt['name']),
                        _rt_desc_html(rt))
                    need -= 1
                if need <= 0:
                    break
            return out

        def _rt_html_of(rel):
            if not rel:
                return ''
            h = ('<!-- 相关工具 -->\n<div class="related-tools" data-related-tools="1">\n'
                 "  <h3 class=\"related-tools-title\">🔗 相关工具</h3>\n"
                 "  <div class=\"related-tools-grid\">\n")
            d = 'tools/' + os.path.dirname(t['path'])
            for rt in rel:
                h += ('    <a href="%s" class="related-tool-card">\n'
                      '      <span class="rt-icon">%s</span>\n'
                      '      <span class="rt-info"><span class="rt-name">%s</span>'
                      '<span class="rt-desc">%s</span></span>\n    </a>\n') % (
                    os.path.relpath(rt['url'], d).replace(os.sep, '/'),
                    rt.get('icon', '🛠️'),
                    esc_html_py(rt['name']),
                    _rt_desc_html(rt))
            h += '  </div>\n</div>\n'
            return h

        _rel_guar = _guarantee_rel(
            [rt for rt in by_industry.get(industry, []) if rt['url'] != t['url']][:6])
        _rt_html_guar = _rt_html_of(_rel_guar)

        def _rt_fix_redirect(_a, _target):
            """卡片目标为合并存根时，把 href 改写为 canonical 新址（幂等）。

            返回 (卡片 HTML, 新目标绝对路径)；后续按新目标刷新图标/名称/描述。
            """
            _canon = _rt_canonical_abs(_target)
            if not _canon:
                return _a, _target
            _new_href = os.path.relpath(_canon, os.path.dirname(filepath)).replace(os.sep, '/')
            _a = re.sub(r'href="[^"]*"', 'href="%s"' % _new_href, _a, count=1)
            return _a, _canon

        def _refresh_rt_block(block):
            """原位刷新一个相关工具块内所有卡片的图标/名称/描述（幂等）。

            同一页可能存在多个相关工具块（历史重复注入），而第 5 步只处理首个；
            真实数据里还有 `<!-- 相关工具 -->` 注释错位到公式卡上方的情况，
            导致块被漏处理、旧模板描述永久残留（实测 80 页双模板描述）。
            """
            def _rep(cm):
                _a = cm.group(0)
                _hm = re.search(r'href="([^"]+)"', _a)
                if not _hm:
                    return _a
                _target = os.path.normpath(os.path.join(os.path.dirname(filepath), _hm.group(1)))
                _a, _target = _rt_fix_redirect(_a, _target)
                _rt_obj = _tools_by_path.get(os.path.relpath(_target, TOOLS_DIR).replace(os.sep, '/'))
                if not _rt_obj:
                    return _a
                _cur_icon = _rt_obj.get('icon')
                if _cur_icon:
                    _a = re.sub(r'(<span class="rt-icon">)[^<]*(?=</span>)', r'\g<1>' + _cur_icon, _a, count=1)
                _new_name = esc_html_py(_rt_obj.get('name') or '')
                if _new_name:
                    _a = re.sub(r'(<span class="rt-name">)[^<]*(?=</span>)',
                                lambda m: m.group(1) + _new_name, _a, count=1)
                _a = re.sub(r'(<span class="rt-desc">)[^<]*(?=</span>)',
                            lambda m: m.group(1) + _rt_desc_html(_rt_obj), _a, count=1)
                return _a
            return re.sub(r'<a[^>]*class="related-tool-card"[^>]*>.*?</a>', _rep, block, flags=re.S)

        _rt_m = _rt_block_pat.search(content)
        if _rt_m:
            _block = _rt_m.group(0)
            _card_pat = re.compile(r'<a[^>]*class="related-tool-card"[^>]*>.*?</a>', re.S)
            _rtc = {'removed': 0}

            def _card_rep(cm):
                _a = cm.group(0)
                _hm = re.search(r'href="([^"]+)"', _a)
                if not _hm:
                    return _a
                _target = os.path.normpath(os.path.join(os.path.dirname(filepath), _hm.group(1)))
                _a, _target = _rt_fix_redirect(_a, _target)
                if _target in existing_html_paths:
                    # 刷新 rt-icon 为当前语义图标（根治历史 🔧 / 行业图标残留；幂等）。
                    # _target 相对 ROOT（tools/<industry>/<file>.html），而 _tools_by_path 的 key
                    # 相对 TOOLS_DIR（<industry>/<file>.html），需去掉 tools/ 前缀再查。
                    _rel_target = os.path.relpath(_target, TOOLS_DIR).replace(os.sep, '/')
                    _rt_obj = _tools_by_path.get(_rel_target)
                    if _rt_obj:
                        _cur_icon = _rt_obj.get('icon')
                        if _cur_icon:
                            _a = re.sub(r'(<span class="rt-icon">)[^<]*(?=</span>)', r'\g<1>' + _cur_icon, _a, count=1)
                        # 刷新名称与描述（2026-11-14）：修剪模式此前只换图标，历史卡片里的旧文案
                        # 永不更新——实测 80 页残留「XX是一款免费的在线YY工具，XX是一款免费的在线YY工具…」
                        # 的双模板描述。这里按权威描述源原位覆写，实现自愈且幂等。
                        _new_name = esc_html_py(_rt_obj.get('name') or '')
                        if _new_name:
                            _a = re.sub(r'(<span class="rt-name">)[^<]*(?=</span>)',
                                        lambda m: m.group(1) + _new_name, _a, count=1)
                        _new_desc = _rt_desc_html(_rt_obj)
                        _a = re.sub(r'(<span class="rt-desc">)[^<]*(?=</span>)',
                                    lambda m: m.group(1) + _new_desc, _a, count=1)
                    return _a
                _rtc['removed'] += 1
                return ''

            _new_block = _card_pat.sub(_card_rep, _block)
            # 去重：历史补齐曾因 href 归一口径不一致塞进重复卡片（同一 URL 出现两次），
            # 看起来 4 张实则 2 条内链。按归一化 URL 保留首次出现者。
            _dup_seen = set()
            _dup_rm = [0]

            def _card_dedup(cm):
                _h2 = re.search(r'href="([^"]+)"', cm.group(0))
                if not _h2:
                    return cm.group(0)
                _u = _h2.group(1)
                if _u.startswith('/tools/'):
                    _k2 = _u[1:]
                elif _u.startswith('http'):
                    return cm.group(0)
                else:
                    _k2 = os.path.normpath(os.path.join(os.path.dirname(filepath), _u)).replace(os.sep, '/')
                if _k2 in _dup_seen:
                    _dup_rm[0] += 1
                    return ''
                _dup_seen.add(_k2)
                return cm.group(0)

            _new_block = _card_pat.sub(_card_dedup, _new_block)
            _n_cards = len(_card_pat.findall(_new_block))
            if 'related-tool-card' not in _new_block:
                # 整块卡片全是死链：优先重建为保证 ≥2 的块（而不是直接删掉丢内链）
                if _rt_html_guar:
                    content = content.replace(_block, _rt_html_guar)
                    fixed_rt_rebuilt += 1
                else:
                    content = content.replace(_block, '')
                    fixed_rt_removed += 1
            elif _n_cards < 4 and _rt_html_guar:
                # 卡片数 <4 ⇒ 站内互链不足（旧口径只保 ≥2）：保留原卡片，补齐到 4 张
                _extra = _topup_cards(_new_block, 4 - _n_cards)
                if _extra:
                    _k = _new_block.rfind('  </div>\n</div>')
                    if _k >= 0:
                        _new_block = _new_block[:_k] + _extra + _new_block[_k:]
                        fixed_rt_topped += 1
                content = content.replace(_block, _new_block)
                fixed_rt_removed += _rtc['removed']
            else:
                # ≥4 张卡片的块此前只做去重计算却未回写，导致历史重复卡片永久残留。
                # 无论卡片数多少，只要去重/修链产生变化就必须写回（幂等）。
                if _new_block != _block:
                    content = content.replace(_block, _new_block)
                    fixed_rt_removed += _rtc['removed']
        else:
            related = _rel_guar   # 已保证 ≥2（行业池不足时回退同分类/全站）
            if related:
                rt_html = '<!-- 相关工具 -->\n<div class="related-tools" data-related-tools="1">\n  <h3 class="related-tools-title">🔗 相关工具</h3>\n  <div class="related-tools-grid">\n'
                rt_tool_dir = 'tools/' + os.path.dirname(t['path'])
                for rt in related:
                    rt_name = esc_html_py(rt['name'])
                    rt_desc = _rt_desc_html(rt)
                    rt_icon = rt.get('icon', '🛠️')
                    rt_href = os.path.relpath(rt['url'], rt_tool_dir).replace(os.sep, '/')
                    rt_html += '    <a href="%s" class="related-tool-card">\n      <span class="rt-icon">%s</span>\n      <span class="rt-info"><span class="rt-name">%s</span><span class="rt-desc">%s</span></span>\n    </a>\n' % (rt_href, rt_icon, rt_name, rt_desc)
                rt_html += '  </div>\n</div>\n'
                if '<div class="tool-intro' in content:
                    content = content.replace('<div class="tool-intro', rt_html + '<div class="tool-intro', 1)
                elif '<!-- /注意事项区块 -->' in content:
                    content = content.replace('<!-- /注意事项区块 -->', '<!-- /注意事项区块 -->\n' + rt_html, 1)
                elif '</div>\n</div>\n<script>' in content:
                    content = content.replace('</div>\n</div>\n<script>', '</div>\n</div>\n' + rt_html + '<script>', 1)
                    fixed_rt += 1
                else:
                    # 兜底锚点：正文容器收尾（一层或多层 </div>）之后、页面脚本之前。
                    # 生成页常见三层 </div>（tool-notes / card / container）才到 <script>，
                    # 旧三级锚点全部落空 ⇒ 该页永久无相关工具内链（跨工具导流 + SEO 双失）。
                    _m = re.search(r'(?:</div>\s*)+(?=<script)', content)
                    if _m:
                        content = content[:_m.end()] + '\n' + rt_html + content[_m.end():]
                        fixed_rt += 1
                    elif '</body>' in content:
                        # 最后兜底：小分类/特殊结构页（如 index、biz 生成页）四个锚点全落空时，
                        # 仍在正文收尾前插入，避免该页永久无相关工具内链（crosslink 缺口）。
                        content = content.replace('</body>', rt_html + '</body>', 1)
                        fixed_rt += 1

        # 5z. 所有相关工具块统一原位刷新（含第 5 步未处理的第二个块 / 注释错位块），
        #     清掉历史双模板描述与旧名称；幂等，不改变卡片选取与顺序。
        content = _rt_block_pat.sub(lambda m: _refresh_rt_block(m.group(0)), content)

        # 5zz. 删除重复的相关工具块（同页多块且卡片 href 集合完全相同）：
        #      历史重复注入会整块复制，保留一份即可，避免重复内链与重复文案。
        _rt_blocks = list(_rt_block_pat.finditer(content))
        if len(_rt_blocks) > 1:
            _seen_sets = set()
            _out, _pos = [], 0
            for _bm in _rt_blocks:
                # 406 批复核失败重做：按 href 集合去重，[A,B] 与 [B,A] 视作同一组，
                # 只删后出现的重复块，保留第一块原有卡片顺序。
                _hrefs = frozenset(re.findall(r'href="([^"]+)" class="related-tool-card"', _bm.group(0)))
                if _hrefs and _hrefs in _seen_sets:
                    _out.append(content[_pos:_bm.start()])
                    _pos = _bm.end()
                elif _hrefs:
                    _seen_sets.add(_hrefs)
            _out.append(content[_pos:])
            content = ''.join(_out)

        # 6. 内容深度块（content-depth 试点）：注入独有使用场景 / 示例 / FAQ，打掉模板化页过滤。
        #    幂等：先清除已有深度块（兼容旧构建无 marker 残留 / 重复注入），再注入，重跑构建不叠加。
        #    锚点三级回退：手工页「注意事项区块」→ 生成页「相关工具」(step5 注入) → 纯 JS 计算页兜底「</body>」(全页存在)。
        if _seo_slug in DEEP_DIVE:
            _dd_html = _build_deep_dive_html(DEEP_DIVE[_seo_slug], _seo_slug)
            # 绝大多数构建中配置与已提交 HTML 完全一致。先做快速精确
            # 命中，避免对约 5000 个完整页面反复执行三次删除正则再原样插回。
            if _dd_html and _dd_html not in content:
                # 用 lambda 作为 repl，避免 re.sub 把 deep-dive 内容里的反斜杠
                # 当作转义模板（如 \d、\n、\$ 等合法字符会触发 bad escape）。
                content, _dd_replaced = _DEEP_DIVE_BLOCK_RE.subn(
                    lambda m: _dd_html, content, count=1)
                if not _dd_replaced:
                    # 兼容 marker 缺失或旧版残片，保留原来的清理语义。
                    content = re.sub(r'<!-- TOOLBOX-DEEP-DIVE -->\s*', '', content)
                    content = re.sub(r'<style>\s*\.deep-dive[\s\S]*?</style>\s*', '', content)
                    content = re.sub(r'<section class="deep-dive"[^>]*>[\s\S]*?</section>\s*', '', content)
                    if '<!-- 注意事项区块 -->' in content:
                        _anchor = '<!-- 注意事项区块 -->'
                    elif '<!-- 相关工具 -->' in content:
                        _anchor = '<!-- 相关工具 -->'
                    else:
                        _anchor = '</body>'
                    # 必须取**最后一次**出现：页面内联 JS 的打印模板里常出现字面
                    # "</body></html>"（如 astigmatism-chart / amsler-grid-test 的
                    # 报告生成函数），它早于文档真正的 </body>；用 replace(..., 1)
                    # 会把深度解析块插进 JS 字符串，导致整段脚本 SyntaxError。
                    _ai = content.rfind(_anchor)
                    if _ai != -1:
                        content = content[:_ai] + _dd_html + '\n' + content[_ai:]

        # 7. 注入 critical CSS + 全站 2 级分类导航资源（幂等）。
        #    - common.css 保持阻塞，确保统一顶部搜索框不会无样式闪烁；
        #    - critical CSS 内联（common.css 首屏外壳子集），弱网首访立即可见、防 FOUC；
        #    - 以上两项与 nav-menu 注入解耦：nav-menu 仅在未注入时执行，
        #      critical/common.css 每次都按幂等规则处理，避免二次 build 因已含 nav-menu.js 被跳过。
        # 仅 nav-menu.css 阻塞 link → 非阻塞 preload + noscript 兜底。
        # 必须用 _css_nonblocking（先 stash 所有 <noscript> 回退块再替换块外阻塞 link），
        # 切勿用裸 re.sub：二次 build 时裸 re.sub 会再次匹配 noscript 内部的回退 stylesheet，
        # 嵌套 <noscript> 破坏结构（build13 曾因此损坏 4993 页）。
        content = _css_nonblocking(content)
        # critical CSS 瘦身（2026-09-05）：实测 scripts/critical_tool_css.txt 的 178 条选择器
        # 100% 被 css/common.css + css/nav-menu.css 覆盖，零条独有；且 _css_nonblocking()
        # 只把 nav-menu.css 改非阻塞、common.css 保持阻塞，首次渲染前必生效，删除无 FOUC 风险。
        # 故凡引用 common.css 的页面一律移除内联副本（每页省约 23KB，全站约 132MB）；
        # 未引用 common.css 的页面（ui/ 设计稿、重定向桩等）仍注入，作为兜底。
        # 幂等：二次 build 时已无 critical-css，'common.css' 分支自然跳过，不会重复删除。
        if 'common.css' in content:
            if 'id="critical-css"' in content:
                content = re.sub(
                    r'<style id="critical-css">[\s\S]*?</style>\s*', '', content, count=1)
                dropped_crit += 1
        elif ('id="critical-css"' not in content and CRITICAL_TOOL_CSS
              and '</head>' in content):
            _crit = '<style id="critical-css">\n%s\n</style>\n' % CRITICAL_TOOL_CSS
            content = content.replace('</head>', _crit + '</head>', 1)
        if 'js/nav-menu.js' not in content:
            nav_inject = (
                '<link rel="preload" as="style" href="/css/nav-menu.css" onload="this.onload=null;this.rel=\'stylesheet\'">\n'
                '<noscript><link rel="stylesheet" href="/css/nav-menu.css"></noscript>\n'
                '<script src="/js/industry-info.js" defer></script>\n'
                '<script src="/js/nav-menu.js" defer></script>\n'
            )
            if '</head>' in content:
                content = content.replace('</head>', nav_inject + '</head>', 1)
                fixed_nav += 1

        # 主内容地标：全站 4,772 页只有一个 <div class="container"> 且无 <main>，
        # 补 role="main" 供屏幕阅读器跳过导航直达正文（不改变任何布局）。
        if ('<main' not in content and 'role="main"' not in content
                and content.count('<div class="container"') == 1):
            content = content.replace(
                '<div class="container"', '<div class="container" role="main"', 1)

        # 3.5b Add generic tool UX enhancement (copy/download bar, validation hint, input persistence, a11y)
        ux_block = '\n<script src="/js/tool-ux.js" defer></script>\n<!-- TOOLBOX-TOOL-UX -->\n'
        if not _head_contains(content, '/js/tool-ux.js'):
            content = _inject_into_document_head(content, ux_block)

        # 3.5c UX-Q4 专项：共享体验组件库（自绘 SVG 图表 / 预设场景 / 历史记录 / 导出 / 分享链接 / 速查矩阵）。
        # 纯前端零依赖，页面按需调用；调用方必须用 typeof TBKit 守卫，否则无头 verify 沙箱（不加载外部脚本）
        # 会因 TBKit 未定义整页 ReferenceError。声明式挂载见 js/tool-kit.js 顶部注释。
        toolkit_block = '\n<script src="/js/tool-kit.js" defer></script>\n<!-- TOOLBOX-TOOL-KIT -->\n'
        if not _head_contains(content, '/js/tool-kit.js'):
            content = _inject_into_document_head(content, toolkit_block)

        # The editorial popular set gets a shared productivity layer. Keeping
        # the membership in gen_hot_tools.py makes homepage cards and page UX
        # impossible to drift apart.
        hot_ux_block = '\n<script src="/js/hot-tool-enhancements.js" defer></script>\n<!-- TOOLBOX-HOT-TOOL-UX -->\n'
        hot_ux_pattern = re.compile(
            r'\s*<script src="/js/hot-tool-enhancements\.js" defer></script>\s*'
            r'<!-- TOOLBOX-HOT-TOOL-UX -->\s*'
        )
        if t['url'] in HOT_TOOL_URL_SET:
            if not _head_contains(content, '/js/hot-tool-enhancements.js'):
                content = _inject_into_document_head(content, hot_ux_block)
        elif 'TOOLBOX-HOT-TOOL-UX' in content:
            content = hot_ux_pattern.sub('\n', content, count=1)

        # Keep analytics last so hreflang normalization cannot discard it.
        if not _head_contains(content, '/js/analytics.js'):
            content = _inject_into_document_head(content, clarity_block)

        # FAQPage 结构化数据与可见问答同步（构建期重算，防止旧模板漂移）。
        content, _faq_synced = _sync_faq_ld(content)
        content, _bc_synced = _sync_breadcrumb_ld(content)

        if content != original:
            with open(filepath, 'w', encoding='utf-8', newline='\n') as f:
                f.write(content)

    result = {
        'fixed_h1': fixed_h1,
        'fixed_h1_sem': fixed_h1_sem,
        'fixed_bc': fixed_bc,
        'fixed_rt': fixed_rt,
        'fixed_rt_removed': fixed_rt_removed,
        'fixed_rt_rebuilt': fixed_rt_rebuilt,
        'fixed_rt_topped': fixed_rt_topped,
        'fixed_nav': fixed_nav,
        'dropped_crit': dropped_crit,
        'curated_applied': curated_applied,
        'curated_missing': curated_missing,
        'curated_config': len(CURATED_RT),
    }
    if report:
        _report_tool_seo_result(result)
    return result


def _report_tool_seo_result(result):
    print('  h1 added: %d, h1 normalized: %d, breadcrumbs: %d, related tools: %d (recomputed), removed stale blocks: %d, nav injected: %d, rt rebuilt: %d, rt topped-up: %d' %
          (result['fixed_h1'], result.get('fixed_h1_sem', 0), result['fixed_bc'], result['fixed_rt'],
           result['fixed_rt_removed'], result['fixed_nav'],
           result.get('fixed_rt_rebuilt', 0), result.get('fixed_rt_topped', 0)))
    if result.get('dropped_crit'):
        print('  critical-css removed (redundant with common.css): %d pages' %
              result['dropped_crit'])
    if result['curated_config']:
        print('  curated related-tools: %d applied (config: %d)' %
              (result['curated_applied'], result['curated_config']))
        if result['curated_missing']:
            print('  [WARN] 策划表指向了不存在的工具（已跳过）:')
            for message in result['curated_missing'][:20]:
                print('    - ' + message)


def fix_tool_pages_seo_parallel(tools):
    """Rewrite distinct tool files concurrently while preserving stage order."""
    workers = _configured_build_workers(len(tools))
    if workers == 1:
        return fix_tool_pages_seo(tools)

    i18n_dir = os.path.join(ROOT, 'i18n', 'tools')
    for industry in {tool['industry'] for tool in tools}:
        _load_tool_body_file(i18n_dir, industry)
    existing_html_paths = {
        os.path.normpath(os.path.join(root, filename))
        for root, _, filenames in os.walk(TOOLS_DIR)
        for filename in filenames
        if filename.endswith('.html')
    }
    chunks = _round_robin_chunks(tools, workers)
    with ThreadPoolExecutor(max_workers=workers) as executor:
        futures = [
            executor.submit(
                fix_tool_pages_seo, tools, chunk, False, existing_html_paths)
            for chunk in chunks
        ]
        results = [future.result() for future in futures]

    combined = {
        'fixed_h1': sum(item['fixed_h1'] for item in results),
        'fixed_h1_sem': sum(item['fixed_h1_sem'] for item in results),
        'fixed_bc': sum(item['fixed_bc'] for item in results),
        'fixed_rt': sum(item['fixed_rt'] for item in results),
        'fixed_rt_removed': sum(item['fixed_rt_removed'] for item in results),
        'fixed_nav': sum(item['fixed_nav'] for item in results),
        'dropped_crit': sum(item['dropped_crit'] for item in results),
        'curated_applied': sum(item['curated_applied'] for item in results),
        'curated_missing': [message for item in results for message in item['curated_missing']],
        'curated_config': max(item['curated_config'] for item in results),
    }
    _report_tool_seo_result(combined)
    print('  parallel workers: %d' % workers)
    return combined

# 行业聚合页 meta description 覆盖（仅影响列出的行业；工具数为动态带入，避免下次 build 被模板覆盖）
CATEGORY_DESC_OVERRIDE = {
    'home': 'Home and Renovation tools: %d free online tools for room area, material estimates and renovation planning. Browse and use instantly—client-side, no upload.',
    'embedded': 'Embedded Systems tools: %d free online tool for bit, register and protocol calculations. Browse and use it instantly—client-side, no upload, no install.',
    'telecom': 'Telecommunications tools collection with %d free online tools for signal, RF and network calculations. Browse and launch instantly—client-side, no upload.',
}


def _has_cjk(s):
    """返回字符串是否含中日韩（中文）字符，用于判定工具名/描述的语言。

    实现委托 scripts/tool_desc_source.py —— 全站（分类页/搜索/首页/导航）共用一份，
    避免两份实现各自漂移导致描述又不一致。
    """
    return TDS.has_cjk(s)


def _is_weak_desc(desc, title):
    """判定中文描述是否只是标题重复或缺乏信息量，需要从 intro 取长描述。

    实现委托 scripts/tool_desc_source.py（同 _has_cjk）。
    """
    return TDS.is_weak_desc(desc, title)


def generate_category_indexes(tools):
    # 兄弟行业热门工具映射（供极小分类页补「相关工具」）：ind -> [{name,desc,icon,url}]
    _grp_siblings = {}
    try:
        _gdata = json.load(open(os.path.join(ROOT, 'json', 'industry-groups.json'), encoding='utf-8'))
        for _g in _gdata:
            _children = _g.get('children') or []
            for _c in _children:
                _k = _c.get('key')
                if not _k or _k in _grp_siblings:
                    continue
                _sib = []
                for _o in _children:
                    if _o.get('key') == _k:
                        continue
                    for _t in (_o.get('top') or [])[:2]:
                        _u = (_t.get('url') or '').lstrip('/')
                        if _u.startswith('tools/') and _u.endswith('.html'):
                            _sib.append({'name': _t.get('name', ''), 'desc': _t.get('desc', ''),
                                         'en': _t.get('en', ''), 'ed': _t.get('ed', ''),
                                         'icon': _t.get('icon', '🛠️'), 'url': _u})
                    if len(_sib) >= 4:
                        break
                if _sib:
                    _grp_siblings[_k] = _sib[:4]
    except Exception:
        pass
    # 兜底：分类不在任何 2 级分组（如 network）→ 用全站热门工具，保证极小分类页也有 ≥2 内链
    _hot_fallback = []
    try:
        for _h in json.load(open(os.path.join(ROOT, 'json', 'hot-tools.json'), encoding='utf-8'))[:8]:
            _u = (_h.get('u') or '').lstrip('/')
            if _u.startswith('tools/') and _u.endswith('.html'):
                _hot_fallback.append({'name': _h.get('n', ''), 'desc': _h.get('d', ''),
                                      'en': _h.get('en', ''), 'ed': _h.get('ed', ''),
                                      'icon': _h.get('ic', '🛠️'), 'url': _u})
    except Exception:
        pass
    """Generate index.html for each industry directory."""
    _en_path = os.path.join(ROOT, 'i18n', 'industry-en.json')
    _IND_EN = json.load(open(_en_path, encoding='utf-8')) if os.path.exists(_en_path) else {}
    by_industry = {}
    for t in tools:
        by_industry.setdefault(t['industry'], []).append(t)

    # 同义行业（相同 ind_name 对应多个 slug）时，索引页 title 加 slug 区分以避免重复 title
    name_to_inds = {}
    for _ind in by_industry:
        _nm = INDUSTRY_DEFS.get(_ind, ('🗂️', _ind))[1]
        name_to_inds.setdefault(_nm, set()).add(_ind)

    for ind, ind_tools in by_industry.items():
        ind_def = INDUSTRY_DEFS.get(ind, ('🗂️', ind))
        ind_icon, ind_name = ind_def[0], ind_def[1]
        ind_dir = os.path.join(TOOLS_DIR, ind)
        os.makedirs(ind_dir, exist_ok=True)

        ind_tools_sorted = sorted(ind_tools, key=hot_sort_key)
        count = len(ind_tools_sorted)
        en_name = _IND_EN.get(ind, ind_name)
        # 自动差异化 SEO 内容（scripts/category_auto_content.py）：基于该行业真实工具列表
        # 生成独一无二的 title / 中英文 description / 正文（栏目简介 + 核心功能 + FAQ）。
        # 全站 268 个分类页因此不再互为重复内容（修复 GSC 报的 Thin Content）。
        _names = [t['name'] for t in ind_tools_sorted]
        # 英文工具名列表：供分类页正文（.t-en 层）与英文 description 使用
        _names_en = [(t.get('en') or t['name']) for t in ind_tools_sorted]
        _seo = CAUTO.build_content(ind, ind_name, en_name, count, _names, _names_en)
        title = ('%s (%s) Tools Collection - ToolBox' % (en_name, ind)) if len(name_to_inds.get(ind_name, set())) > 1 else ('%s Tools Collection - ToolBox' % en_name)
        title_zh = _seo['title_zh']
        desc_meta = _seo['desc_en']
        desc_meta_zh = _seo['desc_zh']

        parts = []
        parts.append('<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n')
        parts.append('<meta charset="UTF-8">\n')
        parts.append('<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">\n')
        parts.append('<meta name="theme-color" content="#FF6B35">\n')
        parts.append('<meta http-equiv="Referrer-Policy" content="strict-origin-when-cross-origin">\n')
        parts.append('<meta http-equiv="X-Content-Type-Options" content="nosniff">\n')
        parts.append('<meta http-equiv="Permissions-Policy" content="camera=(), microphone=(), geolocation=(), interest-cohort=()">\n')
        parts.append('<!-- TOOLBOX-SECURITY -->\n')
        # 分类落地页的 toolbox 元数据（industry + slug=index）：js/tool-i18n.js 靠它定位
        # i18n/tools/en/<ind>/index.json（一页一字典）。缺这一行时 getIndustry() 为 null，
        # 字典恒不加载 ⇒ 卡片/FAQ 的简体文本在英文态无对应译文（第三层词典失效）。
        parts.append('<meta name="toolbox" content="cat=category,industry=%s,slug=index">\n' % ind)
        # 中文优先：初始 description/og:description 渲染中文（desc_meta_zh），
        # 英文描述存 desc-en 供前端 en-US 切换（见 js/i18n.js syncDesc）。
        parts.append('<meta name="description" content="%s">\n' % esc_html_py(desc_meta_zh))
        parts.append('<meta name="title-en" content="%s">\n' % esc_html_py(title))
        parts.append('<meta name="desc-en" content="%s">\n' % esc_html_py(desc_meta))
        parts.append('<meta name="robots" content="index,follow">\n')
        parts.append('<meta property="og:title" content="%s">\n' % esc_html_py(title_zh))
        parts.append('<meta property="og:description" content="%s">\n' % esc_html_py(desc_meta_zh))
        parts.append('<meta property="og:type" content="website">\n')
        parts.append('<meta property="og:url" content="https://chenguangwu.github.io/tools/%s/index.html">\n' % ind)
        parts.append('<meta property="og:site_name" content="ToolBox">\n')
        parts.append('<meta property="og:image" content="https://chenguangwu.github.io/og-image.png">\n')
        parts.append('<meta property="og:image:width" content="1200">\n')
        parts.append('<meta property="og:image:height" content="630">\n')
        parts.append('<meta property="og:image:alt" content="ToolBox - 5000+免费在线工具">\n')
        parts.append('<meta name="twitter:card" content="summary_large_image">\n')
        parts.append('<meta name="twitter:title" content="%s">\n' % esc_html_py(title_zh))
        parts.append('<meta name="twitter:description" content="%s">\n' % esc_html_py(desc_meta_zh))
        parts.append('<meta name="twitter:image" content="https://chenguangwu.github.io/og-image.png">\n')
        parts.append('<meta name="twitter:image:alt" content="ToolBox - 5000+免费在线工具">\n')
        parts.append('<title>%s</title>\n' % esc_html_py(title_zh))
        parts.append('<link rel="canonical" href="https://chenguangwu.github.io/tools/%s/index.html">\n' % ind)
        parts.append('<link rel="icon" type="image/svg+xml" href="/favicon.svg">\n')
        # critical CSS 不再内联：其规则 100% 被下方阻塞加载的 common.css 覆盖（详见 2804 行注释）。
        parts.append('<link rel="stylesheet" href="../../css/common.css">\n')
        if '/js/analytics.js' not in ''.join(parts):
            parts.append('<script src="/js/analytics.js" defer></script>\n')
            parts.append(CLARITY_MARKER + '\n')
        parts.append(TOOLBOX_API_STUB_EXT)
        parts.append('<script src="../../js/common.js" defer></script>\n')
        parts.append('<script src="/js/tool-page-runtime.js" defer></script>\n')
        parts.append(TOOL_RUNTIME_MARKER + '\n')
        parts.append('<script src="../../js/i18n.js" defer></script>\n')
        parts.append('<script src="../../js/tool-i18n.js" defer></script>\n')
        # 全站 2 级分类导航（顶部菜单 + 下拉面板 + 移动抽屉）
        parts.append('<link rel="preload" as="style" href="/css/nav-menu.css" onload="this.onload=null;this.rel=\'stylesheet\'">\n')
        parts.append('<noscript><link rel="stylesheet" href="/css/nav-menu.css"></noscript>\n')
        parts.append('<script src="/js/industry-info.js" defer></script>\n')
        parts.append('<script src="/js/nav-menu.js" defer></script>\n')
        parts.append('<script src="/js/category-index.js" defer></script>\n')
        # 多语言 SEO：hreflang + og:locale（构建期常量，批次4）
        parts.append(build_hreflang_block('https://chenguangwu.github.io/tools/%s/index.html' % ind))
        # CollectionPage structured data
        parts.append('<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"CollectionPage","name":"%s工具","url":"https://chenguangwu.github.io/tools/%s/index.html","description":"%s"}\n</script>\n' % (esc_html_py(ind_name), ind, esc_html_py(desc_meta_zh)))
        # BreadcrumbList structured data
        parts.append('<script type="application/ld+json">\n{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"首页","item":"https://chenguangwu.github.io/"},{"@type":"ListItem","position":2,"name":"%s","item":"https://chenguangwu.github.io/tools/%s/index.html"}]}\n</script>\n' % (esc_html_py(ind_name), ind))
        # FAQPage 结构化数据：与页面可见 FAQ 文本一致，强化索引信号（全站覆盖）
        parts.append(CAUTO.faq_ld(_seo, count))
        parts.append('</head>\n<body>\n')
        parts.append('<h1 class="sr-only tb-bi"><span class="t-zh">%s %s工具</span><span class="t-en">%s %s Tools</span></h1>\n' % (ind_icon, esc_html_py(ind_name), ind_icon, esc_html_py(en_name)))
        # Breadcrumb
        parts.append('<nav class="breadcrumb" aria-label="面包屑导航">\n  <a href="../../index.html" data-i18n="bc.home" data-i18n-fb="首页">首页</a>\n  <span class="bc-sep">‹</span>\n  <span class="bc-current tb-bi" aria-current="page">%s <span class="t-zh">%s</span><span class="t-en">%s</span></span>\n</nav>\n' % (ind_icon, esc_html_py(ind_name), esc_html_py(en_name)))
        # Nav
        parts.append('<div class="nav">\n  <a href="../../index.html">← ToolBox</a>\n  <span class="tb-bi">/ <span class="t-zh">%s工具</span><span class="t-en">%s Tools</span></span>\n  <button class="theme-btn" onclick="ToolBox.toggleToolTheme()" aria-label="切换主题" title="切换主题" data-i18n-aria="nav.theme" data-i18n-title="nav.theme">🌙</button>\n</div>\n' % (esc_html_py(ind_name), esc_html_py(en_name)))
        # Content
        parts.append('<div class="container" role="main">\n  <div class="card">\n')
        parts.append('    <h2 class="tb-bi">%s <span class="t-zh">%s工具</span><span class="t-en">%s Tools</span></h2>\n' % (ind_icon, esc_html_py(ind_name), esc_html_py(en_name)))
        parts.append('    <p style="font-size:13px;color:var(--text-muted);margin-bottom:16px;"><span data-i18n="cat.total_prefix" data-i18n-fb="共">共</span> %d<span data-i18n="cat.total_suffix" data-i18n-fb="个免费在线工具">个免费在线工具</span></p>\n' % count)
        parts.append('    <div class="category-tool-list" data-ind="%s">\n' % ind)
        index_ref_dir = 'tools/' + ind
        # 加载本行业中文 i18n 字典，供分类页卡片 .t-zh 描述使用
        i18n_path = os.path.join(ROOT, 'i18n', 'tools', '%s.json' % ind)
        ind_i18n = json.load(open(i18n_path, encoding='utf-8')) if os.path.exists(i18n_path) else {}

        for t in ind_tools_sorted:
            # 静态双语链接：href + 中文名/中文描述（SEO 锚文本与可见描述，繁体页由 OpenCC 自动转繁体）
            # + 英文名/英文描述（英文态开箱即用，不依赖 js/category-index.js 的 fetch 增强）；
            # 图标等装饰仍由 js/category-index.js 运行时 fetch json/industry-<ind>.json 补齐。
            _zh_name = TDS.slug_name(t)
            # 统一走权威描述源（与 tools.json 的 d、顶部导航卡片同源），
            # 保证分类页 / 搜索 / 首页 / 导航四处展示的描述完全一致
            _zh_desc = TDS.zh_desc(t, max_len=100)
            if _is_weak_desc(_zh_desc, _zh_name):         # 仍弱 → 回退中文名
                _zh_desc = _zh_name
            # 英文层同样构建期内联（不依赖 js/category-index.js 的 fetch 增强）：
            # 名称取 t['en']，缺失英文名时回退权威英文描述；描述取 TDS.en_desc（与 tools.json 的 ed 同源）。
            # 与 .t-zh/.t-zh-desc 一样由 css 的 html[lang] 规则切换显隐，双语不退化。
            _en_name = (t.get('en') or '').strip()
            if not _en_name or TDS.has_cjk(_en_name):
                _en_name = TDS.en_desc(t, max_len=40)
            # 分类卡片不做源文本截断：描述保留完整句子，视觉上限行交给 CSS .t-en-desc 的 -webkit-line-clamp。
            _en_desc = TDS.en_desc(t)
            _en_name = _en_name if not TDS.has_cjk(_en_name) else ''
            _en_desc = _en_desc if not TDS.has_cjk(_en_desc) else ''
            tool_href = os.path.relpath(t['url'], index_ref_dir).replace(os.sep, '/')
            parts.append('      <a href="%s" class="cat-tool"><span class="t-zh">%s</span><span class="t-en t-en-name">%s</span><span class="t-zh-desc">%s</span><span class="t-en t-en-desc">%s</span></a>\n' % (tool_href, esc_html_py(_zh_name), esc_html_py(_en_name), esc_html_py(_zh_desc), esc_html_py(_en_desc)))
        parts.append('    </div>\n  </div>\n')
        # 极小分类（工具数 <3）：分类页自身站内互链 <2，crosslink 不达标且页面单薄。
        # 补一组「相关工具」卡片（同 2 级分组下兄弟行业的热门工具）——是真实导航，不是凑数链接。
        # 双语：外层 tb-bi 容器内 .t-zh/.t-en 由 css/common.css 的 html[lang] 规则切换显隐，
        # 避免英文态（?lang=en-US）分类页的相关工具卡片仍显示中文（1026 批）。
        _sib_tools = (_grp_siblings.get(ind) or [h for h in _hot_fallback if not h['url'].startswith('tools/%s/' % ind)][:4])
        if count < 3 and _sib_tools:
            _tools_by_url = {t['url']: t for t in tools}
            parts.append('<!-- 相关工具 -->\n<div class="related-tools tb-bi" data-related-tools="1">\n  <h3 class="related-tools-title"><span class="t-zh">🔗 相关工具</span><span class="t-en">🔗 Related Tools</span></h3>\n  <div class="related-tools-grid">\n')
            for _s in _sib_tools:
                _href = os.path.relpath(_s['url'], index_ref_dir).replace(os.sep, '/')
                _rt = _tools_by_url.get(_s['url']) or {}
                _rt_en_name = (_rt.get('en') or _s.get('en') or '').strip()
                if not _rt_en_name or TDS.has_cjk(_rt_en_name):
                    _rt_en_name = TDS.en_desc(_rt, max_len=40) if _rt else ''
                _rt_en_desc = (_s.get('ed') or '').strip()
                if not _rt_en_desc and _rt:
                    _rt_en_desc = TDS.en_desc(_rt)
                if TDS.has_cjk(_rt_en_name):
                    _rt_en_name = ''
                if TDS.has_cjk(_rt_en_desc):
                    _rt_en_desc = ''
                parts.append('    <a href="%s" class="related-tool-card">\n      <span class="rt-icon">%s</span>\n      <span class="rt-info"><span class="rt-name"><span class="t-zh">%s</span><span class="t-en">%s</span></span><span class="rt-desc"><span class="t-zh">%s</span><span class="t-en">%s</span></span></span>\n    </a>\n'
                             % (_href, _s.get('icon', '🛠️'), esc_html_py(_s.get('name', '')), esc_html_py(_rt_en_name), esc_html_py(_s.get('desc', ''))[:50], esc_html_py(_rt_en_desc)))
            parts.append('  </div>\n</div>\n')
        # SEO intro
        parts.append('  <div class="tool-intro open">\n    <div class="tool-intro-header"><span class="intro-icon-wrap"><span class="intro-icon">📖</span><span class="t-zh">关于「%s工具」</span><span class="t-en">About %s Tools</span></span><span class="arrow">▼</span></div>\n' % (esc_html_py(ind_name), esc_html_py(en_name)))
        parts.append('    <div class="tool-intro-body">\n')
        # 差异化正文：栏目简介 + 核心功能与适用场景 + 常见问题（全站自动生成）
        parts.append(CAUTO.render_body(_seo, count))
        parts.append('    </div>\n  </div>\n')
        parts.append('</div>\n')
        parts.append('</body>\n</html>\n')

        index_path = os.path.join(ind_dir, 'index.html')
        with open(index_path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(''.join(parts))

    print('  Generated %d category index pages' % len(by_industry))
    return list(by_industry.keys())


def fix_hot_tools_desc():
    """首页热门工具 json/hot-tools.json 的 d(中文描述) 字段，在多个候选里优先取「含中文」者，
    避免中文模式热门卡片显示英文描述（与 generate_split_jsons 搜索索引的 d 字段同源修复）。
    候选优先级：i18n zh-CN.desc > zh-CN.intro > tools.json 自带 desc > 中文名(n)；
    仅当全部无中文时才回退英文原名。分析字段(imp/clk/ctr/pos)与 en/ed 保持不变。幂等。"""
    hp = os.path.join(ROOT, 'json', 'hot-tools.json')
    if not os.path.isfile(hp):
        return
    try:
        hot = json.load(open(hp, encoding='utf-8'))
    except Exception:
        return
    if not isinstance(hot, list):
        return
    # tools.json 自带 desc（按 url 索引），作为候选源之一
    tmap = {}
    try:
        for t in json.load(open(TOOLS_JSON_FILE, encoding='utf-8')):
            tmap[t.get('url', '')] = t
    except Exception:
        pass
    _i18n_cache = {}
    def _load_ind_i18n(ind):
        if ind not in _i18n_cache:
            fp = os.path.join(ROOT, 'i18n', 'tools', ind + '.json')
            try:
                _i18n_cache[ind] = json.load(open(fp, encoding='utf-8')) if os.path.isfile(fp) else {}
            except Exception:
                _i18n_cache[ind] = {}
        return _i18n_cache[ind]
    changed = 0
    for t in hot:
        if not isinstance(t, dict):
            continue
        u = t.get('u', '')
        slug = u.split('/')[-1].replace('.html', '')
        ind = t.get('i', 'it')
        zh = (_load_ind_i18n(ind).get(slug, {}) or {}).get('zh-CN', {}) or {}
        tools_desc = (tmap.get(u, {}) or {}).get('desc', '') or ''
        _d = ''
        for cand in (zh.get('intro'), zh.get('desc'), tools_desc, t.get('n', '')):
            if isinstance(cand, str) and _has_cjk(cand):
                _d = cand
                break
        if not _d:
            _d = t.get('n', '')
        if _d and _d != t.get('d', ''):
            t['d'] = _d
            changed += 1
    if changed:
        with open(hp, 'w', encoding='utf-8', newline='\n') as f:
            json.dump(hot, f, ensure_ascii=False, indent=2)
        print('Fixed %d hot-tools.json descriptions (d -> Chinese)' % changed)
    else:
        print('hot-tools.json descriptions already Chinese (%d entries)' % len(hot))


def generate_hot_tools():
    """Build the curated homepage hot-tool list from the fresh tools index."""
    script = os.path.join(ROOT, 'scripts', 'gen_hot_tools.py')
    print('\nGenerating curated hot tools:')
    try:
        subprocess.run([sys.executable, script], cwd=ROOT, check=True)
    except subprocess.CalledProcessError as exc:
        raise SystemExit('Hot tools build failed: %s' % exc)


def ensure_og_image_dimensions():
    """给所有带 og:image 的静态页补齐 1200x630 尺寸声明（2026-11-22）。

    全站 og:image 统一为 og-image.png（1200×630）。缺 width/height 时，
    Facebook/LinkedIn/Slack 等平台需要先下载图片才能确定比例，首屏卡片
    可能被裁切或延迟渲染；补上后分享卡片稳定显示为大图。只处理源页面，
    zh-tw/ 在随后生成时自然继承。
    """
    skip_dirs = {'.git', 'node_modules', 'zh-tw', '_en-i18n', '_site', 'dist'}
    changed = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in skip_dirs]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, encoding='utf-8') as f:
                    txt = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            if 'TOOLBOX-REDIRECT' in txt or 'http-equiv="refresh"' in txt:
                continue
            m = re.search(r'<meta\b[^>]*property="og:image"[^>]*>', txt, re.I)
            if not m:
                continue
            inserts = []
            if 'property="og:image:width"' not in txt:
                inserts.append('\n<meta property="og:image:width" content="1200">')
            if 'property="og:image:height"' not in txt:
                inserts.append('\n<meta property="og:image:height" content="630">')
            if not inserts:
                continue
            txt = txt[:m.end()] + ''.join(inserts) + txt[m.end():]
            with open(path, 'w', encoding='utf-8', newline='\n') as f:
                f.write(txt)
            changed += 1
    print('OG image dimensions: %d pages updated' % changed)
    return changed


_TH_TAG_RE = re.compile(r'<th\b((?:[^>"\']|"[^"]*"|\'[^\']*\')*)>', re.I)
_TR_TAG_RE = re.compile(r'<tr\b.*?</tr>', re.I | re.S)
_TABLE_TAG_RE = re.compile(r'<table\b.*?</table>', re.I | re.S)


def _scope_table_row(match):
    """给一行内的 th 补 scope：整行 th 为列头，行首 th 且同行有 td 为行头。"""
    row = match.group(0)
    ths = list(_TH_TAG_RE.finditer(row))
    if not ths:
        return row
    has_td = bool(re.search(r'<td\b', row, re.I))
    out = []
    last = 0
    for m in ths:
        out.append(row[last:m.start()])
        attrs = m.group(1)
        if re.search(r'\bscope\s*=', attrs, re.I):
            out.append(m.group(0))
        else:
            prefix = row[:m.start()]
            scope = 'row' if has_td and not re.search(r'<td\b', prefix, re.I) else 'col'
            out.append('<th' + attrs + ' scope="' + scope + '">')
        last = m.end()
    out.append(row[last:])
    return ''.join(out)


def _scope_tables(text):
    def repl(match):
        table = match.group(0)
        return _TR_TAG_RE.sub(_scope_table_row, table)
    return _TABLE_TAG_RE.sub(repl, text)


def strip_redundant_wrapped_control_aria():
    """移除被 <label> 包裹控件的冗余 aria-label（2026-11-22）。

    审计发现 276 个 checkbox/radio 的 aria-label 与包裹它的 label 文案错位
    （如「SHA-1」复选框写成 aria-label="MD5"），会覆盖 label 的真实名称，
    导致屏幕阅读器读错选项。包裹 label 本身就是最准确的名称，故对
    label 内且有可见文字的 input/select/textarea 直接删除 aria-label；
    label 内没有文字（纯图标）的保留原属性。script/style/pre 内不处理。
    """
    label_block = re.compile(r'<label\b[^>]*>.*?</label>', re.S | re.I)
    ctrl_aria = re.compile(
        r'<((?:input|select|textarea)\b[^>]*?)\s+aria-label="[^"]*"([^>]*)>', re.I)
    protect = re.compile(r'<(script|style|pre)\b.*?</\1\s*>', re.I | re.S)
    changed = 0
    removed = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in
                       {'.git', 'node_modules', 'zh-tw', '_en-i18n', '_site', 'dist'}]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, encoding='utf-8') as f:
                    src = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            if '<label' not in src.lower() or 'aria-label' not in src:
                continue

            def _process(part):
                nonlocal removed

                def _label(m):
                    nonlocal removed
                    block = m.group(0)
                    text = re.sub(r'<[^>]+>', '', block)
                    text = re.sub(r'\s+', ' ', html.unescape(text)).strip()
                    if len(text) < 2:
                        return block

                    def _drop(cm):
                        nonlocal removed
                        removed += 1
                        return '<' + cm.group(1) + cm.group(2) + '>'
                    return ctrl_aria.sub(_drop, block)
                return label_block.sub(_label, part)

            out = []
            last = 0
            for m in protect.finditer(src):
                out.append(_process(src[last:m.start()]))
                out.append(m.group(0))
                last = m.end()
            out.append(_process(src[last:]))
            new_src = ''.join(out)
            if new_src != src:
                with open(path, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(new_src)
                changed += 1
    print('Wrapped control aria cleanup: %d attrs in %d pages' % (removed, changed))
    return removed


def ensure_form_control_names():
    """给缺少可访问名称的静态表单控件补 aria-label（2026-11-22）。

    审计发现 256 个工具页仍有 553 个 input/select/textarea 没有 label/aria-label。
    本批先处理目标明确、可从邻近文案推断的控件：range、color、file、time、date、
    search。优先取控件前最近的 label / *-label / *-title 文案；推断不到时按
    type 与 accept 给保守兜底名（如「选择图片文件」「选择日期」）。已有
    aria-label / aria-labelledby / title 或 id 已被 label[for] 关联的一律不动。
    script/style/pre/textarea 内的运行时字符串与示例不处理，保证幂等。
    """
    wanted = {'range', 'color', 'file', 'time', 'date', 'search'}
    ctrl_re = re.compile(r'<(input|select|textarea)\b([^>]*)>', re.I)
    attr_re = re.compile(r'([\w:-]+)\s*=\s*(["\'])(.*?)\2', re.S)
    label_re = re.compile(r'<label\b[^>]*>(.*?)</label>', re.S | re.I)
    aux_re = re.compile(
        r'<(?:div|span|p)\b[^>]*class="[^"]*(?:label|title|hint|text)[^"]*"[^>]*>'
        r'(.*?)</(?:div|span|p)>', re.S | re.I)
    protect = re.compile(r'<(script|style|pre|textarea)\b.*?</\1\s*>', re.I | re.S)

    # 少数控件的前文是说明而非名称，或同一名称被多个滑块复用；显式兜底。
    by_path_id = {
        ('image-rounded-corners.html', 'tlSlider'): '左上圆角半径滑块',
        ('image-rounded-corners.html', 'trSlider'): '右上圆角半径滑块',
        ('image-rounded-corners.html', 'blSlider'): '左下圆角半径滑块',
        ('image-rounded-corners.html', 'brSlider'): '右下圆角半径滑块',
        ('palette-cvd-checker.html', 'pcPick'): '配色颜色选择器',
        ('color-temperature-converter.html', 'tempSlider'): '色温滑块',
        ('colorfastness.html', 'origColor'): '原样颜色选择器',
        ('colorfastness.html', 'testColor'): '测试样颜色选择器',
        ('signature-pad.html', 'colorPicker'): '画笔颜色选择器',
        ('pixel-art.html', 'colorPicker'): '自定义颜色选择器',
        ('image-rotate.html', 'customColor'): '背景颜色选择器',
        ('image-watermark.html', 'wmColor'): '水印颜色选择器',
        ('image-watermark.html', 'wmFileInput'): '水印图片文件',
        ('music-player.html', 'volume'): '音量滑块',
        ('chord-progression.html', 'bpmSlider'): 'BPM 滑块',
        ('web-audio-metronome.html', 'bpmSlider'): 'BPM 滑块',
        ('flood-level.html', 'depthSlider'): '洪水深度滑块',
        ('clamp-calculator.html', 'slider'): '数值滑块',
        ('countdown-timer.html', 'event-date'): '事件日期',
        ('countdown-timer.html', 'event-time'): '事件时间',
        ('sports-stats.html', 'aDate'): '统计日期',
        ('food-calorie-lookup.html', 'kw'): '搜索食物名称',
        ('code-line-counter.html', 'codeFile'): '选择代码文件',
        ('line-ending-converter.html', 'leFile'): '选择待转换文件',
        ('npv-calculator.html', 'csvFile'): '选择现金流 CSV 文件',
        ('csv-to-html-table.html', 'csvFile'): '选择 CSV 文件',
        ('manager.html', 'importFile'): '选择导入文件',
        ('image-compress.html', 'file-input'): '选择图片文件',
        ('pdf-merge.html', 'fileInput'): '选择 PDF 文件',
        ('pdf-rotate.html', 'fileInput'): '选择 PDF 文件',
        ('pdf-split.html', 'fileInput'): '选择 PDF 文件',
        ('video-trimmer.html', 'file-input'): '选择视频文件',
    }
    by_path_id.update({
        ('base64-converter.html', 'fileInput'): '选择文件',
        ('hash.html', 'fileInput'): '选择文件',
        ('color-converter.html', 'colorPicker'): '自定义颜色选择器',
        ('color-converter.html', 'palettePicker'): '调色板颜色选择器',
        ('pdf-signature-checker.html', 'file'): '选择 PDF 文件',
        ('color-palette.html', 'baseColor'): '基色选择器',
        ('color-palette-generator.html', 'baseColor'): '基色选择器',
        ('image-resize.html', 'qualitySlider'): '输出质量滑块',
        ('step-stride.html', 'strRange'): '步长滑块',
        ('step-stride.html', 'cadRange'): '步频滑块',
        ('water-activity.html', 'awSlider'): '水分活度滑块',
        ('reminder-time.html', 'time1'): '服药时间 1',
        ('reminder-time.html', 'time2'): '服药时间 2',
        ('reminder-time.html', 'time3'): '服药时间 3',
    })
    for n in range(1, 10):
        by_path_id[('animal-welfare-score.html', 's%d' % n)] = '动物福利评分项 %d 滑块' % n

    def clean(x):
        x = re.sub(r'<[^>]+>', '', x)
        return re.sub(r'\s+', ' ', html.unescape(x)).strip(' ：:')

    def label_for(pre, typ, accept, path, cid):
        key = (os.path.basename(path), cid)
        if key in by_path_id:
            return by_path_id[key]
        cands = []
        for m in label_re.finditer(pre):
            c = clean(m.group(1))
            if c:
                cands.append((m.end(), c))
        for m in aux_re.finditer(pre):
            c = clean(m.group(1))
            if c:
                cands.append((m.end(), c))
        cands = [(pos, c) for pos, c in cands
                 if 2 <= len(c) <= 30 and not any(g in c for g in
                 ('工作原理', '计算公式', '使用说明', '格式说明'))]
        c = sorted(cands)[-1][1] if cands else ''
        if c.startswith(('拖拽', '点击', '支持 ', '或输入')) or '·' in c:
            c = ''
        if typ == 'range':
            return (c + '滑块') if c else '滑块'
        if typ == 'color':
            return (c + '选择器') if c else '颜色选择器'
        if typ == 'file':
            if c and ('文件' in c or '上传' in c or '图片' in c):
                return c
            if 'audio' in accept:
                return '选择音频文件'
            if 'image' in accept:
                return '选择图片文件'
            if 'csv' in accept:
                return '选择 CSV 文件'
            if 'video' in accept:
                return '选择视频文件'
            return '选择文件'
        if typ == 'date':
            return c or '选择日期'
        if typ == 'time':
            return c or '选择时间'
        if typ == 'search':
            return c or '搜索'
        return c

    changed = 0
    tags = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in
                       {'.git', 'node_modules', 'zh-tw', '_en-i18n', '_site', 'dist'}]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, encoding='utf-8') as f:
                    src = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            if 'TOOLBOX-REDIRECT' in src:
                continue
            low = src.lower()
            if not any(('<input' in low, '<select' in low, '<textarea' in low)):
                continue
            label_for_ids = set(re.findall(
                r'<label\b[^>]*\bfor\s*=\s*["\']([^"\']+)', src, re.I))

            def _process(part):
                nonlocal changed, tags

                def _sub(m):
                    nonlocal changed, tags
                    tag = m.group(1).lower()
                    attrs = {k.lower(): v for k, q, v in attr_re.findall(m.group(2))}
                    typ = attrs.get('type', 'text').lower() if tag == 'input' else tag
                    if typ not in wanted:
                        return m.group(0)
                    key = (os.path.basename(path), attrs.get('id', ''))
                    existing = attrs.get('aria-label')
                    if existing:
                        # 只纠正已知兜底键；其余人工 aria-label 一律不动。
                        if key in by_path_id and existing != by_path_id[key]:
                            esc = html.escape(by_path_id[key], quote=True)
                            return re.sub(r'aria-label="[^"]*"',
                                          'aria-label="%s"' % esc, m.group(0), count=1)
                        return m.group(0)
                    if (attrs.get('aria-labelledby') or attrs.get('title')
                            or attrs.get('id') in label_for_ids):
                        return m.group(0)
                    pre = part[max(0, m.start() - 500):m.start()]
                    # 已被 <label> 包裹的控件由包裹 label 命名，避免补了又删的反复。
                    if (len(re.findall(r'<label\b', pre, re.I))
                            > len(re.findall(r'</label>', pre, re.I))):
                        return m.group(0)
                    name = label_for(pre, typ, attrs.get('accept', ''), path, attrs.get('id', ''))
                    if not name:
                        return m.group(0)
                    esc = html.escape(name, quote=True)
                    raw = m.group(0)
                    if raw.rstrip().endswith('/>'):
                        new = raw[:-2].rstrip() + ' aria-label="%s"/>' % esc
                    else:
                        new = raw[:-1].rstrip() + ' aria-label="%s">' % esc
                    tags += 1
                    return new
                return ctrl_re.sub(_sub, part)

            out = []
            last = 0
            for m in protect.finditer(src):
                out.append(_process(src[last:m.start()]))
                out.append(m.group(0))
                last = m.end()
            out.append(_process(src[last:]))
            new_src = ''.join(out)
            if new_src != src:
                with open(path, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(new_src)
                changed += 1
    print('Form control names: %d controls in %d pages' % (tags, changed))
    return tags


def ensure_table_header_scope():
    """给静态 HTML 表格的 th 补 scope 属性（2026-11-22）。

    4,605 个工具页含 18,700+ 个静态 th，绝大多数是列头但未声明 scope。
    屏幕阅读器在复杂表格中需要 scope 才能把数据单元格正确归到行列标题；
    这里按行推断：整行 th（表头行）为 col，行首 th 且同行有 td 为 row，
    其余为 col。已有 scope 不动。脚本、style、pre、textarea 内的示意代码
    不处理，避免改动运行时字符串和代码示例。
    """
    protect = re.compile(r'<(script|style|pre|textarea)\b.*?</\1\s*>', re.I | re.S)
    changed = 0
    cells = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in {'.git', 'node_modules', 'zh-tw', '_en-i18n', '_site', 'dist'}]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, encoding='utf-8') as f:
                    src = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            if '<th' not in src.lower() or 'TOOLBOX-REDIRECT' in src:
                continue
            before = src.count('scope=')
            out = []
            last = 0
            for m in protect.finditer(src):
                out.append(_scope_tables(src[last:m.start()]))
                out.append(m.group(0))
                last = m.end()
            out.append(_scope_tables(src[last:]))
            new_src = ''.join(out)
            after = new_src.count('scope=')
            if after != before:
                with open(path, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(new_src)
                changed += 1
                cells += after - before
    print('Table header scope: %d cells in %d pages' % (cells, changed))
    return changed

def ensure_site_metadata():
    """补齐全站 og:site_name 与 theme-color（2026-11-22）。

    审计发现 4,623 个页面缺 og:site_name，6,907 个页面缺 theme-color。
    前者让 Facebook/LinkedIn 等卡片能稳定显示站点名，后者决定移动端
    浏览器地址栏/状态栏的品牌色。已有值一律不动，保证幂等；zh-tw/
    在随后生成时继承。
    """
    changed = 0
    site_added = 0
    theme_added = 0
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in {'.git', 'node_modules', 'zh-tw', '_en-i18n', '_site', 'dist'}]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, encoding='utf-8') as f:
                    src = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            if 'TOOLBOX-REDIRECT' in src or 'http-equiv="refresh"' in src:
                continue
            add = []
            if 'property="og:site_name"' not in src and 'property="og:image"' in src:
                add.append('<meta property="og:site_name" content="ToolBox">')
                site_added += 1
            if 'name="theme-color"' not in src:
                add.append('<meta name="theme-color" content="#FF6B35">')
                theme_added += 1
            if not add:
                continue
            if '</head>' not in src:
                continue
            src = src.replace('</head>', '\n'.join(add) + '\n</head>', 1)
            try:
                with open(path, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(src)
            except (PermissionError, OSError):
                continue
            changed += 1
    print('Site metadata: og:site_name +%d, theme-color +%d in %d pages' % (site_added, theme_added, changed))
    return changed


def ensure_breadcrumb_aria_current(include_tw=False):
    """给可见面包屑当前项补 aria-current="page"（2026-11-22）。

    4,813 个工具/指南页有 `class="bc-current"` 的面包屑末项，但全站
    `aria-current="page"` 为 0；读屏用户无法判断当前所在层级。只处理
    script 之外的静态标签，已有 aria-current 的不动，zh-tw/ 随后生成继承。
    """
    changed = 0
    tags_added = 0
    tag_re = re.compile(r'<[^>]*class="[^"]*bc-current[^"]*"[^>]*>')
    for dirpath, dirnames, filenames in os.walk(ROOT):
        skip = {'.git', 'node_modules', '_en-i18n', '_site', 'dist'}
        if not include_tw:
            skip.add('zh-tw')
        dirnames[:] = [d for d in dirnames if d not in skip]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, encoding='utf-8') as f:
                    src = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            if 'bc-current' not in src or 'TOOLBOX-REDIRECT' in src or 'http-equiv="refresh"' in src:
                continue
            script_ranges = [(m.start(), m.end()) for m in
                             re.finditer(r'<script\b[^>]*>.*?</script>', src, re.S | re.I)]
            out = []
            last = 0
            n_add = 0
            for m in tag_re.finditer(src):
                if any(a <= m.start() < b for a, b in script_ranges):
                    continue
                tag = m.group(0)
                if 'aria-current' in tag.lower():
                    continue
                if tag.rstrip().endswith('/>'):
                    new_tag = tag.rstrip()[:-2].rstrip() + ' aria-current="page"/>'
                else:
                    new_tag = tag.rstrip()[:-1].rstrip() + ' aria-current="page">'
                out.append(src[last:m.start()])
                out.append(new_tag)
                last = m.end()
                n_add += 1
            if not n_add:
                continue
            out.append(src[last:])
            try:
                with open(path, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(''.join(out))
            except (PermissionError, OSError):
                continue
            changed += 1
            tags_added += n_add
    print('Breadcrumb aria-current: %d tags in %d pages' % (tags_added, changed))
    return changed


def ensure_nav_aria_labels(include_tw=False):
    """给导航地标补 aria-label（2026-11-22）。

    全站 8,106 个 <nav>，仅 4,832 个有 aria-label；3,244 个指南面包屑
    `<nav class="breadcrumb">` 完全没有名称，读屏无法区分导航区域。
    按 class 映射：breadcrumb→面包屑导航、navbar→主导航、
    mobile-tabbar→移动端底部导航、guide-nav→指南导航，其余→页面导航。
    script 内字符串不处理，已有 aria-label/aria-labelledby 的不动。
    """
    changed = 0
    tags_added = 0
    nav_re = re.compile(r'<nav\b[^>]*>')
    label_map = {
        'breadcrumb': '面包屑导航',
        'navbar': '主导航',
        'mobile-tabbar': '移动端底部导航',
        'guide-nav': '指南导航',
    }
    for dirpath, dirnames, filenames in os.walk(ROOT):
        skip = {'.git', 'node_modules', '_en-i18n', '_site', 'dist'}
        if not include_tw:
            skip.add('zh-tw')
        dirnames[:] = [d for d in dirnames if d not in skip]
        for fn in filenames:
            if not fn.endswith('.html'):
                continue
            path = os.path.join(dirpath, fn)
            try:
                with open(path, encoding='utf-8') as f:
                    src = f.read()
            except (UnicodeDecodeError, OSError):
                continue
            if '<nav' not in src or 'TOOLBOX-REDIRECT' in src or 'http-equiv="refresh"' in src:
                continue
            script_ranges = [(m.start(), m.end()) for m in
                             re.finditer(r'<script\b[^>]*>.*?</script>', src, re.S | re.I)]
            out = []
            last = 0
            n_add = 0
            for m in nav_re.finditer(src):
                if any(a <= m.start() < b for a, b in script_ranges):
                    continue
                tag = m.group(0)
                low = tag.lower()
                if 'aria-label' in low or 'aria-labelledby' in low:
                    continue
                label = '页面导航'
                for cls, text in label_map.items():
                    if 'class="' in low and cls in low.split('class="', 1)[1].split('"', 1)[0]:
                        label = text
                        break
                new_tag = tag.rstrip()[:-1].rstrip() + ' aria-label="%s">' % label
                out.append(src[last:m.start()])
                out.append(new_tag)
                last = m.end()
                n_add += 1
            if not n_add:
                continue
            out.append(src[last:])
            try:
                with open(path, 'w', encoding='utf-8', newline='\n') as f:
                    f.write(''.join(out))
            except (PermissionError, OSError):
                continue
            changed += 1
            tags_added += n_add
    print('Nav aria-label: %d tags in %d pages' % (tags_added, changed))
    return changed



def ensure_guide_article_og():
    """给指南页补 article:published_time / article:modified_time（2026-11-22）。

    3,247 个指南的 Article JSON-LD 已有 datePublished / dateModified，但
    OpenGraph article 时间字段全部缺失；社交卡片和部分聚合器依赖这两项
    判断内容新鲜度。日期统一补 T00:00:00+08:00，已有字段不动。
    """
    gdir = os.path.join(ROOT, 'guides')
    if not os.path.isdir(gdir):
        return 0
    block_re = re.compile(r'<script type="application/ld\+json">(.*?)</script>', re.S)
    updated = 0
    for fn in sorted(os.listdir(gdir)):
        if not fn.endswith('.html') or fn.endswith('.en.html'):
            continue
        fp = os.path.join(gdir, fn)
        try:
            with open(fp, encoding='utf-8') as f:
                src = f.read()
        except Exception:
            continue
        if 'TOOLBOX-REDIRECT' in src or 'name="robots" content="noindex' in src:
            continue
        dates = {}
        for m in block_re.finditer(src):
            try:
                obj = json.loads(m.group(1))
            except Exception:
                continue
            if isinstance(obj, dict) and obj.get('@type') == 'Article':
                if obj.get('datePublished'):
                    dates['published'] = obj['datePublished']
                if obj.get('dateModified'):
                    dates['modified'] = obj['dateModified']
                break
        if not dates:
            continue
        og_m = re.search(r'<meta property="og:type" content="article"[^>]*>', src)
        if not og_m:
            continue
        inserts = []
        for key, prop in (('published', 'article:published_time'), ('modified', 'article:modified_time')):
            if key not in dates or ('property="%s"' % prop) in src:
                continue
            val = str(dates[key])
            if len(val) == 10:
                val += 'T00:00:00+08:00'
            inserts.append('<meta property="%s" content="%s">' % (prop, val))
        if not inserts:
            continue
        src = src[:og_m.end()] + '\n' + '\n'.join(inserts) + src[og_m.end():]
        with open(fp, 'w', encoding='utf-8', newline='\n') as f:
            f.write(src)
        updated += 1
    print('Guide article OG times: %d pages' % updated)
    return updated


def main():
    print('=== ToolBox Build ===')
    # 构建期写出 /js/toolbox-stub.js（ToolBox 早期 API 桩外链文件），供全站工具页共享引用，
    # 消除每页约 2.7KB 重复内联（全站约 14MB）。须在页面写入前生成。
    _write_toolbox_stub_file()
    # Recursively scan all HTML files in tools/ (skip index.html - generated by this script)
    files = []
    for root, dirs, filenames in os.walk(TOOLS_DIR):
        for fn in filenames:
            if fn.endswith('.html') and not fn.startswith('_') and fn != 'index.html':
                files.append(os.path.join(root, fn))
    files.sort()
    print('Found %d HTML files in tools/' % len(files))

    # Quality classification needs the shared-script set. Build it once before
    # metadata workers start so no thread races the lazy global initialization.
    build_shared_script_index()
    workers = _configured_build_workers(len(files))
    with ThreadPoolExecutor(max_workers=workers) as executor:
        tools = [info for info in executor.map(get_tool_info, files) if info]
    print('Parsed tool metadata with %d workers' % workers)

    # Sort: by category order then name
    cat_order = ['dev','encode','text','generate','convert','math','calculator','design','image',
                 'finance','health','engineer','edu','legal','music','photo','travel','marketing',
                 'validator','reference','life','game']
    tools.sort(key=lambda t: (cat_order.index(t['cat']) if t['cat'] in cat_order else 99, t['name']))

    # 工具图标语义化重分配（2026-09-12）：按工具名推导专属图标并在行业内部均衡去重，
    # 根治「同行业工具图标清一色」「工具图标不合适」两类问题。人工专属图标（_icon_keep）
    # 已在上游 get_tool_info 保留，此处只重分配历史占位（行业 emoji / 🔧）。
    assign_tool_icons(tools, verbose=True)

    # Stats
    cat_counts = {}
    ind_counts = {}
    for t in tools:
        cat_counts[t['cat']] = cat_counts.get(t['cat'], 0) + 1
        ind_counts[t['industry']] = ind_counts.get(t['industry'], 0) + 1

    print('\nCategory distribution:')
    for cat in cat_order:
        if cat in cat_counts:
            icon = CAT_DEFS[cat][0]
            name = CAT_DEFS[cat][2]
            print('  %s %-12s %3d  %s' % (icon, cat, cat_counts[cat], name))
    print('\nIndustry distribution:')
    ind_order = [
        # Tech & Engineering
        'it','ai','data','engineering','electronics',
        # Finance & Business
        'finance','biz','marketing','sales','startup',
        # Design & Creative
        'design','image','video','music','writing',
        # Life Services
        'life','health','travel','food','home',
        # Education & Culture
        'edu','language','exam','history','literature',
        # Professional Tools
        'legal','science','math','stats','medical',
        # Entertainment
        'fun','entertainment','sports',
        # Chinese Culture
        'chinese','yi','fengshui','fortune',
        # Physical Industries
        'agriculture','construction','manufacturing','logistics',
        'energy','environment','automotive','beauty',
        'pet','parenting','gardening','mining',
        'textile','chemical','fishery','forestry','livestock',
    ]
    for ind in ind_order:
        if ind in ind_counts:
            icon = INDUSTRY_DEFS[ind][0]
            name = INDUSTRY_DEFS[ind][1]
            print('  %s %-12s %3d  %s' % (icon, ind, ind_counts[ind], name))
    for ind, cnt in sorted(ind_counts.items(), key=lambda x: -x[1]):
        if ind not in ind_order:
            print('  ?  %-12s %3d' % (ind, cnt))
    print('\nTotal tools: %d' % len(tools))

    # Generate tools JS (for backward compatibility if needed)
    tools_js = generate_tools_js(tools)

    # 注入英文翻译（en/ed），供英文模式首页/行业页卡片显示
    for t in tools:
        if 'en' not in t:
            t['en'] = translate_name(t.get('name', ''))
        # 先应用英文名称覆盖（EN_OVERRIDE 预翻），确保 en_desc 用「可靠的英文名」削前缀；
        # 否则未收录词回退中文名当 name_en，会漏削英文描述前缀 → 主循环与 split 两次
        # en_desc 结果不同（一个带名、一个被削名），三端 ed 不一致
        apply_en_override(t)
        # ed 统一为 TDS.en_desc（覆盖历史生成器套话，与分类页/导航单一权威源一致）
        t['ed'] = TDS.en_desc(t, max_len=60)
        t['d'] = compute_zh_desc(t)   # 治本：补中文 d，确保 tools.json 与 industry-*.json 同源一致
        # 合并 search-index.json：把搜索专用字段并入 tools.json（单一数据源，删 search-index.json）。
        # al=别名、py=拼音、pyi=拼音首字母，支撑前端 Fuse.js + 滑动窗口拼音 typo 纠错。
        if 'al' not in t:
            t['al'] = build_search_aliases(t)
        if 'py' not in t:
            t['py'] = title_pinyin(t.get('name', ''))
        if 'pyi' not in t:
            t['pyi'] = title_pinyin_initials(t.get('name', ''))
        # 热度分：统一在 main() 计算并持久化到 tools.json（见顶部热度排序模型说明）。
        # 新增工具自动获得 hot，全站按 hot 降序排序，无需在各生成函数里重复算。
        if 'hot' not in t:
            t['hot'] = compute_hot(t)

    # Save tools.json to json/ directory
    os.makedirs(os.path.dirname(TOOLS_JSON_FILE), exist_ok=True)
    with open(TOOLS_JSON_FILE, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(tools, f, ensure_ascii=False, indent=2)
    print('Saved json/tools.json (%d entries)' % len(tools))

    # Remove the historical root duplicate. Runtime and maintained scripts use
    # json/tools.json; keeping both added a multi-megabyte diff to every build.
    tools_json_root = os.path.join(ROOT, 'tools.json')
    if os.path.exists(tools_json_root):
        os.remove(tools_json_root)
        print('Removed legacy root tools.json duplicate')
    
    # Generate split JSON files (per industry + search index)
    print('\nGenerating split JSON files:')
    generate_split_jsons(tools)

    # 生成 phrases 索引（有数据的行业清单，供 tool-i18n 按需加载，避免对缺失行业发 404 请求）
    sync_phrases_index()

    # SEO: Fix tool pages (h1, breadcrumbs, related tools, structured data)
    print('\nFixing tool pages SEO:')
    fix_tool_pages_seo_parallel(tools)

    # SEO: Generate category index pages
    print('\nGenerating category index pages:')
    category_inds = generate_category_indexes(tools)

    # 生成 2 级分类导航数据：js/industry-info.js + json/industry-groups.json
    print('\nGenerating 2-level navigation data:')
    import subprocess as _sp
    _sp.run([sys.executable, os.path.join(ROOT, 'scripts', 'gen_industry_info.py')], check=True)
    _sp.run([sys.executable, os.path.join(ROOT, 'scripts', 'gen_industry_groups.py')], check=True)

    # Update index.html (just update counts and metadata, tools array removed)
    if update_index_html(INDEX_FILE, tools_js, len(tools), cat_counts, ind_counts):
        print('Updated index.html')

    # Inject og:image / twitter:image into index.html if missing (idempotent)
    with open(INDEX_FILE, 'r', encoding='utf-8') as f:
        idx_html = f.read()
    if 'og:image' not in idx_html:
        image_meta = '<meta property="og:image" content="https://chenguangwu.github.io/og-image.png">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="ToolBox - 5000+免费在线工具">\n<meta name="twitter:image" content="https://chenguangwu.github.io/og-image.png">\n<meta name="twitter:image:alt" content="ToolBox - 5000+免费在线工具">\n'
        idx_html = idx_html.replace('<meta property="og:type" content="website">',
                                    '<meta property="og:type" content="website">\n' + image_meta, 1)
        with open(INDEX_FILE, 'w', encoding='utf-8', newline='\n') as f:
            f.write(idx_html)
        print('Injected og:image / twitter:image into index.html')

    # 多语言 SEO：首页注入 hreflang + og:locale（构建期常量，幂等，批次4）
    with open(INDEX_FILE, 'r', encoding='utf-8') as f:
        idx_html = f.read()
    new_idx_html = inject_hreflang(idx_html, 'https://chenguangwu.github.io/')
    if new_idx_html != idx_html:
        idx_html = new_idx_html
        with open(INDEX_FILE, 'w', encoding='utf-8', newline='\n') as f:
            f.write(idx_html)
        print('Updated hreflang in index.html')

    # Generate one root sitemap. Per-industry sitemap files duplicated the same
    # URLs and added hundreds of generated files to every build and commit.
    from datetime import datetime
    today = datetime.now().strftime('%Y-%m-%d')
    by_industry = {}
    for t in tools:
        by_industry.setdefault(t['industry'], []).append(t)

    # 构建全站 URL 序列（与根 sitemap 顺序一致），一次性分配/补全 lastmod 映射
    all_urls = ['https://chenguangwu.github.io/',
                'https://chenguangwu.github.io/sitemap.html',
                'https://chenguangwu.github.io/search.html']
    if category_inds:
        for ind in sorted(category_inds):
            all_urls.append('https://chenguangwu.github.io/tools/%s/index.html' % ind)
    guides_dir = os.path.join(ROOT, 'guides')
    if os.path.isdir(guides_dir):
        if os.path.isfile(os.path.join(guides_dir, 'index.html')):
            all_urls.append('https://chenguangwu.github.io/guides/index.html')
        for fn in sorted(os.listdir(guides_dir)):
            if fn.endswith('.en.html'):
                continue  # 孤儿化：与 generate_sitemap() 键域保持一致，英文副本不入 lastmod 映射
            if fn.endswith('.html') and fn != 'index.html':
                all_urls.append('https://chenguangwu.github.io/guides/%s' % fn)
    games_dir = os.path.join(ROOT, 'games')
    if os.path.isdir(games_dir):
        from urllib.parse import quote
        for fn in sorted(os.listdir(games_dir)):
            if not fn.endswith('.html'):
                continue
            try:
                _head = open(os.path.join(games_dir, fn), encoding='utf-8', errors='ignore').read(4096)
            except Exception:
                _head = ''
            if re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', _head, re.I):
                continue
            all_urls.append('https://chenguangwu.github.io/games/%s' % quote(fn))
    if os.path.isfile(os.path.join(ROOT, 'chains.html')):
        all_urls.append('https://chenguangwu.github.io/chains.html')
    if os.path.isfile(os.path.join(ROOT, 'about.html')):
        all_urls.append('https://chenguangwu.github.io/about.html')
    for t in tools:
        all_urls.append('https://chenguangwu.github.io/' + t['url'])
    global _LASTMOD_MAP
    _LASTMOD_MAP = ensure_lastmod_map(all_urls, today)

    removed_industry_sitemaps = 0
    for ind in os.listdir(TOOLS_DIR):
        stale_sitemap = os.path.join(TOOLS_DIR, ind, 'sitemap.xml')
        if os.path.isfile(stale_sitemap):
            os.remove(stale_sitemap)
            removed_industry_sitemaps += 1

    with open(SITEMAP_FILE, 'w', encoding='utf-8', newline='\n') as f:
        f.write(generate_sitemap(tools, category_inds))
    print('Generated compact root sitemap.xml (full urlset: %d tools + %d categories + guides); removed %d industry sitemaps'
          % (len(tools), len(category_inds), removed_industry_sitemaps))
    
    # Generate HTML sitemap
    html_sitemap = generate_html_sitemap(tools)
    # 模板本身不带基线安全 meta：若不在生成时补齐，每轮渲染都会冲掉上一轮 SECMETA 注入的
    # 两条 meta，导致「每轮 Injected security meta into 1 pages」的永久非零变更。
    html_sitemap = html_sitemap.replace('</head>', SECMETA.SEC + '</head>', 1)
    with open(HTML_SITEMAP_FILE, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html_sitemap)
    print('Generated sitemap.html (%d tools)' % len(tools))

    # 热门清单依赖刚生成的 tools.json；描述归一化后再同步至繁体静态站。
    generate_hot_tools()
    fix_hot_tools_desc()

    # 基线安全 meta 兜底：所有 HTML（含分类索引、指南、根页面）缺失时补
    # Referrer-Policy / X-Content-Type-Options / Permissions-Policy（幂等）。
    # 必须早于繁体站生成，zh-tw/ 复制时一并继承。
    _sec_changed, _sec_missing = SECMETA.inject(ROOT)
    print('Injected security meta into %d pages (remaining missing: %d)' % (_sec_changed, _sec_missing))

    # 指南页描述收口（硬切补句号），须在繁体站生成之前，否则 zh-tw 会复制残句。
    normalize_guide_descriptions()
    # 指南页 hreflang 补齐，同样须早于繁体站生成，zh-tw 复制时一并继承。
    inject_guide_hreflang()
    inject_core_hreflang()
    sync_guide_article_ld()
    fix_guide_empty_breadcrumb()
    sync_guide_breadcrumb_ld()
    sync_guide_breadcrumb_names()
    sync_guide_faq_ld()
    inject_image_alt()
    ensure_guide_article_og()
    ensure_og_image_dimensions()
    ensure_site_metadata()
    ensure_breadcrumb_aria_current()
    ensure_nav_aria_labels()
    ensure_table_header_scope()
    ensure_form_control_names()
    strip_redundant_wrapped_control_aria()

    # 只在源页面、JSON 与 sitemap 都已完成后生成繁体静态站，避免复制中间产物。
    generate_opencc_static_locales()
    ensure_breadcrumb_aria_current(include_tw=True)
    ensure_nav_aria_labels(include_tw=True)

    # 源页短描述兜底：主流程仍有 60 页回落到 60–69 字，统一补足后再复制到繁体站。

    # 繁体站 desc 兜底：繁简字数差会让个别页跌破 Ahrefs 70 字符阈值（实测「字符串→字串」），
    # 对 zh-tw/ 中 desc<70 的页补足并同步 og/twitter/JSON-LD（幂等）。
    fix_zh_tw_short_desc()

    # Final gate: verify all public pages reference the shared Clarity module.
    # This is the build-time guard to avoid future direct inline regressions.
    run_clarity_gate()

    # 同步 Service Worker 版本戳（内容驱动，发布后客户端缓存自动失效）
    sync_service_worker_build()

    # 质量分级统计
    qc = {'A': 0, 'B': 0, 'C': 0}
    for t in tools:
        qc[t.get('quality', 'B')] = qc.get(t.get('quality', 'B'), 0) + 1
    total_q = max(len(tools), 1)
    print('\nQuality grades:')
    for k, label in (('A', '专业级'), ('B', '标准级'), ('C', '轻量级')):
        print('  %s %s  %4d  %5.1f%%' % (k, label, qc[k], qc[k] / total_q * 100))
    _update_readme_metrics(qc, len(tools), len(ind_counts))

    if not _build_consistency_check(tools, category_inds):
        raise SystemExit(1)

    print('\n=== Build complete ===')

if __name__ == '__main__':
    main()
    # 全站生成完成后刷新顶部导航数据（读刚写好的 tools.json，保证 ed 与原 ed 同源一致，
    # 消除「导航先跑、读旧 tools.json」导致的不对称）。gen_industry_groups 本身幂等。
    _gen_nav = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scripts', 'gen_industry_groups.py')
    _r = subprocess.run([sys.executable, _gen_nav], check=False)
    if _r.returncode != 0:
        print('[warn] gen_industry_groups 返回非零，导航数据可能未更新', file=sys.stderr)
