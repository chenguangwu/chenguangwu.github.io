#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
全站「工具描述」的唯一权威源（single source of truth）。

历史问题：三处各自解析描述，结果互相打架——
  · json/tools.json 的 d（供搜索、首页、industry-*.json 消费）：
    只判「含中文」就返回，而 i18n 的 zh-CN.desc 常常就是标题本身
    （如「矩阵转置」「KSUID 生成器」）→ 描述退化成名称。
  · tools/<ind>/index.html 的 .t-zh-desc（分类落地页）：
    额外做 is_weak_desc 判定，能落到 zh-CN.intro 的真实描述 → 有内容。
  · json/industry-groups.json（顶部导航下拉面板）：
    用 tools.json 的 d + 页面 meta → 实测 92% 卡片无描述。

现在 _build.py（分类页 + compute_zh_desc）与 scripts/gen_industry_groups.py
统一调用本模块，保证「分类页 / 搜索 / 首页 / 顶部导航」看到的描述完全一致。

中文描述优先级：
  1. i18n/tools/<ind>.json 的 <slug>.zh-CN.desc（须通过 is_weak_desc 判定）
  2. 同上 .zh-CN.intro（真实描述，按需截断）
  3. 工具页 <meta name="description">（须含中文且非弱）
  4. tools.json 的 desc / name 中含中文的一侧
  5. 最后回退 name

英文描述优先级：
  1. i18n 的 <slug>.en-US.intro（剥掉模板套话后须仍有 ≥20 字符实质内容）
  2. DESC_OVERRIDE[1]（人工精翻英文，scripts/tool_desc_override.py，按中文名索引）
  3. tools.json 的 ed（同样剥套话）
  4. 翻译中文 zh_desc / 中文兜底（保证英文态也有内容、与中文态一致）
"""
import html
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CJK = re.compile(r'[一-鿿]')

# 具体算例/输入清单不是工具功能介绍：英文描述回退时必须排除这类候选。
_CASE_LIKE_RE = re.compile(r'^(?:Example|例如|示例|Input|输入|Case|算例|已知|Given)\s*[:：]', re.I)

# ed / en-US.intro 里大量「Free online tool on ToolBox — 100% client-side」这类模板签名，
# 直接展示会满屏套话（实测 1648 条中 1519 条、92% 是模板腔），先剥掉再判断有无实质内容
ED_BOILERPLATE = [
    r'\s*[.\-–—,]?\s*Free online tool on ToolBox.*$',
    r'\s*[.\-–—,]?\s*\d+%\s*client[-\s]side.*$',
    r'\s*[.\-–—,]?\s*Free online tool\b.*$',
    r'\s*[.\-–—,]?\s*Free and (secure|instant)\.?\s*$',
    r'\s*[.\-–—,]?\s*Browser[-\s]only\.?\s*$',
    r'\s*[.\-–—,]?\s*No sign[- ]up\.?\s*$',
    # 「encode and decode online / calculate online, free and accurate」这类
    # 只说动作不说内容的空话，同样没有信息量
    r'\s*[.\-–—,]?\s*\w+\s+(and\s+\w+\s+)?online\b.*$',
    r'\s*,\s*free and \w+[\w\s]*$',
    r'\s*[.\-–—,]?\s*Free\s*$',
    # i18n en-US.intro 的机器腔（"X is a free online tool." / "Generate results online..."）
    r'\s*[.\-–—,]?\s*is a (free|handy|simple).*$',
    r'\s*[.\-–—,]?\s*(Generate|Calculate|Convert|Create)\s+\w+\s+online.*$',
]

# i18n 文件按行业缓存（构建期会被调用上万次，必须缓存）
_I18N_CACHE = {}
_META_CACHE = {}

# 生成表：AI 批量产出的英文描述（scripts/gen_en_desc.py 维护），按 industry/slug 索引
_EN_DESC_PATH = os.path.join(ROOT, 'i18n', 'tools', '_en_desc.json')
_EN_DESC_CACHE = None


def _load_generated():
    global _EN_DESC_CACHE
    if _EN_DESC_CACHE is None:
        try:
            with open(_EN_DESC_PATH, encoding='utf-8') as f:
                d = json.load(f)
            _EN_DESC_CACHE = d if isinstance(d, dict) else {}
        except Exception:
            _EN_DESC_CACHE = {}
    return _EN_DESC_CACHE


def _generated_desc(t):
    """按 industry/slug 取生成表里的英文描述；未收录返回 ''。"""
    ind = t.get('industry', '')
    slug = slug_of(t)
    if not ind or not slug:
        return ''
    v = _load_generated().get(ind + '/' + slug)
    return v.strip() if isinstance(v, str) else ''

# 第三层工具英文词典 i18n/tools/en/<industry>/<slug>.json 的缓存。
# 部分老工具页没有 en-US.intro / _en_desc.json 条目，但第三层 map 里有完整英文说明；
# 不接这一层会导致 desc-en 为空，英文态 meta description 退回中文（实测 128 页）。
_THIRD_DESC_CACHE = {}

def _third_layer_desc(t):
    ind = t.get('industry', '')
    slug = slug_of(t)
    if not ind or not slug:
        return ''
    key = ind + '/' + slug
    if key in _THIRD_DESC_CACHE:
        return _THIRD_DESC_CACHE[key]
    p = os.path.join(ROOT, 'i18n', 'tools', 'en', ind, slug + '.json')
    val = ''
    try:
        d = json.load(open(p, encoding='utf-8'))
        cands = []
        for k, v in (d.get('map') or {}).items():
            if not isinstance(v, str) or has_cjk(v) or len(v.strip()) < 40:
                continue
            if len(k.strip()) < 8:
                continue
            if _CASE_LIKE_RE.match(k.strip()) or _CASE_LIKE_RE.match(v.strip()):
                continue
            cands.append(v.strip())
        if cands:
            val = max(cands, key=len)
    except Exception:
        val = ''
    _THIRD_DESC_CACHE[key] = val
    return val

# 人工补齐的中英文描述表：scripts/tool_desc_override.py -> DESC_OVERRIDE
# key 为工具中文名 -> (中文描述, 英文描述)。属于「人工精翻」，优先级高于
# tools.json 的脏 ed / 空 meta 回退。_build.py 与 gen_industry_groups.py
# 统一通过本模块消费，保证分类页 / 导航 / 搜索三端描述完全一致。
try:
    from tool_desc_override import DESC_OVERRIDE as _DESC_OVERRIDE
except Exception:
    _DESC_OVERRIDE = {}


# 少数 i18n 条目尚未真实化，intro 是生成器批量吐的模板腔
# （例："本开发工具在前端本地完成解析、转换与处理… 工具名称：API 签名生成器。"）
# 这类句子虽长于标题但零信息量，命中即视为弱描述继续回退，避免污染全站卡片
ZH_BOILERPLATE = [
    r'工具名称[：:]',
    r'本(?:开发|计算|在线)?工具在前端本地完成',
    r'依据指定格式规范在前端按规则',
    r'遵循对应语法与格式规范',
    r'本工具(?:为|是)?(?:纯前端|本地)(?:运行|处理)的?在线工具',
    # 生成器在正文末尾插的整段隐私套话（不属于该工具的功能描述）
    r'免费在线工具[，,]\s*纯前端处理',
    r'专业计算[，,]\s*数据本地处理',
    r'纯前端处理[，,]\s*数据不上传',
    r'数据不上传[，,]\s*保护隐私安全',
]

# 「名是一款免费的在线X工具，」模板前缀（构建期统一添加，源数据里可能已残留一份）
_TMPL_PREFIX_RE = re.compile(r'^.*?是一款免费的在线[^，。；]{0,30}工具[：:，,]\s*')

# 名称被剥掉后，intro 常剩下「计算器。输入…」「工具：清理…」这类悬空品类词。
# 仅当品类词后紧跟标点时才剥，避免误伤「计算器电池容量」之类的真实主语。
_DANGLING_TYPE_RE = re.compile(
    r'^(?:计算器|生成器|转换器|换算器|估算器|评估器|分析器|校验器|验证器|检测器|'
    r'查询器|选择器|编辑器|解析器|模拟器|对比器|比较器|统计器|加密器|解密器|'
    r'检查器|记录器|监视器|播放器|控制器|提取器|合并器|拆分器|工具|系统|方案|'
    r'计算|分析|生成|查询|换算|转换|评估|器)'
    r'[。，：:、；;\s]+')

# 生成器统一追加的隐私尾句（可能被截断成「…无需注册，打开浏…」），
# 属于模板尾巴而非工具功能，实测 122 页直接进入了 d / meta。
# 436（2026-11-16）补：页面 meta 清掉隐私尾句后会拼接「适合工程估算…结果可一键复制」
# 补足 70 字符；该补句同为模板话术，卡/导航描述（zh_desc/clean_zh_candidate）应截掉，
# 否则 industry-groups.json 的 32 字描述会被截断污染成「…适合工程估…」。
# 加独立分支匹配「仅补句」结尾（隐私尾句 + 补句组合仍由原分支首段覆盖）。
_BOILER_TAIL = r'(?:适合工程估算、日常换算与快速复核，结果可一键复制)'
_PRIVACY_TAIL_RE = re.compile(
    r'[；;，,。]?\s*(?:纯前端(?:运行|处理|完成)[、，,]?\s*数据不(?:上传|离机)'
    r'|数据不上传[、，,]\s*保护隐私)[^。]*[。]?' + _BOILER_TAIL + r'?[。]?$'
    r'|[；;，,。]?\s*' + _BOILER_TAIL + r'[。]?$')


def strip_name_prefix(s, name):
    """去掉描述开头重复的工具名（「债券定价计算器。输入面值…」→「输入面值…」）。

    描述模板已统一加「XX是一款免费的在线YY工具，」，源 intro 若再以工具名开头，
    meta/卡片就会变成「XX…工具，XX。输入…」的名称重复（实测全站 55 页）。
    允许名称前带装饰性符号（如「🧮 火锅食材分量计算器」），这类同样属于名称复述。
    名称剥掉后若只剩悬空品类词（「计算器。输入…」），一并剥掉。
    """
    s = (s or '').strip()
    name = (name or '').strip()
    if not s or not name:
        return s
    idx = s.find(name)
    if idx == -1 or idx > 6 or re.search(r'[0-9A-Za-z\u4e00-\u9fff]', s[:idx]):
        return s
    rest = s[idx + len(name):].lstrip()
    if rest[:1] in '。，：:、；;，,':
        rest = rest[1:].lstrip()
    # 工具名本身以「计算/生成/转换…」结尾时，intro 的「…计算器基于…」会在
    # 剥掉名称后剩下一个孤立的「器」字（实测 meta 出现「工具，器基于…」）。
    # 只在「器」后紧跟谓语/介词时剥离，避免误伤「器皿」「器壁」等真实主语。
    rest = re.sub(r'^器(?=(?:基于|依据|按照|按|采用|可|用于|支持|是|能|会|将|通过|根据|以|来|帮助|适合|让|把|在|的))', '', rest, count=1).lstrip()
    rest2 = _DANGLING_TYPE_RE.sub('', rest, count=1).lstrip()
    if rest2 != rest and len(rest2) >= 10:
        rest = rest2
    return rest if len(rest) >= 10 else s


def clean_zh_candidate(s, name):
    """规范化中文描述候选：解数字实体 + 剥模板前缀 + 去掉开头重复的工具名。"""
    # 部分历史 i18n.desc 用数字实体写图标（如 &#128274;），卡片按纯文本渲染会原样显示。
    # 只解数字实体，保留 &amp; 等具名实体（HTML 转义页需要原样展示）。
    s = re.sub(r'&#(?:x[0-9a-fA-F]+|\d+);',
               lambda m: html.unescape(m.group(0)), s or '').strip()
    s = strip_name_prefix(s, name)
    m = _TMPL_PREFIX_RE.match(s)
    if m:
        rest = s[m.end():].strip()
        if len(rest) >= 10:
            s = strip_name_prefix(rest, name)
    # 少数 intro 直接以「工具。输入…」开头（工具名在别处被剥掉），开头的悬空品类词同样无信息量
    rest = _DANGLING_TYPE_RE.sub('', s, count=1).lstrip()
    if rest != s and len(rest) >= 10:
        s = rest
    # 剥完只剩隐私套话尾句（源数据被模板污染）时按「无描述」处理，让调用方继续回退，
    # 避免卡片/meta 出现「XX 是一款免费的在线 YY 工具，纯前端运行、数据不上传…」。
    if re.match(r'^(?:纯前端(?:运行|处理)|免费在线工具|数据不上传|本工具)', s) and len(s) <= 80:
        return ''
    # 真实功能说明后面被追加的隐私尾句：只截尾巴，保留前半段有效描述。
    trimmed = _PRIVACY_TAIL_RE.sub('', s).rstrip('；;，, 。')
    if trimmed != s and len(trimmed) >= 18:
        s = trimmed
    return s


def is_boilerplate(desc):
    """中文描述是否为生成器模板套话。"""
    s = desc or ''
    return any(re.search(p, s) for p in ZH_BOILERPLATE)


def has_cjk(s):
    """字符串是否含中日韩（中文）字符。"""
    return bool(CJK.search(s or ''))


def is_formula_only(desc):
    """描述是否只是公式串（如「欧姆定律（V = I·R）」「税额 = 不含税 × 税率」）。

    这类串是页面里的公式标题，被写进 i18n 的 zh-CN.desc 后，卡片 / 搜索 / 导航
    会直接展示公式而非功能说明（全站 131 页）。规则与 _build.py 的 _d_bad 一致：
    含等号且中文不足 10 字；或整串只是「X（含 = 或 → 的公式）」。
    """
    d = (desc or '').strip()
    if not d:
        return False
    if d.count('=') >= 1 and len(CJK.findall(d)) < 10:
        return True
    if re.fullmatch(r'[^。]{0,24}（[^（）]*[=→][^（）]*）', d):
        return True
    return False


def _desc_skeleton(s):
    """描述/名称的骨架：去掉空格、标点、emoji 与箭头等装饰，只留字母数字与汉字。"""
    return re.sub(r'[^0-9A-Za-z\u4e00-\u9fff]', '', s or '').lower()


def is_weak_desc(desc, title):
    """判定中文描述是否只是标题重复或缺乏信息量（弱描述需改用 intro）。

    与 _build.py 分类页历史判定规则保持一致，是全站共用的唯一实现。
    """
    if not desc or not has_cjk(desc):
        return True
    if is_boilerplate(desc):        # 模板腔：看似有内容，实则零信息量
        return True
    if is_formula_only(desc):       # 公式串：用户在卡片/搜索里看不懂
        return True
    d = (desc or '').strip()
    t = (title or '').strip()
    # 带 emoji / 分隔符的名称复述（「⏰ Cron 表达式生成器」「Base64 编码 / 解码」）
    # 骨架比较能识别，否则装饰前缀会绕过下面的字面比较（实测 104 页）
    sd, st = _desc_skeleton(d), _desc_skeleton(t)
    if st:
        if sd == st:
            return True
        if sd.startswith(st) and len(sd) <= len(st) + 8:
            return True
        if st.startswith(sd) and len(st) <= len(sd) + 8:
            return True
    if not t:
        return len(d) < 12
    if d == t:                                       # 完全等于标题
        return True
    if d.startswith(t) and len(d) <= len(t) + 8:     # 标题 + 无意义后缀
        return True
    if t.startswith(d) and len(t) <= len(d) + 8:     # 标题更长，desc 只是前缀
        return True
    if len(d) <= max(len(t), 12):                    # 比标题还短，显然不是描述
        return True
    return False


def load_tool_i18n(ind):
    """加载 i18n/tools/<ind>.json（带缓存）。"""
    if ind not in _I18N_CACHE:
        fp = os.path.join(ROOT, 'i18n', 'tools', '%s.json' % ind)
        try:
            _I18N_CACHE[ind] = json.load(open(fp, encoding='utf-8')) if os.path.isfile(fp) else {}
        except Exception:
            _I18N_CACHE[ind] = {}
    return _I18N_CACHE[ind]


def slug_of(t):
    """工具条目 -> i18n 键（文件名去掉 .html）。"""
    return (t.get('file') or '').replace('.html', '')


def i18n_entry(t):
    """取该工具在 i18n/tools/<ind>.json 中的条目（dict 或 {}）。"""
    v = load_tool_i18n(t.get('industry', 'it')).get(slug_of(t))
    return v if isinstance(v, dict) else {}


def slug_name(t):
    """中文名：name 与 desc 中含中文的那个（_build.py 会对部分页做英文 title 预渲染，
    导致 name/desc 的中英属性互换，以「谁含中文」判定语言最稳）。"""
    n = t.get('name') or ''
    d = t.get('desc') or ''
    if has_cjk(n):
        return n
    if has_cjk(d):
        return d
    return n


def meta_desc(path):
    """从工具页 <meta name="description"> 取描述（只读前 12KB，带缓存）。

    path 形如 'it/gitignore-generator.html'（相对 tools/ 目录）。
    """
    if not path:
        return ''
    if path in _META_CACHE:
        return _META_CACHE[path]
    d = ''
    try:
        with open(os.path.join(ROOT, 'tools', path), encoding='utf-8', errors='ignore') as f:
            head = f.read(12000)
        m = re.search(r'<meta name="description" content="([^"]*)"', head)
        if m:
            d = html.unescape(m.group(1)).strip()
    except Exception:
        d = ''
    _META_CACHE[path] = d
    return d


def clip(s, n):
    """截断到 n 字并在末尾加省略号（不在标点/空格处留残尾）。

    英文按单词边界回退，避免搜索卡片出现 `merge a…`、`with corr…` 这类断词；
    找不到足够靠后的空格时（长 URL、无空格串）才硬截。中文无空格，沿用硬截。
    """
    s = (s or '').strip()
    if len(s) <= n:
        return s
    cut = s[:n - 1].rstrip('，,。、；;：: ')
    if cut and re.search(r'[A-Za-z0-9]', cut[-1]):
        boundary = max(cut.rfind(' '), cut.rfind('\t'), cut.rfind('-'), cut.rfind('/'), cut.rfind('('))
        if boundary >= max(1, int((n - 1) * 0.55)):
            cut = cut[:boundary].rstrip(' -–—/(,;:')
    elif cut and re.search(r'[\u4e00-\u9fff]', cut[-1]):
        # 中文优先在句末标点收口，其次在逗号/顿号收口，避免 `文…`、`与…` 这类残字
        sentence = max(cut.rfind('。'), cut.rfind('！'), cut.rfind('？'), cut.rfind('；'))
        if sentence >= int((n - 1) * 0.4):
            cut = cut[:sentence + 1]
        else:
            comma = max(cut.rfind('，'), cut.rfind('、'), cut.rfind('：'))
            if comma >= int((n - 1) * 0.55):
                cut = cut[:comma].rstrip('，、： ')
    return cut + '…'


def strip_ed_boilerplate(s):
    for pat in ED_BOILERPLATE:
        s = re.sub(pat, '', s, flags=re.I)
    return s.strip().rstrip(' .,-–—:·|')


# 本地词典翻译（scripts/zh_en_dict.py，零成本、纯构建期），缺失时降级为原样返回
try:
    from zh_en_dict import translate_text as _translate_text
except Exception:
    def _translate_text(s):
        return s or ''


def _clean_en(raw, name_en):
    """英文描述清洗：剥名字前缀 + 去套话，留 ≥20 字实质内容则返回，否则空。

    注意：name_en 仅在「确为英文名（不含中文）」时才用于剥前缀。translate_name
    对未收录的词会回退返回中文原名，若拿中文名当英文前缀去削，会把 ed 开头的中文
    品类名（如「资本资产定价模型」）误删，导致 generate_split_jsons 与主循环两次
    调用 en_desc 拿到不同 ed（一个带名、一个被削名），三端不一致。
    """
    raw = (raw or '').strip()
    if not raw:
        return ''
    # 通用模板腔「X is a free online tool.」一律视为空描述（即使 X 与当前英文名
    # 因括号空格差异未能精确匹配而剥不干净）；交由后续权威来源回退，避免卡片 ed
    # 残留「... Recommend is a」这类截断残句。
    if re.search(r'\bis a free online tool\b', raw, re.I):
        return ''
    # 直接以 Input/Case/示例 开头的算例不是功能介绍，禁止进入 meta 回退。
    if _CASE_LIKE_RE.match(raw):
        return ''
    if name_en and not has_cjk(name_en) and raw.startswith(name_en):
        raw = raw[len(name_en):].lstrip(' -–—:·|')
    clean = strip_ed_boilerplate(raw)
    # 拒绝模板腔残留：主体只是「is a / helps you / allows you」等空洞短语，
    # 或仍含「free online tool / client-side」套话标记（ED_BOILERPLATE 防漏）。
    # 否则「X is a free online tool…」削前缀后变「is a…」仍 ≥20 字会被当干净英文。
    if re.search(r'\bfree online tool\b|\bclient[- ]?side\b|100%\s*client', clean, re.I):
        return ''
    if re.match(r'^(is a|are a|helps? you|allows? you|lets you|provides? (a|an) )', clean, re.I):
        return ''
    # 尾部全角标点归一：词典翻译会把中文句末「。」直译成 " ."（如 HMAC/Java 转义），
    # has_cjk() 只拦汉字不拦 CJK 标点，残留会在英文态被审计判为缺陷。
    clean = re.sub(r'[\u3000-\u303f\uff00-\uffef]+$', '', clean).rstrip()
    return clean if len(clean) >= 20 else ''


def zh_desc(t, max_len=None, use_meta=True):
    """权威中文描述：i18n desc(强) → i18n intro → 页面 meta → desc/name 中文侧 → name。

    max_len: 截断长度（None 表示不截断）。分类页传 100、导航卡片传 32、tools.json 传 80。
    """
    name = slug_name(t)
    entry = i18n_entry(t) or {}
    zh = entry.get('zh-CN') or {}
    if not isinstance(zh, dict):
        zh = {}

    cand = zh.get('desc') if isinstance(zh.get('desc'), str) else ''
    cand = clean_zh_candidate(cand, name)
    if cand and not is_weak_desc(cand, name):
        return clip(cand, max_len) if max_len else cand

    intro = zh.get('intro') if isinstance(zh.get('intro'), str) else ''
    intro = clean_zh_candidate(intro, name)
    if intro and not is_weak_desc(intro, name):
        return clip(intro, max_len) if max_len else intro

    # 人工精翻表 DESC_OVERRIDE[0]：源数据无描述（meta==名称）时由人工补齐，
    # 优先级高于下方 meta / name 回退，确保导航与分类页中文描述同源一致
    _ov = _DESC_OVERRIDE.get((t.get('name') or '').strip())
    if _ov and isinstance(_ov, (list, tuple)) and len(_ov) >= 1 and isinstance(_ov[0], str) and _ov[0].strip():
        c = clean_zh_candidate(_ov[0], name)
        return clip(c, max_len) if max_len else c

    if use_meta:
        md = clean_zh_candidate(meta_desc(t.get('path', '')), name)
        if md and has_cjk(md) and not is_weak_desc(md, name):
            return clip(md, max_len) if max_len else md

    # i18n 与 meta 都没给力：回退 name/desc 中含中文的一侧（可能是纯名字，前端会做去重隐藏）
    return clip(name, max_len) if max_len else name


def en_desc(t, max_len=None, use_generated=True):
    """权威英文描述：i18n en-US.intro → 人工精翻表 → _en_desc.json → 词典翻译 → 英文名。

    不再读取 t['ed'] 自身作为来源：t['ed'] 是历史生成器产物（92% 为套话
    「X is a free online tool…」），且构建期 t['en'] 状态不可靠（HTML 扫描时未收录
    词会回退中文名），自引用会「读脏 ed → 清洗不足 → 返回脏英文」，并且
    generate_split_jsons 与主循环两次调用拿到不同结果，造成三端不一致。
    _build.py / gen_industry_groups 仍把本结果写回 t['ed'] 字段并落盘，供搜索索引
    与导航/分类页消费，故三端最终完全同源。

    英文态不得回落中文（2026-09-11 修复）：原第 4 步「中文兜底」会让首页热门卡片、
    分类导航、搜索卡片在 ?lang=en-US 下显示中文（实测 3210 个工具命中）。
    现改为回落英文名；缺口由 i18n/tools/_en_desc.json（scripts/gen_en_desc.py 生成）
    补齐，见该脚本说明。
    """
    entry = i18n_entry(t) or {}
    en = entry.get('en-US') or {}
    en = en if isinstance(en, dict) else {}
    name_en = (t.get('en') or '').strip()

    # 1. i18n en-US.intro（最权威的英文描述）
    c = _clean_en(en.get('intro') if isinstance(en.get('intro'), str) else '', name_en)
    if c:
        return clip(c, max_len) if max_len else c

    # 1.5. 人工精翻表 DESC_OVERRIDE[1]：优先级高于脏 ed / 翻译兜底
    _ov = _DESC_OVERRIDE.get((t.get('name') or '').strip())
    if _ov and isinstance(_ov, (list, tuple)) and len(_ov) >= 2 and isinstance(_ov[1], str):
        c = _clean_en(_ov[1], name_en)
        if c:
            return clip(c, max_len) if max_len else c

    # 2. 生成表 i18n/tools/_en_desc.json（industry/slug 索引，scripts/gen_en_desc.py 维护）
    if use_generated:
        g = _generated_desc(t)
        if g:
            c = _clean_en(g, name_en) or g
            return clip(c, max_len) if max_len else c

    # 2.5. 第三层工具英文词典（i18n/tools/en/<ind>/<slug>.json）中的完整英文说明。
    # 老页面常缺 en-US.intro，但第三层已有真实英文正文，优先于此处的机器翻译。
    c = _clean_en(_third_layer_desc(t), name_en)
    if c:
        return clip(c, max_len) if max_len else c

    # （不再读取 t['ed'] 自身：历史生成器套话，且会引入三端不一致，见函数 docstring）

    # 3. 翻译中文 zh_desc（本地词典，能翻出英文则用之）
    zh = zh_desc(t)
    if zh:
        tr = _translate_text(zh)
        if tr and tr != zh and not has_cjk(tr):
            c = _clean_en(tr, name_en)
            if c:
                return clip(c, max_len) if max_len else c

    # 4. 兜底英文名（绝不再回落中文：英文态出现中文会被判为 i18n 缺陷）
    return name_en
