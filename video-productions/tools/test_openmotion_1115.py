import hashlib
import json
import re
import subprocess
import unittest
import wave
from html.parser import HTMLParser
from pathlib import Path


TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent / "11-15_Prompt_Caching"
HANDOFF = TOOLS.parent / "handoff" / "11-15"
REPO = TOOLS.parents[1]
OUTPUT = TOOLS.parent / "output"

HOOK = "同样的 15,000 token 前缀，为什么每轮都付全价？"
CTA = "你的缓存最常死在哪：时间戳、顺序，还是差一个字节？评论区选一个。"
TITLE = "同样前缀，为什么每轮全价？"
BOUNDARY_LABELS = (
    "记账按公开定价模拟，不是真实账单",
    "命中要求前缀逐字节一致",
    "TTL 内复用不足会亏本",
)
MOBILE_CROPS = (
    "mobile-hook", "mobile-layout", "mobile-breakeven",
    "mobile-providers", "mobile-cta",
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


def ass_cues(text):
    cues = []
    pattern = re.compile(
        r"Dialogue: 0,(\d+):(\d{2}):(\d{2})\.(\d{2}),"
        r"(\d+):(\d{2}):(\d{2})\.(\d{2}),"
    )
    for line in text.splitlines():
        match = pattern.search(line)
        if not match:
            continue
        groups = match.groups()
        start = int(groups[0]) * 3600 + int(groups[1]) * 60 + int(groups[2]) + int(groups[3]) / 100
        end = int(groups[4]) * 3600 + int(groups[5]) * 60 + int(groups[6]) + int(groups[7]) / 100
        cues.append((start, end))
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


class OpenMotion1115Tests(unittest.TestCase):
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
        self.assertEqual(timeline["title_duration"], 3.3)
        self.assertEqual(timeline["caption_offset"], 3.2)
        with wave.open(str(ROOT / "assets" / "voice.wav")) as handle:
            duration = handle.getnframes() / handle.getframerate()
            self.assertEqual((handle.getframerate(), handle.getnchannels()), (48000, 2))
        self.assertAlmostEqual(duration, timeline["total_duration"], delta=0.08)
        hosts = {values["data-composition-id"]: values for _, values in parser.elements if "data-composition-src" in values}
        self.assertEqual(hosts["title"]["data-duration"], "3.3")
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
        self.assertEqual([(a["first_cue"], a["last_cue"]) for a in timeline["acts"]], [(1, 10), (11, 20), (21, 30), (31, len(source))])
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
        ass_times = ass_cues(ass)
        self.assertEqual(len(ass_times), len(shifted))
        for (ass_start, ass_end), (vtt_start, vtt_end, _) in zip(ass_times, shifted):
            self.assertAlmostEqual(ass_start, vtt_start, delta=0.011)
            self.assertAlmostEqual(ass_end, vtt_end, delta=0.011)

    def test_frame_zero_hook_and_course_identity(self):
        title = (ROOT / "compositions" / "title.html").read_text()
        self.assertIn(HOOK, title)
        self.assertIn(TITLE, title)
        self.assertIn("第 15 课", title)
        self.assertNotRegex(title, r"\.cover(?:-question|-flow|-note)?\s*\{[^}]*opacity:\s*0")
        for selector in ("cover-question", "cover-flow", "cover-note"):
            block = dict(css_rules(title))[selector]
            self.assertGreaterEqual(rule_value(block, "left"), 656)
            self.assertLessEqual(rule_value(block, "left") + rule_value(block, "width"), 1264)

    def test_hook_bridge_remains_visible_through_first_cue(self):
        title = (ROOT / "compositions" / "title.html").read_text()
        act1 = (ROOT / "compositions" / "act1.html").read_text()
        self.assertNotIn('tl.to("#t115-cover"', title)
        self.assertIn(HOOK, act1)
        self.assertIn('id="a115-hook"', act1)
        hook = dict(css_rules(act1))["hook-bridge"]
        self.assertEqual((rule_value(hook, "left"), rule_value(hook, "width")), (656, 608))
        self.assertRegex(hook, r"opacity:\s*1(?:[;}]|$)")
        self.assertNotRegex(act1, r'tl\.fromTo\("#a115-hook"')
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        end = source[0][1] + 3.2 - timeline["acts"][0]["start"]
        hide = re.search(r'tl\.to\("#a115-hook",\s*\{[^}]*\},\s*([0-9.]+)\);', act1)
        self.assertAlmostEqual(float(hide.group(1)), end, delta=0.02)
        self.assertNotRegex(act1, r'tl\.to\("#a115-a1-fade",\s*\{[^}]*\},\s*0(?:\.0+)?\);')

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

    def test_first_simulation_label_is_qualified(self):
        act1 = (ROOT / "compositions" / "act1.html").read_text()
        self.assertIn(f'id="a115-local" class="boundary">{BOUNDARY_LABELS[0]}', act1)
        self.assertLess(act1.index(BOUNDARY_LABELS[0]), act1.index("$0.90"))
        narration = (HANDOFF / "narration.txt").read_text()
        self.assertLess(narration.index(BOUNDARY_LABELS[0]), narration.index("一美元"))

    def test_live_demo_output_matches_on_screen_facts(self):
        demo = (HANDOFF / "demo-output.txt").read_text()
        for line in (
            "Scenario: 500 requests, 3 rotating prefixes (15K tok each), 4s apart",
            "writes    21  reads   479  misses     0",
            "input cost  $19.6838",
            "vs no-cache $115.5000  ->  saves  83.0%",
            "per 1K req  $39.3675",
            "input cost  $15.5325",
            "saves  86.6%",
            "per 1K req  $31.0650",
            "input cost  $19.8625",
            "vs no-cache $38.5000  ->  saves  48.4%",
            "per 1K req  $39.7250",
            "input cost  $ 2.6359",
            "storage     $ 0.0006",
            "vs no-cache $ 9.6250  ->  saves  72.6%",
            "per 1K req  $ 5.2730",
        ):
            self.assertIn(line, demo)
        act3 = normalized((ROOT / "compositions" / "act3.html").read_text())
        for fact in (
            "500请求", "3个轮换前缀", "15,000token", "4秒",
            "21写/479读/0未命中", "$19.6838", "$115.5000", "省83.0%", "$39.3675/1K请求",
            "$15.5325", "省86.6%", "$31.0650/1K请求",
            "$19.8625", "$38.5000", "省48.4%", "$39.7250/1K请求",
            "$2.6359", "$0.0006存储", "$9.6250", "省72.6%", "$5.2730/1K请求",
        ):
            self.assertIn(re.sub(r"\s+", "", fact), act3, fact)

    def test_break_even_factors_are_visible(self):
        act2 = normalized((ROOT / "compositions" / "act2.html").read_text())
        for fact in ("1写+1读", "0.675x", "1写+10读", "0.205x", "1小时TTL", "写入2x", "两次读取才回本"):
            self.assertIn(re.sub(r"\s+", "", fact), act2, fact)
        self.assertIn("Helpful", act2)
        self.assertNotIn("helpfulassistant", act2.lower())

    def test_required_value_type_sizes_and_provider_wording(self):
        act3 = (ROOT / "compositions" / "act3.html").read_text()
        self.assertIn("三家 provider · 四组账本", act3)
        for pattern in (
            r"\.p-head b\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.p-head em\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.p-meta\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.p-cost b\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.p-cost span\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.p-per\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.scenario span\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.label\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
            r"\.source-note\s*\{[^}]*font-size:\s*(?:2[89]|[3-9][0-9])px",
        ):
            self.assertRegex(act3, pattern)
        self.assertIn('id="a115-panel-a"', act3)
        self.assertIn('id="a115-panel-b"', act3)
        act1 = (ROOT / "compositions" / "act1.html").read_text()
        self.assertIn("按 $3/M 输入价", act1)
        for name in ("act1.html", "act2.html"):
            rules = dict(css_rules((ROOT / "compositions" / name).read_text()))
            self.assertGreaterEqual(rule_value(rules["boundary"], "font-size"), 28)

    def test_narration_contract_and_caption_consistency(self):
        lines = [line.strip() for line in (HANDOFF / "narration.txt").read_text().splitlines() if line.strip()]
        self.assertGreaterEqual(len(lines), 34)
        self.assertLessEqual(len(lines), 40)
        self.assertEqual(len(lines), 38)
        self.assertEqual(lines[0], HOOK)
        self.assertEqual(lines[-1], CTA)
        self.assertIn("Helpful 和 helpful", lines[14])
        self.assertNotIn("helpful assistant", "\n".join(lines))
        for line in lines:
            self.assertRegex(line, r"[。？！]$")
        narration = "".join(char for char in "\n".join(lines) if char.isalnum())
        cues = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        captions = "".join(char for _, _, text in cues for char in text if char.isalnum())
        self.assertEqual(captions, narration)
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

    def test_cta_text_and_geometry(self):
        text = normalized((ROOT / "compositions" / "act4.html").read_text())
        self.assertIn(re.sub(r"\s+", "", CTA), text)
        block = dict(css_rules((ROOT / "compositions" / "act4.html").read_text()))["cta"]
        self.assertEqual((rule_value(block, "left"), rule_value(block, "width")), (656, 608))
        self.assertLessEqual(rule_value(block, "top"), 780)

    def test_generated_artifacts_are_ignored(self):
        for relative in (
            "video-productions/11-15_Prompt_Caching/assets/voice.wav",
            "video-productions/11-15_Prompt_Caching/.hyperframes/video-state.json",
            "video-productions/output/11-15_OpenMotion_v1.mp4",
            "video-productions/output/11-15_OpenMotion_subtitled.mp4",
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
        samples = [sample["global_seconds"] for sample in verification["hook_start_visibility"]["samples"]]
        self.assertIn(3.25, samples)
        for flag in ("published", "full_playback_reviewed", "listening_reviewed", "mobile_crop_reviewed", "automated_checks_are_human_review"):
            self.assertFalse(verification["boundaries"][flag])

    def test_episode_verification_contract(self):
        verification = json.loads((HANDOFF.parent / "11-15-verification.json").read_text())
        self.assertEqual(verification["episode"], "11-15")
        self.assertEqual(verification["prepared_xiaohongshu_title"], TITLE)
        self.assertTrue(verification["publication_status"].startswith("Published on"))
        self.assertTrue(verification["review_boundaries"]["published"])

        for flag in ("full_playback_reviewed", "listening_reviewed", "mobile_crop_reviewed", "committed", "pushed", "pull_request_created", "human_review_performed", "automated_checks_are_human_review"):
            self.assertFalse(verification["review_boundaries"][flag])
        facts = verification["source_facts"]
        self.assertTrue(facts["demo_executed"])
        self.assertEqual(facts["scenario"], {"requests": 500, "rotating_prefixes": 3, "prefix_tokens": 15000, "seconds_between": 4})
        providers = facts["providers"]
        self.assertEqual((providers["anthropic_5m"]["writes"], providers["anthropic_5m"]["reads"], providers["anthropic_5m"]["misses"]), (21, 479, 0))
        self.assertAlmostEqual(providers["anthropic_5m"]["cost"], 19.6838)
        self.assertAlmostEqual(providers["anthropic_5m"]["baseline"], 115.5)
        self.assertAlmostEqual(providers["anthropic_5m"]["saved_fraction"], 0.83)
        self.assertAlmostEqual(providers["anthropic_5m"]["per_1k"], 39.3675)
        self.assertEqual((providers["anthropic_1h"]["writes"], providers["anthropic_1h"]["reads"]), (3, 497))
        self.assertAlmostEqual(providers["anthropic_1h"]["cost"], 15.5325)
        self.assertAlmostEqual(providers["anthropic_1h"]["saved_fraction"], 0.866)
        self.assertAlmostEqual(providers["anthropic_1h"]["per_1k"], 31.065)
        self.assertEqual((providers["openai_gpt5"]["writes"], providers["openai_gpt5"]["reads"]), (3, 497))
        self.assertAlmostEqual(providers["openai_gpt5"]["cost"], 19.8625)
        self.assertAlmostEqual(providers["openai_gpt5"]["baseline"], 38.5)
        self.assertAlmostEqual(providers["openai_gpt5"]["saved_fraction"], 0.484)
        self.assertAlmostEqual(providers["openai_gpt5"]["per_1k"], 39.725)
        self.assertEqual((providers["gemini_3_pro"]["writes"], providers["gemini_3_pro"]["reads"]), (3, 497))
        self.assertAlmostEqual(providers["gemini_3_pro"]["cost"], 2.6359)
        self.assertAlmostEqual(providers["gemini_3_pro"]["storage"], 0.0006)
        self.assertAlmostEqual(providers["gemini_3_pro"]["baseline"], 9.625)
        self.assertAlmostEqual(providers["gemini_3_pro"]["saved_fraction"], 0.726)
        self.assertAlmostEqual(providers["gemini_3_pro"]["per_1k"], 5.273)
        self.assertEqual(facts["break_even"], {"one_write_one_read": 0.675, "one_write_ten_reads": 0.205, "one_hour_write_multiplier": 2, "one_hour_reads_to_break_even": 2})
        self.assertEqual(tuple(facts["boundary_labels"]), BOUNDARY_LABELS)
        self.assertEqual(facts["title_duration_seconds"], 3.3)
        self.assertTrue(verification["checks"]["hyperframes"]["ok"])
        self.assertEqual(verification["checks"]["hyperframes"]["lint_errors"], 0)
        self.assertFalse(verification["checks"]["hyperframes"]["motion"]["enabled"])
        self.assertIn("not evidence", verification["checks"]["hyperframes"]["motion"]["note"])


if __name__ == "__main__":
    unittest.main()
