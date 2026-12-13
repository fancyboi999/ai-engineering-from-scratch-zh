# Phase 12 OpenMotion Series Status

Updated: 2026-12-13

Phase 12 has 25 lessons. This note covers the first three. Lessons 12-04
onward are not started. Nothing in this phase is published, committed, or
opened as a pull request.

## Current delivery

| Episode | Topic | Captioned delivery | Duration | Caption cues | Xiaohongshu title | Status |
|---|---|---|---:|---:|---|---|
| 12-01 | Vision Transformer patch tokens | `12-01_OpenMotion_subtitled.mp4` | 262.100 s | 37 | 一张图，凭什么是 197 个 token？ | Prepared locally. Not published. |
| 12-02 | CLIP / SigLIP contrastive pretraining | `12-02_OpenMotion_subtitled.mp4` | 222.200 s | 46 | 没有标签，怎么认出这是狗？ | Prepared locally. Not published. |
| 12-03 | BLIP-2 Q-Former modality bridge | `12-03_OpenMotion_subtitled.mp4` | 181.400 s | 37 | 1.88 亿参数，凭什么带动 80 亿？ | Prepared locally. Not published. |

Captioned files are in `video-productions/output/`. Episode records are
`12-01-openmotion.md`, `12-02-openmotion.md`, `12-03-openmotion.md`, and the
matching `12-0x-verification.json` files.

The 12-01 frame-zero question breaks after the comma, so the second line is
`凭什么是 197 个 token？`. The 12-03 frame-zero question breaks after `桥，`, so
the second line is `凭什么接上 80 亿的大模型？`. Contract tests:
`test_openmotion_1201.py` 21/21, `test_openmotion_1202.py` 22/22, and
`test_openmotion_1203.py` 22/22 on 2026-12-13. `published`,
`full_playback_reviewed`, `listening_reviewed`, and `mobile_crop_reviewed`
stay false. Automated checks are not human review.

Phase 11 remains the seventeen published episodes in
`11-series-openmotion-status.md`. This file does not change that record.
