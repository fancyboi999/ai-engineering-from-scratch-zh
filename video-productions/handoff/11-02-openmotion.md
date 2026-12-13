# 11-02 少样本与思维链 · OpenMotion 交接单

> 状态（2026-11-27 07:46）：OpenMotion 可编辑工程与 162 秒成片 v2 已产出（含 3.2 秒课程片头），导出技术验证 passed，抽帧检查完成；**尚未完整播放、未听审、未加烧录字幕**。

## 1. 项目身份

| 字段 | 值 |
|---|---|
| projectId | `29f2b94f-9831-4bef-8d99-e69dbfd10189` |
| sessionId | `13307d67-657e-4dd2-9476-bad5e19221ce` |
| 最新 revision | `301bcd1826c0d4156d0d48549bf5fe1c0aa076f57fe69bf9fa9dee563ba72a25` |
| 最新 versionId | `d6b0f77b-3c2a-4964-a7c1-c152f859da85`（v15） |
| 工程目录 | `/Users/lirichen/.local/share/openmotion/data/projects/29f2b94f-9831-4bef-8d99-e69dbfd10189` |
| Studio | `http://127.0.0.1:60150/?session=13307d67-657e-4dd2-9476-bad5e19221ce&project=29f2b94f-9831-4bef-8d99-e69dbfd10189&embed=1` |
| 项目类型 | natural_language（原创多 composition 工程） |

## 2. 交付物

| 文件 | 说明 |
|---|---|
| `video-productions/output/11-02_OpenMotion_v2.mp4` | 1920×1080 / 30 fps / 162.0 s / H.264+AAC / 7.0 MB（含片头） |
| `video-productions/output/11-02_OpenMotion_v1.mp4` | 旧版 158.0 s，无片头，保留作对照 |
| `video-productions/output/11-02_OpenMotion_contact_v2.png` | 12 帧联系表（含片头） |
| `video-productions/handoff/11-02/narration.txt` | 38 句旁白脚本 |
| `video-productions/handoff/11-02/narration.vtt` | edge-tts 句级时间（41 段，TTS 把 17/18、29/30、39/40/41 拆开了） |
| `video-productions/handoff/11-02/contact-sheet.png` | 同联系表副本 |
| OpenMotion 导出 | `/Users/lirichen/.local/share/openmotion/data/exports/70a36979-8de8-4333-bee0-d79c120715a0/11-02 少样本与思维链 · 路径生长.mp4` |

导出 job：`70a36979-8de8-4333-bee0-d79c120715a0`（passed）。`97464468`、`10a00083` 是更早的无片头版本，已废弃。

## 3. 片头与时间轴

片头 `compositions/title.html`（0–3.2 s）：

- 课程名：`AI 工程从零开始`
- 主标题：`少样本提示、思维链与思维树`
- 章节：`阶段 11 · LLM 工程　第 02 课`
- 第 0 帧文字已完整显示（满足社交平台封面与 `first_frame_empty` 检查）；绿色短线 0.05–0.5 s 展开；2.6–3.1 s 淡出。

旁白 `full_intro2.wav` 159.848 s（原 156.648 s 前加 3.2 s 静音），整篇一次合成（`zh-CN-XiaoxiaoNeural`, rate +15%）。四幕边界与音频锚定，改动旁白会连锁影响全部时间线。

| 全局 | 本地 | 幕 | 主要内容 | 旁白 |
|---|---|---|---|---|
| 0–3.2 | — | 片头 | 课程名 + 主标题 + 章节 | 静音 |
| 3.2–39.7 | 0–36.5 | Act 1 钩子 | 问题卡 → 27 → 红叉 → 纸条 → 路径 48/−16/32/−8/24 → 78/91/95 柱 | 句 1–9 |
| 39.7–79.2 | 0–39.5 | Act 2 示例 | 零样本/少样本两卡 → 78/91 双路径 → 差距条 → 示例压缩 → 三原则门 → 结论 | 句 10–19 |
| 79.2–116.7 | 0–37.5 | Act 3 草稿纸 | 黑盒三行叠影 → 推近 → 摊平成 token 链 → 下一步标签 → o3/R1 标签 + 划掉纸条 | 句 20–28 |
| 116.7–161.2 | 0–44.5 | Act 4 路径与树 | 五路径 → 投票 4:1 → 树 → 评分 → 剪枝 → 成本条 → CTA | 句 29–41(vtt) |

## 4. 工程结构

```
index.html                 # root main 162s；挂载 title + act1–act4 + audio
compositions/title.html    # 0–3.2s
compositions/act1.html     # 3.2–39.7s
compositions/act2.html     # 39.7–79.2s
compositions/act3.html     # 79.2–116.7s
compositions/act4.html     # 116.7–161.2s
assets/imported/241f6db2-…wav  # full_intro2.wav 159.848s（当前使用）
assets/imported/879c0195-…wav  # 旧 3.2s 前缀版（1 帧空白封面）
assets/imported/e7d1691f-…wav  # 无片头版 156.648s
assets/imported/9ea7a1d3-…wav  # 第一版样片 36.432s
```

关键 id：

- 片头：`#t-course #t-title #t-rule #t-chapter`
- Act 1：`#q #n27 #x27 #note #p48 #p16 #p32 #p8 #p24 #bar78 #bar91 #bar95 #endline`
- Act 2：`#b-zero #b-few #ex1..3 #b-cmp #b-l1/l2 #b-a1/a2 #b-bar1/bar2 #b-gate1..3 #b-concl #b-fold`
- Act 3：`#c-box #c-s1..s3 #c-t1..t4 #c-next1..4 #c-depth1/2 #c-reason #c-slip #c-strike`
- Act 4：`#d-paths #d-l1..l5 #d-e1..e5 #d-vote #d-tree #d-root #d-c1..c3 #d-k1..k6 #d-cost #d-cta`

视觉语言沿用 11-01：白底、圆角节点、4px 连线、黄/桃/蓝/绿/粉、`back.out` 落点 + `strokeDashoffset` 画线；Act 2–4 开头/结尾有白色 `.fade` 遮罩做淡入淡出。

## 5. 验证

- `hyperframes check --json`：ok = true，error = 0。
- 导出技术验证：容器、h264/yuv420p、1920×1080、30/30 fps、162.0 s、AAC、全片解码 4860 帧、首/中/尾 seek、文件未变，全部 passed。
- 抽帧检查：片头（0.8 s 三行完整）、Act 1 翻转与路径、Act 2 双路径、Act 3 摊开、Act 4 树/剪枝/CTA 均可读。

剩余 warning（不阻断，已人工判断）：

- `subcomposition_blanks_before_host`（title 只占 0–3.2 s）：预期，片头本就只在前 3.2 秒。
- `connector_orphan` / `connector_detached`（`#b-l1/#b-l2`）：检查器按屏幕像素读 SVG 坐标，实际连线已完整。
- `dead_stretch` 若干（Act 2 中段、Act 3 后段 4–8 秒静止），旁白在推进，画面不动。
- `text_below_floor`：示例卡压缩后文字视觉宽度变小，检查器误判。
- `text_occluded` / contrast 1:1（`#c-s1..s3`）：黑盒内故意的低对比叠影。

## 6. 已知问题（按优先级）

1. **P0**：没有烧录字幕，只有旁白；发布前建议加底部字幕（按 VTT 41 段或重新按 38 句切）。
2. **P1**：Act 2 示例卡压缩后变成三个窄色块，「例 1/2/3」不可读；信息依靠 `#b-fold` 标签。
3. **P1**：Act 2 中段（约 52–65 s）与 Act 3 后段（约 104–116 s）画面静止 4–8 秒。
4. **P2**：Act 2 对比条标签压在线上，可移到线上方。
5. **P2**：片头 3.2 秒读三行偏快，若发布数据不好可延长到 3.8–4 s（需整体 +0.6 s 并重生成音频）。
6. **P2**：工程里保留 4 份音频资产（约 40 MB），可用 archive/ZIP 后清理。

## 7. 待办

- [ ] 加底部字幕（单层、字号 ≥28、底部 60 px；按 VTT 时间逐段淡入）。
- [ ] 修 Act 2：示例卡改为「卡片收拢 + 标签」而不是压扁文字；对比条标签移到线外。
- [ ] Act 3 后段加动作（token 淡出/「已内置」图示），减少静止。
- [ ] 完整播放 + 听审，记录 `review`（content/visual/motion/audio/privacy + limitations）。
- [ ] 发布：标题 ≤20 字；建议「思维链五个字，为什么能涨 13 分」（约 17 字）；标签 4 大词 + 2 具体词；19:00–21:00 单条发。
- [ ] 入库：脚本/VTT/联系表已在 `handoff/11-02/`；如需可编辑 ZIP，用 `openmotion_project_archive` 导出到 `output/`（不要提交 40 MB 音频）。

## 8. 继续操作

调用形状（本项目实际验证过）：

```js
// 读版本
openmotion_get_project({ projectId })
// 保存文本（必须带 expectedRevision + expectedVersionId）
openmotion_edit_project({ projectId, requestId, expectedRevision, expectedVersionId, files: [{ path, content }] })
// 导出（注意参数名是 versionId，不是 expectedVersionId）
openmotion_export_request({ projectId, requestId, expectedRevision, versionId })
// 查导出
openmotion_get_project({ projectId, exportJobId })
// 打开 Studio
openmotion_open_preview({ projectId, expectedRevision, expectedVersionId, presentation: "foreground" })
```

坑：

- 同一 `requestId` 不能用于不同输入，会报 `REQUEST_ID_CONFLICT`；重试换新 id。
- `export_request` 不接受 `expectedVersionId`，只接受 `versionId`。
- Act 2 的 `.connector` `stroke-dasharray` 必须 ≥1400（b-l1/l2 长 1230），否则只画 900 px。
- Act 4 的 `#d-e1..e5` 必须与 `#d-paths` 一起淡出，否则 CTA 画面右侧残留 24/27。
- 五个 composition 的 `data-start` 必须依次为 0 / 3.2 / 39.7 / 79.2 / 116.7，根 `data-duration=162`，音频 `data-start=3.2`；单独改一幕时长会与音频错位。
- 片头文字必须在第 0 帧就可见，否则社交平台第一帧封面是空白（`first_frame_empty`）。

环境：OpenMotion 0.1.1-3ff7f52f2b0e98dc；`edge-tts` 在 `~/.local/bin/edge-tts`；ffmpeg/ffprobe 在 `/opt/homebrew/bin`。渲染约 90–120 秒。

## 9. 背景

- 旧版成片：handdraw 177.6 s（`handdraw-jobs/11-02-cot/`）与 hypit 223.0 s（`hypit-productions/ai-engineering-zh/episodes/11-02/`）。
- 本轮方案：去掉 12 页并列，改为「一条答案路径的生长」四幕；数据沿用旧稿，制作前已对照课程 `phases/11-llm-engineering/02-few-shot-cot/`。
- 系列基线：11-01 的 OpenMotion 项目 `3c778152-8622-4310-99d9-05835eccd871`（Decision Tree，1920×1080，169.5 s）。
