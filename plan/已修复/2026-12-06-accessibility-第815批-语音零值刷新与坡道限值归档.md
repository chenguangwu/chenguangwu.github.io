# 第815批：语音历史零值刷新与坡道限值归档

`tools/accessibility/voice-synthesis.html` 回填历史在调用 `__vsExtras()` 前已置 `__vsSkip=false`，零音调/零音量会重绘统计表；`ramp-slope.html` 已校验 `H<1 || X<2 || H>300 || X>50` 并清空旧结果，0.5 cm、X=1 均被拦截。原卡归档；本批未改源码。
