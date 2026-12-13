import hashlib
import json
import re
import subprocess
import sys
import unittest
import wave
from html.parser import HTMLParser
from pathlib import Path


TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent / "12-03_QFormer_Bridge"
HANDOFF = TOOLS.parent / "handoff" / "12-03"
REPO = TOOLS.parents[1]
DEMO = REPO / "phases" / "12-multimodal-ai" / "03-blip2-qformer-bridge" / "code" / "main.py"

HOOK = "1.88 亿参数的桥，<br>凭什么接上 80 亿的大模型？"
HOOK_TEXT = "1.88 亿参数的桥，凭什么接上 80 亿的大模型？"
CTA = "你的下一座桥会选哪个：Q-Former、MLP，还是重采样器？评论区选一个。"
XHS_TITLE = "1.88 亿参数，凭什么带动 80 亿？"
COURSE_TITLE = "Q-Former 模态桥"
CHAPTER = "阶段 12 · 多模态 AI\u3000第 03 课"
COVER_TAG = "标准库交叉注意力 · 示例"
BOUNDARY_LABELS = (
    "交叉注意力是标准库玩具，不是加载过的权重",
    "标准库玩具，不是 BLIP-2 的权重",
    "参数量来自论文，不是本地测量",
)
MEASURED_NUMBERS = ("0.000", "1.000", "0.199", "4.159", "0.536", "0.456", "0.155", "0.857")
MEASURED_ACT_RANGES = ((1, 12), (13, 22), (23, 30), (31, 37))
ACT_LINE_COUNTS = (12, 10, 8, 6)
MOBILE_CROPS = (
    "mobile-hook", "mobile-cost", "mobile-query", "mobile-entropy",
    "mobile-hits", "mobile-ledger", "mobile-cta",
)
CENTERED_SELECTORS = (
    "cover-question", "cover-note", "course-title", "course-chapter",
    "hook-bridge", "principle", "boundary", "cta", "comment",
)
ALLOWED_IMPORTS = {
    "from __future__ import annotations",
    "import math",
    "import random",
}
BANNED_IMPORTS = (
    "torch", "numpy", "tensorflow", "jax", "openai", "anthropic",
    "requests", "httpx", "urllib", "socket", "aiohttp", "grpc", "boto",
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


def alnum(text):
    return "".join(char for char in text if char.isalnum())


def measured_act_ranges(lines, cues):
    """Map Edge TTS cues back onto the four narration groups."""
    cursor = 0
    ranges = []
    offset = 0
    for count in ACT_LINE_COUNTS:
        first = cursor + 1
        for line in lines[offset:offset + count]:
            target = alnum(line)
            got = ""
            while got != target:
                if cursor >= len(cues):
                    raise AssertionError(f"ran out of cues while matching {line}")
                got += alnum(cues[cursor][2])
                cursor += 1
                if len(got) > len(target):
                    raise AssertionError(f"cue text does not match narration line: {line}")
        ranges.append((first, cursor))
        offset += count
    if cursor != len(cues):
        raise AssertionError(f"unconsumed cues after line mapping: {cursor} of {len(cues)}")
    return tuple(ranges)


class OpenMotion1203Tests(unittest.TestCase):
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
        lines = [line.strip() for line in (HANDOFF / "narration.txt").read_text().splitlines() if line.strip()]
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        ranges = measured_act_ranges(lines, source)
        self.assertEqual(ranges, MEASURED_ACT_RANGES)
        self.assertEqual(timeline["cue_count"], len(source))
        self.assertEqual([(act["first_cue"], act["last_cue"]) for act in timeline["acts"]], list(ranges))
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
        self.assertIn(XHS_TITLE, title)
        self.assertIn(COURSE_TITLE, title)
        self.assertIn(CHAPTER, title)
        self.assertIn(COVER_TAG, title)
        self.assertIn("第 03 课", title)
        tag = dict(css_rules(title))["cover-tag"]
        self.assertEqual((rule_value(tag, "left"), rule_value(tag, "width")), (656, 608))
        self.assertNotRegex(tag, r"opacity:\s*0")
        self.assertNotRegex(title, r"\.cover(?:-question|-flow|-note|-tag)?\s*\{[^}]*opacity:\s*0")
        for selector in ("cover-question", "cover-flow", "cover-note"):
            block = dict(css_rules(title))[selector]
            self.assertGreaterEqual(rule_value(block, "left"), 656)
            self.assertLessEqual(rule_value(block, "left") + rule_value(block, "width"), 1264)

    def test_hook_bridge_remains_visible_through_first_cue(self):
        title = (ROOT / "compositions" / "title.html").read_text()
        act1 = (ROOT / "compositions" / "act1.html").read_text()
        self.assertNotIn('tl.to("#t1203-cover"', title)
        self.assertIn(HOOK, act1)
        self.assertIn('id="a1203-hook"', act1)
        hook = dict(css_rules(act1))["hook-bridge"]
        self.assertEqual((rule_value(hook, "left"), rule_value(hook, "width")), (656, 608))
        self.assertRegex(hook, r"opacity:\s*1(?:[;}]|$)")
        self.assertNotRegex(act1, r'tl\.fromTo\("#a1203-hook"')
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        end = source[0][1] + 3.2 - timeline["acts"][0]["start"]
        hide = re.search(r'tl\.to\("#a1203-hook",\s*\{[^}]*\},\s*([0-9.]+)\);', act1)
        self.assertAlmostEqual(float(hide.group(1)), end, delta=0.15)
        self.assertNotRegex(act1, r'tl\.to\("#a1203-a1-fade",\s*\{[^}]*\},\s*0(?:\.0+)?\);')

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

    def test_boundary_labels_are_visible_and_first_is_spoken(self):
        screen = "\n".join(path.read_text() for path in (ROOT / "compositions").glob("*.html"))
        narration = (HANDOFF / "narration.txt").read_text()
        for label in BOUNDARY_LABELS:
            self.assertIn(label, screen)
        self.assertIn(BOUNDARY_LABELS[0], narration)

    def test_paper_boundary_precedes_parameter_claims(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text()
        label = BOUNDARY_LABELS[2]
        self.assertLess(act4.index(label), act4.index("1.1B"))
        self.assertLess(act4.index(label), act4.index("188M"))
        self.assertLess(act4.index(label), act4.index("2.4%"))

    def test_toy_boundary_is_on_screen_in_the_demo_act(self):
        act1 = (ROOT / "compositions" / "act1.html").read_text()
        act3 = (ROOT / "compositions" / "act3.html").read_text()
        self.assertIn(BOUNDARY_LABELS[0], act1)
        self.assertIn(BOUNDARY_LABELS[1], act3)
        self.assertLess(act3.index(BOUNDARY_LABELS[1]), act3.index("64"))

    def test_measured_numbers_are_large_and_match_demo(self):
        rules = {}
        text_all = ""
        for name in ("act1.html", "act2.html", "act3.html", "act4.html"):
            text = (ROOT / "compositions" / name).read_text(encoding="utf-8")
            text_all += text
            rules.update(dict(css_rules(text)))
        self.assertRegex(text_all, r"\.row b \{[^}]*font-size: 28px")
        self.assertRegex(text_all, r"\.stats b \{[^}]*font-size: 36px")
        self.assertGreaterEqual(rule_value(rules["principle"], "font-size"), 28)
        blob = "".join((ROOT / "compositions" / name).read_text(encoding="utf-8") for name in ("act2.html", "act3.html"))
        demo = (HANDOFF / "demo-output.txt").read_text(encoding="utf-8")
        for number in MEASURED_NUMBERS:
            self.assertIn(number, blob, number)
            self.assertIn(number, demo, number)
        self.assertNotIn("ImageNet", blob)

    def test_demo_is_stdlib_only_and_deterministic(self):
        source = DEMO.read_text(encoding="utf-8")
        imports = [
            line.strip() for line in source.splitlines()
            if re.match(r"\s*(from|import)\s+", line)
        ]
        self.assertEqual(set(imports), ALLOWED_IMPORTS)
        for banned in BANNED_IMPORTS:
            self.assertEqual([line for line in imports if banned in line], [], banned)
        runs = []
        for _ in range(2):
            result = subprocess.run(
                [sys.executable, "-I", str(DEMO)],
                capture_output=True, text=True, check=True,
            )
            self.assertEqual(result.stderr, "")
            runs.append(result.stdout)
        self.assertEqual(runs[0], runs[1])
        self.assertEqual(runs[0], (HANDOFF / "demo-output.txt").read_text(encoding="utf-8"))

    def test_narration_contract_and_caption_consistency(self):
        lines = [line.strip() for line in (HANDOFF / "narration.txt").read_text().splitlines() if line.strip()]
        self.assertEqual(len(lines), 36)
        self.assertEqual(lines[0], HOOK_TEXT)
        self.assertEqual(lines[-1], CTA)
        self.assertIn(BOUNDARY_LABELS[0], "\n".join(lines))
        for line in lines:
            self.assertRegex(line, r"[。？！]$")
        cues = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        self.assertEqual(alnum("\n".join(lines)), "".join(alnum(text) for _, _, text in cues))
        with wave.open(str(ROOT / "assets" / "voice.wav")) as handle:
            self.assertAlmostEqual(handle.getnframes() / handle.getframerate(), cues[-1][1] + 3.2, delta=0.08)

    def test_four_act_ranges_cover_every_cue_once(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        covered = [cue for act in timeline["acts"] for cue in range(act["first_cue"], act["last_cue"] + 1)]
        self.assertEqual(covered, list(range(1, timeline["cue_count"] + 1)))
        self.assertEqual(
            [(act["first_cue"], act["last_cue"]) for act in timeline["acts"]],
            list(MEASURED_ACT_RANGES),
        )

    def test_visual_beats_fall_inside_their_cue_window(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text())
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text())
        for act in timeline["acts"]:
            windows = [
                (source[i - 1][0] + 3.2 - act["start"], source[i - 1][1] + 3.2 - act["start"])
                for i in range(act["first_cue"], act["last_cue"] + 1)
            ]
            text = (ROOT / "compositions" / f"{act['id']}.html").read_text()
            beats = [(element, float(target)) for element, target in re.findall(r'tl\.fromTo\("#([A-Za-z0-9_-]+)",\s*\{[^}]*\},\s*\{[^}]*\},\s*([0-9.]+)\);', text)]
            self.assertGreaterEqual(len(beats), 4, act["id"])
            for element, actual in beats:
                self.assertGreaterEqual(actual, 0.2, (act["id"], element))
                self.assertLessEqual(actual, act["duration"] - 0.8, (act["id"], element))
                self.assertTrue(
                    any(start - 0.05 <= actual <= end + 0.05 for start, end in windows),
                    (act["id"], element, actual, windows),
                )

    def test_cta_text_and_geometry(self):
        text = normalized((ROOT / "compositions" / "act4.html").read_text())
        self.assertIn(re.sub(r"\s+", "", CTA), text)
        block = dict(css_rules((ROOT / "compositions" / "act4.html").read_text()))["cta"]
        self.assertEqual((rule_value(block, "left"), rule_value(block, "width")), (656, 608))
        self.assertLessEqual(rule_value(block, "top"), 780)

    def test_generated_artifacts_are_ignored(self):
        for relative in (
            "video-productions/12-03_QFormer_Bridge/assets/voice.wav",
            "video-productions/12-03_QFormer_Bridge/.hyperframes/video-state.json",
            "video-productions/output/12-03_OpenMotion_v1.mp4",
            "video-productions/output/12-03_OpenMotion_subtitled.mp4",
        ):
            result = subprocess.run(["git", "check-ignore", "-q", relative], cwd=REPO, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, relative)

    def test_review_images_and_mobile_crops_exist(self):
        expected = {"cover.png": (1920, 1080), "xiaohongshu-cover.png": (1080, 1440), "contact-sheet.png": (1920, 1080), "subtitle-contact.png": (1920, 1080)}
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
        verification = json.loads((HANDOFF.parent / "12-03-verification.json").read_text())
        self.assertEqual(verification["episode"], "12-03")
        self.assertEqual(verification["prepared_xiaohongshu_title"], XHS_TITLE)
        self.assertIn("not published", verification["publication_status"].lower())
        self.assertFalse(verification["publication_status"].lower().startswith("published on"))
        for flag in ("published", "full_playback_reviewed", "listening_reviewed", "mobile_crop_reviewed", "committed", "pushed", "pull_request_created", "human_review_performed", "automated_checks_are_human_review"):
            self.assertFalse(verification["review_boundaries"][flag])
        facts = verification["source_facts"]
        self.assertTrue(facts["demo_executed"])
        runtime = facts["runtime"].lower()
        self.assertIn("standard library", runtime)
        self.assertIn("no torch", runtime)
        self.assertIn("no numpy", runtime)
