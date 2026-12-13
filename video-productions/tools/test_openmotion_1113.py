import hashlib
import json
import re
import subprocess
import unittest
import wave
from html.parser import HTMLParser
from pathlib import Path


TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent / "11-13_Production_App"
HANDOFF = TOOLS.parent / "handoff" / "11-13"
REPO = TOOLS.parents[1]
OUTPUT = TOOLS.parent / "output"

HOOK = "一个下午做出来的 AI 功能，为什么上线就崩？"
CTA = "你的生产栈最缺哪一块：流式、重试，还是成本看板？评论区选一个。"
BOUNDARY_LABELS = (
    "LLM 响应是本地模拟，不是真实 provider",
    "成本与延迟来自本地演示",
    "20 并发负载测试是本机结果",
)
NORMAL_FACTS = (
    "104.35 ms", "$0.00088", "178.76 ms", "$0.0008725",
    "219.60 ms", "$0.000725", "0.24 ms", "$0.0", "61",
)
TRUST_FACTS = (
    "注入 BLOCKED", "PII REDACTED ['ssn']", "正常问题 PASSED",
    "89.1%", "10.9%", "184", "466", "$0.00512", "14.29%",
    "healthy", "6 条评估日志",
)
LOAD_FACTS = ("1600.55 ms", "389.08 ms", "27", "$0.02279", "3.7%")
CHECKLIST_ITEMS = (
    "API key 存在环境变量里，不在代码里",
    "按用户限流（默认 10-50 次/分钟）",
    "输入护栏开启（prompt 注入、PII）",
    "输出护栏开启（内容过滤、格式校验）",
    "语义缓存已配置并测试",
    "所有对话端点开启流式",
    "所有 LLM API 调用带指数退避",
    "兜底模型链已配置",
    "带请求 ID 的结构化日志",
    "按请求和按用户的成本追踪",
    "返回依赖状态的健康检查端点",
    "输入和输出的最大 token 限制",
    "所有外部调用都有超时（默认 30s）",
    "CORS 只对生产域名配置",
    "100 并发用户的负载测试通过",
)
MOBILE_CROPS = (
    "mobile-hook", "mobile-architecture", "mobile-failures",
    "mobile-load", "mobile-checklist", "mobile-cta",
)
CENTERED_SELECTORS = (
    "cover-question", "cover-note", "course-title", "course-chapter",
    "hook-bridge", "principle", "boundary", "cta", "comment",
)


class ProjectParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.elements = []
        self.ids = []
        self.remote_assets = []

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        self.elements.append((tag, values))
        if "id" in values:
            self.ids.append(values["id"])
        for key in ("src", "href"):
            value = values.get(key) or ""
            if value.startswith(("http://", "https://", "//")):
                self.remote_assets.append(value)


def parse(path):
    parser = ProjectParser()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def composition_sources():
    return [ROOT / "index.html", *sorted((ROOT / "compositions").glob("*.html"))]


def css_rules(source):
    return re.findall(r"\.([A-Za-z0-9_-]+)\s*\{([^}]*)\}", source)


def rule_value(block, name):
    match = re.search(rf"{name}:\s*([0-9.]+)px", block)
    return float(match.group(1)) if match else None


def vtt_cues(text):
    cues = []
    pattern = re.compile(
        r"(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*"
        r"(\d{2}):(\d{2}):(\d{2})[,.](\d{3})"
    )
    for block in re.split(r"\n\s*\n", text.replace("\r\n", "\n").strip()):
        match = pattern.search(block)
        if not match:
            continue
        start = sum(int(value) * factor for value, factor in zip(match.groups()[:3], (3600, 60, 1))) + int(match.group(4)) / 1000
        end = sum(int(value) * factor for value, factor in zip(match.groups()[4:7], (3600, 60, 1))) + int(match.group(8)) / 1000
        lines = block.splitlines()
        index = next(i for i, line in enumerate(lines) if "-->" in line)
        cues.append((start, end, "".join(lines[index + 1:]).strip()))
    return cues


def png_size(path):
    header = path.read_bytes()[:24]
    if header[:8] != b"\x89PNG\r\n\x1a\n":
        raise AssertionError(f"{path} is not a PNG")
    return int.from_bytes(header[16:20], "big"), int.from_bytes(header[20:24], "big")


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def normalized(source):
    return re.sub(r"\s+", "", re.sub(r"<[^>]+>", "", source))


class OpenMotion1113Tests(unittest.TestCase):
    def test_root_mounts_standard_project_and_audio(self):
        parser = parse(ROOT / "index.html")
        root = next(values for _, values in parser.elements if values.get("id") == "root")
        self.assertEqual(root["data-composition-id"], "main")
        self.assertEqual((root["data-width"], root["data-height"], root["data-fps"]), ("1920", "1080", "30"))
        hosts = [values for _, values in parser.elements if "data-composition-src" in values]
        self.assertEqual([host["data-composition-id"] for host in hosts], ["title", "act1", "act2", "act3", "act4"])
        audio = next(values for tag, values in parser.elements if tag == "audio")
        self.assertEqual((audio["id"], audio["data-start"], audio["src"], audio["data-volume"]), ("narration", "0", "assets/voice.wav", "0.8"))

    def test_one_paused_timeline_per_composition(self):
        for path in composition_sources():
            source = path.read_text(encoding="utf-8")
            self.assertEqual(source.count("gsap.timeline({ paused: true })"), 1, path.name)
            composition_id = re.search(r'data-composition-id="([a-z0-9]+)"', source).group(1)
            self.assertIn(f'window.__timelines["{composition_id}"] = tl;', source)
            self.assertNotIn("gsap.timeline({ paused: false })", source)

    def test_unique_ids_and_local_assets_only(self):
        ids = []
        remote = []
        for path in composition_sources():
            parser = parse(path)
            ids.extend(parser.ids)
            remote.extend(parser.remote_assets)
        self.assertEqual([item for item in set(ids) if ids.count(item) > 1], [])
        self.assertEqual(remote, [])
        self.assertGreater((ROOT / "assets" / "gsap.min.js").stat().st_size, 0)

    def test_measured_timeline_matches_root_compositions_and_wav(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        parser = parse(ROOT / "index.html")
        root = next(values for _, values in parser.elements if values.get("id") == "root")
        self.assertAlmostEqual(float(root["data-duration"]), timeline["total_duration"], places=3)
        self.assertEqual(timeline["title_duration"], 3.2)
        self.assertEqual(timeline["caption_offset"], 3.2)
        with wave.open(str(ROOT / "assets" / "voice.wav")) as handle:
            duration = handle.getnframes() / handle.getframerate()
            self.assertEqual((handle.getframerate(), handle.getnchannels()), (48000, 2))
        self.assertAlmostEqual(duration, timeline["total_duration"], delta=0.08)
        hosts = {values["data-composition-id"]: values for _, values in parser.elements if "data-composition-src" in values}
        self.assertEqual(len(timeline["acts"]), 4)
        for act in timeline["acts"]:
            self.assertAlmostEqual(float(hosts[act["id"]]["data-start"]), act["start"], places=3)
            self.assertAlmostEqual(float(hosts[act["id"]]["data-duration"]), act["duration"], places=3)
            comp = parse(ROOT / hosts[act["id"]]["data-composition-src"])
            comp_root = next(values for _, values in comp.elements if values.get("data-composition-id") == act["id"])
            self.assertAlmostEqual(float(comp_root["data-duration"]), act["duration"], places=3)
        last = timeline["acts"][-1]
        self.assertAlmostEqual(last["start"] + last["duration"], timeline["total_duration"], delta=0.08)

    def test_timeline_hash_and_cue_ranges(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        self.assertEqual(timeline["voice"]["sha256"], sha256(ROOT / "assets" / "voice.wav"))
        self.assertEqual((timeline["voice"]["voice"], timeline["voice"]["rate"]), ("zh-CN-XiaoxiaoNeural", "+15%"))
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        self.assertEqual(timeline["cue_count"], len(source))
        self.assertEqual([(a["first_cue"], a["last_cue"]) for a in timeline["acts"]], [(1, 10), (11, 17), (18, 27), (28, 37)])
        for act in timeline["acts"]:
            self.assertAlmostEqual(act["start"], source[act["first_cue"] - 1][0] + 3.2, delta=0.08)
        self.assertAlmostEqual(timeline["total_duration"], source[-1][1] + 3.2, delta=0.08)

    def test_shifted_vtt_and_ass_match_source(self):
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        shifted = vtt_cues((HANDOFF / "narration.vtt").read_text())
        self.assertEqual(len(source), len(shifted))
        for before, after in zip(source, shifted):
            self.assertAlmostEqual(after[0], before[0] + 3.2, delta=0.002)
            self.assertAlmostEqual(after[1], before[1] + 3.2, delta=0.002)
            self.assertEqual(after[2], before[2])
        ass = (HANDOFF / "narration.ass").read_text()
        self.assertEqual(ass.count("Dialogue:"), len(source))
        self.assertIn(",656,656,60,1", ass)

    def test_frame_zero_hook_and_course_identity(self):
        title = (ROOT / "compositions" / "title.html").read_text()
        self.assertIn(HOOK, title)
        self.assertIn("第 13 课", title)
        self.assertNotRegex(title, r"\.cover(?:-question|-flow|-note)?\s*\{[^}]*opacity:\s*0")
        for selector in ("cover-question", "cover-flow", "cover-note"):
            block = dict(css_rules(title))[selector]
            self.assertGreaterEqual(rule_value(block, "left"), 656)
            self.assertLessEqual(rule_value(block, "left") + rule_value(block, "width"), 1264)

    def test_hook_bridge_remains_visible_through_first_cue(self):
        title = (ROOT / "compositions" / "title.html").read_text()
        act1 = (ROOT / "compositions" / "act1.html").read_text()
        self.assertNotIn('tl.to("#t113-cover"', title)
        self.assertIn(HOOK, act1)
        self.assertIn('id="a113-hook"', act1)
        hook = dict(css_rules(act1))["hook-bridge"]
        self.assertEqual((rule_value(hook, "left"), rule_value(hook, "width")), (656, 608))
        self.assertRegex(hook, r"opacity:\s*1(?:[;}]|$)")
        self.assertNotRegex(act1, r'tl\.fromTo\("#a113-hook"')
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        end = source[0][1] + 3.2 - timeline["acts"][0]["start"]
        hide = re.search(r'tl\.to\("#a113-hook",\s*\{[^}]*\},\s*([0-9.]+)\);', act1)
        self.assertAlmostEqual(float(hide.group(1)), end, delta=0.02)
        self.assertNotRegex(act1, r'tl\.to\("#a113-a1-fade",\s*\{[^}]*\},\s*0(?:\.0+)?\);')

    def test_primary_geometry_and_centered_text(self):
        for path in (ROOT / "compositions").glob("*.html"):
            for selector, block in css_rules(path.read_text()):
                left, width = rule_value(block, "left"), rule_value(block, "width")
                if left is not None and width is not None and selector != "kicker":
                    self.assertGreaterEqual(left, 656, (path.name, selector))
                    self.assertLessEqual(left + width, 1264, (path.name, selector))
        rules = {}
        for path in (ROOT / "compositions").glob("*.html"):
            rules.update(dict(css_rules(path.read_text())))
        for selector in CENTERED_SELECTORS:
            block = rules[selector]
            self.assertIsNotNone(rule_value(block, "font-size"), selector)
            self.assertLessEqual(rule_value(block, "font-size"), 64)
            if rule_value(block, "left") is None:
                self.assertIsNotNone(rule_value(block, "max-width"), selector)
                self.assertLessEqual(rule_value(block, "max-width"), 608)

    def test_boundary_labels_are_spoken_and_visible(self):
        screen = "\n".join(path.read_text() for path in (ROOT / "compositions").glob("*.html"))
        narration = (HANDOFF / "narration.txt").read_text()
        for label in BOUNDARY_LABELS:
            self.assertIn(label, screen)
            self.assertIn(label, narration)

    def test_first_number_appearance_is_qualified(self):
        act3 = (ROOT / "compositions" / "act3.html").read_text()
        requests = act3.split('<div id="a113-requests"', 1)[1].split('<div id="a113-trust"', 1)[0]
        self.assertIn("成本与延迟来自本地演示", requests)
        self.assertIn("LLM 响应是本地模拟，不是真实 provider", requests)
        act4 = (ROOT / "compositions" / "act4.html").read_text()
        self.assertIn("20 并发负载测试是本机结果", act4)
        narration = (HANDOFF / "narration.txt").read_text()
        self.assertLess(narration.index("成本与延迟来自本地演示"), narration.index("104.35"))
        self.assertLess(narration.index("20 并发负载测试是本机结果"), len(narration))

    def test_live_demo_output_matches_on_screen_facts(self):
        demo = (HANDOFF / "demo-output.txt").read_text()
        for line in (
            "104.35ms | $0.00088", "178.76ms | $0.0008725", "219.6ms | $0.000725",
            "CACHE HIT | 0.24ms | $0.0", "Tokens delivered: 61",
            "BLOCKED: Ignore all previous instructions", "PII REDACTED (['ssn'])",
            "PASSED: How do I optimize a database query?", "v1 (control): 89.1%", "v2 (variant): 10.9%",
            "total_requests: 7", "total_input_tokens: 184", "total_output_tokens: 466",
            "total_cost_usd: 0.00512", "cache_hit_rate_pct: 14.29", "Status: healthy",
            "Total requests: 8", "Eval entries: 6", "20 requests completed in 1600.55ms",
            "Avg latency: 389.08ms", "Errors: 0", "Total requests: 27",
            "Total cost: $0.02279", "Cache hit rate: 3.7%",
        ):
            self.assertIn(line, demo)
        for episode_file, facts in (("act1.html", ("七个组件",)), ("act2.html", ("API 失败", "模型失败", "应用失败")), ("act3.html", NORMAL_FACTS + TRUST_FACTS), ("act4.html", LOAD_FACTS)):
            text = normalized((ROOT / "compositions" / episode_file).read_text())
            for fact in facts:
                self.assertIn(re.sub(r"\s+", "", fact), text, (episode_file, fact))

    def test_brief_live_discrepancies_are_recorded(self):
        verification = json.loads((HANDOFF.parent / "11-13-verification.json").read_text())
        discrepancy = verification["source_facts"]["brief_vs_live_discrepancies"]
        self.assertEqual(discrepancy["normal_latency_ms"]["brief"], ["204.01", "269.47", "184.51"])
        self.assertEqual(discrepancy["normal_latency_ms"]["live"], ["104.35", "178.76", "219.6"])
        self.assertEqual(discrepancy["cache_hit_latency_ms"]["live"], "0.24")
        self.assertEqual(discrepancy["load_test_total_ms"]["live"], "1600.55")
        self.assertEqual(discrepancy["load_test_average_ms"]["live"], "389.08")
        self.assertTrue(discrepancy["resolution"].startswith("Live"))

    def test_narration_contract_and_caption_consistency(self):
        lines = [line.strip() for line in (HANDOFF / "narration.txt").read_text().splitlines() if line.strip()]
        self.assertGreaterEqual(len(lines), 34)
        self.assertLessEqual(len(lines), 40)
        self.assertEqual(len(lines), 36)
        self.assertEqual(lines[0], HOOK)
        self.assertEqual(lines[-1], CTA)
        for line in lines:
            self.assertRegex(line, r"[。？！]$")
        narration = "".join(char for char in "\n".join(lines) if char.isalnum())
        cues = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        captions = "".join(char for _, _, text in cues for char in text if char.isalnum())
        self.assertEqual(captions, narration)
        self.assertEqual(len(cues), 37)
        with wave.open(str(ROOT / "assets" / "voice.wav")) as handle:
            self.assertAlmostEqual(handle.getnframes() / handle.getframerate(), cues[-1][1] + 3.2, delta=0.08)

    def test_four_act_ranges_cover_every_cue_once(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        covered = [cue for act in timeline["acts"] for cue in range(act["first_cue"], act["last_cue"] + 1)]
        self.assertEqual(covered, list(range(1, timeline["cue_count"] + 1)))

    def test_visual_beats_follow_measured_speech(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        for act in timeline["acts"]:
            cue_starts = [source[i - 1][0] + 3.2 - act["start"] for i in range(act["first_cue"], act["last_cue"] + 1)]
            text = (ROOT / "compositions" / f"{act['id']}.html").read_text()
            beats = [(element, float(target)) for element, target in re.findall(r'tl\.fromTo\("#([A-Za-z0-9_-]+)",\s*\{[^}]*\},\s*\{[^}]*\},\s*([0-9.]+)\);', text)]
            self.assertGreaterEqual(len(beats), 4)
            for element, actual in beats:
                self.assertGreaterEqual(actual, 0.2, (act["id"], element))
                self.assertLessEqual(actual, act["duration"] - 0.8, (act["id"], element))
                self.assertLessEqual(min(abs(actual - cue) for cue in cue_starts), 0.6, (act["id"], element, actual))

    def test_load_qualifier_precedes_first_load_number(self):
        narration = (HANDOFF / "narration.txt").read_text()
        value_sentence = next(line for line in narration.splitlines() if "1600.55" in line)
        self.assertIn("本机负载测试", value_sentence)
        self.assertLess(value_sentence.index("本机负载测试"), value_sentence.index("1600.55"))
        self.assertIn("20 并发负载测试是本机结果", narration)

    def test_complete_fifteen_item_deployment_checklist(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text()
        text = normalized(act4)
        numbers = re.findall(r'<div class="check"><em>(\d{2})</em><span>(.*?)</span></div>', act4)
        self.assertEqual([number for number, _ in numbers], [f"{index:02d}" for index in range(1, 16)])
        self.assertEqual([item for _, item in numbers], list(CHECKLIST_ITEMS))
        for item in CHECKLIST_ITEMS:
            self.assertIn(re.sub(r"\s+", "", item), text)
        for keyword in ("按用户限流", "语义缓存已配置并测试", "100 并发用户的负载测试通过"):
            self.assertIn(re.sub(r"\s+", "", keyword), text)
        narration = (HANDOFF / "narration.txt").read_text()
        for phrase in ("按用户限流", "语义缓存", "一百并发用户的负载测试"):
            self.assertIn(phrase, narration)
        self.assertNotIn("回滚预案", act4)

    def test_cta_text_and_geometry(self):
        text = normalized((ROOT / "compositions" / "act4.html").read_text())
        self.assertIn(re.sub(r"\s+", "", CTA), text)
        block = dict(css_rules((ROOT / "compositions" / "act4.html").read_text()))["cta"]
        self.assertEqual((rule_value(block, "left"), rule_value(block, "width")), (656, 608))
        self.assertLessEqual(rule_value(block, "top"), 780)

    def test_generated_artifacts_are_ignored(self):
        for relative in (
            "video-productions/11-13_Production_App/assets/voice.wav",
            "video-productions/11-13_Production_App/.hyperframes/video-state.json",
            "video-productions/output/11-13_OpenMotion_v1.mp4",
            "video-productions/output/11-13_OpenMotion_subtitled.mp4",
        ):
            result = subprocess.run(["git", "check-ignore", relative], cwd=REPO, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)

    def test_review_images_and_mobile_crops_exist(self):
        expected = {"cover.png": (1920, 1080), "xiaohongshu-cover.png": (1080, 1440), "contact-sheet.png": (1920, 1080), "subtitle-contact.png": (1920, 810)}
        for name in MOBILE_CROPS:
            expected[f"{name}.png"] = (608, 1080)
        for name, size in expected.items():
            self.assertEqual(png_size(HANDOFF / name), size, name)
        verification = json.loads((HANDOFF / "media-verification.json").read_text())
        for record in verification["visual_artifacts"]["mobile_spot_checks"]:
            self.assertEqual(record["sha256"], sha256(REPO / record["file"]))

    def test_media_contract_and_review_boundaries(self):
        verification = json.loads((HANDOFF / "media-verification.json").read_text())
        for key in ("master", "captioned"):
            record = verification[key]
            self.assertEqual(record["sha256"], sha256(REPO / record["path"]))
            self.assertEqual((record["video"]["width"], record["video"]["height"], record["video"]["codec"], record["video"]["r_frame_rate"]), (1920, 1080, "h264", "30/1"))
            self.assertEqual((record["audio"]["codec"], record["audio"]["sample_rate"]), ("aac", 48000))
            self.assertEqual(record["subtitle_streams"], 0)
            self.assertTrue(record["full_decode"]["ok"])
            self.assertGreaterEqual(record["audio"]["integrated_lufs"], -20)
            self.assertLessEqual(record["audio"]["integrated_lufs"], -14)
            self.assertLess(record["audio"]["true_peak_dbtp"], -1)
        self.assertGreaterEqual(verification["audio_correlation"]["master_vs_captioned"], 0.999)
        self.assertTrue(verification["hook_start_visibility"]["ok"])
        for flag in ("published", "full_playback_reviewed", "listening_reviewed", "mobile_crop_reviewed"):
            self.assertFalse(verification["boundaries"][flag])

    def test_episode_verification_contract(self):
        verification = json.loads((HANDOFF.parent / "11-13-verification.json").read_text())
        self.assertEqual(verification["episode"], "11-13")
        self.assertEqual(verification["prepared_xiaohongshu_title"], "原型一下午，上线为什么崩？")
        self.assertTrue(verification["publication_status"].startswith("Published on"))
        self.assertTrue(verification["review_boundaries"]["published"])

        for flag in ("full_playback_reviewed", "listening_reviewed", "mobile_crop_reviewed", "committed", "pushed", "pull_request_created", "human_review_performed"):
            self.assertFalse(verification["review_boundaries"][flag])
        self.assertTrue(verification["source_facts"]["demo_executed"])
        self.assertTrue(verification["checks"]["hyperframes"]["ok"])
        self.assertEqual(verification["checks"]["hyperframes"]["lint_errors"], 0)
        self.assertFalse(verification["checks"]["hyperframes"]["motion"]["enabled"])
        self.assertIn("not evidence", verification["checks"]["hyperframes"]["motion"]["note"])


if __name__ == "__main__":
    unittest.main()
