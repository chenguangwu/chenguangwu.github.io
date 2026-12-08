# -*- coding: utf-8 -*-
import io, json
p = 'i18n/tools/content_deepdive.json'
d = json.load(io.open(p, encoding='utf-8'))
item = d['eco/water-footprint']
old = '具体核算以官方指南（如 GHG Protocol、省级碳排放因子）与实测数据为准。'
new = '具体核算应按 ISO 14046 / Hoekstra《水足迹评估手册》的水足迹方法，并结合企业实测与供应链数据核对。'
n = 0
for f in item.get('faqs', []):
    for k in ('a', 'answer', 'text'):
        if isinstance(f.get(k), str) and old in f[k]:
            f[k] = f[k].replace(old, new).replace('结果按公开标准与环境因子估算', '结果按公开平均系数估算')
            n += 1
print('updated', n, 'faq fields')
io.open(p, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
