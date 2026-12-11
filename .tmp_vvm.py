# -*- coding: utf-8 -*-
import io
p='scripts/verify_structural_calc.js'
s=io.open(p,encoding='utf-8').read()
marker='slug: "structural/von-mises-2d"'
i=s.find(marker)
assert i>=0
line=i
case='''{ slug: "structural/von-mises-2d", inputs: { sx: "1e200", sy: "0", t: "0" }, clicks: ["calcTool();"], expect: ["1e+194", "5e+193"], ref: "第425批：1e200 Pa 量级先在最大量级上归一化再开方，等效应力 1e200 Pa、面内/绝对剪应力 5e199 Pa 均可表示；旧实现平方溢出返回 —。" },'''
# insert before the line where slug appears; assume line is inside object and starts with { or spaces
line_start=s.rfind('\n',0,i)+1
s=s[:line_start]+case+'\n'+s[line_start:]
io.open(p,'w',encoding='utf-8',newline='\n').write(s)
print('added')
