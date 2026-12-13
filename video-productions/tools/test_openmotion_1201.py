import ast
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
ROOT = TOOLS.parent / "12-01_Patch_Tokens"
HANDOFF = TOOLS.parent / "handoff" / "12-01"
REPO = TOOLS.parents[1]
DEMO = REPO / "phases" / "12-multimodal-ai" / "01-vision-transformer-patch-tokens" / "code" / "main.py"

HOOK = "一张 224 的图，凭什么是 197 个 token？"
HOOK_BREAK = "一张 224 的图，<br>凭什么是 197 个 token？"
CTA = "你的视觉塔更该先改哪一项：patch、分辨率，还是池化？评论区选一个。"
XHS_TITLE = "一张图，凭什么是 197 个 token？"
COURSE_TITLE = "图像怎么变成 token"
CHAPTER = "阶段 12 · 多模态 AI　第 01 课"
COVER_TAG = "标准库几何计算器 · 示例"
BOUNDARY_LABELS = (
    "参数量来自标准库几何计算器，不是加载过的权重",
    "玩具图是 8×8 灰度，投影是示意，不是训练结果",
    "高分辨率的 token 数按网格相乘，不是模型测出来的",
)
ACT3_METRICS = (
    "197", "85.8M", "28.60B", "577", "303.5M", "306.78B", "261", "1.13B",
    "500.99B", "733", "431.9M", "558.72B", "4097", "635.7M", "5671.08B",
    "20.8x", "85.1M",
)
MOBILE_CROPS = (
    "mobile-hook", "mobile-grid", "mobile-table", "mobile-ratio", "mobile-cta",
)
CENTERED_SELECTORS = (
    "cover-question", "cover-note", "course-title", "course-chapter",
    "hook-bridge", "boundary", "cta", "comment",
)
PLANNED_CUE_RANGES = ((1, 9), (10, 18), (19, 27), (28, 36))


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


def narration_lines():
    return [line.strip() for line in (HANDOFF / "narration.txt").read_text(encoding="utf-8").splitlines() if line.strip()]


def measured_act_ranges(lines, cues):
    ranges = []
    index = 0
    groups = []
    for line in lines:
        target = alnum(line)
        acc = ""
        start = index
        while index < len(cues) and acc != target:
            acc += alnum(cues[index][2])
            index += 1
            if len(acc) > len(target):
                break
        if acc != target:
            raise AssertionError(f"cue text does not match narration line: {line}")
        groups.append((start + 1, index))
    if index != len(cues):
        raise AssertionError("subtitle cues do not cover the narration exactly once")
    for offset in range(0, len(lines), 9):
        chunk = groups[offset:offset + 9]
        ranges.append((chunk[0][0], chunk[-1][1]))
    return ranges


class OpenMotion1201Tests(unittest.TestCase):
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
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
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
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        self.assertEqual(timeline["voice"]["sha256"], sha256(ROOT / "assets" / "voice.wav"))
        self.assertEqual((timeline["voice"]["voice"], timeline["voice"]["rate"]), ("zh-CN-XiaoxiaoNeural", "+15%"))
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        lines = narration_lines()
        expected = measured_act_ranges(lines, source)
        if len(source) == len(lines):
            self.assertEqual(expected, list(PLANNED_CUE_RANGES))
        self.assertEqual(timeline["cue_count"], len(source))
        self.assertEqual([(act["first_cue"], act["last_cue"]) for act in timeline["acts"]], expected)
        for act in timeline["acts"]:
            self.assertAlmostEqual(act["start"], source[act["first_cue"] - 1][0] + 3.2, delta=0.08)
        self.assertAlmostEqual(timeline["total_duration"], source[-1][1] + 3.2, delta=0.08)

    def test_shifted_vtt_and_ass_match_source(self):
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        shifted = vtt_cues((HANDOFF / "narration.vtt").read_text(encoding="utf-8"))
        self.assertEqual(len(source), len(shifted))
        for before, after in zip(source, shifted):
            self.assertAlmostEqual(after[0], before[0] + 3.2, delta=0.002)
            self.assertAlmostEqual(after[1], before[1] + 3.2, delta=0.002)
            self.assertEqual(after[2], before[2])
        ass = (HANDOFF / "narration.ass").read_text(encoding="utf-8")
        self.assertEqual(ass.count("Dialogue:"), len(source))
        self.assertIn(",656,656,60,1", ass)
        ass_times = ass_cues(ass)
        self.assertEqual(len(ass_times), len(shifted))
        for (ass_start, ass_end), (vtt_start, vtt_end, _) in zip(ass_times, shifted):
            self.assertAlmostEqual(ass_start, vtt_start, delta=0.011)
            self.assertAlmostEqual(ass_end, vtt_end, delta=0.011)

    def test_frame_zero_hook_and_course_identity(self):
        title = (ROOT / "compositions" / "title.html").read_text(encoding="utf-8")
        self.assertIn(HOOK_BREAK, title)
        self.assertNotIn(HOOK, title)
        self.assertIn(XHS_TITLE, title)
        self.assertIn(COURSE_TITLE, title)
        self.assertIn(CHAPTER, title)
        self.assertIn(COVER_TAG, title)
        tag = dict(css_rules(title))["cover-tag"]
        self.assertEqual((rule_value(tag, "left"), rule_value(tag, "width")), (656, 608))
        self.assertNotRegex(tag, r"opacity:\s*0")
        self.assertNotRegex(title, r"\.cover(?:-question|-flow|-note|-tag)?\s*\{[^}]*opacity:\s*0")
        for selector in ("cover-question", "cover-flow", "cover-note", "cover-tag"):
            block = dict(css_rules(title))[selector]
            self.assertGreaterEqual(rule_value(block, "left"), 656)
            self.assertLessEqual(rule_value(block, "left") + rule_value(block, "width"), 1264)

    def test_hook_bridge_remains_visible_through_first_cue(self):
        title = (ROOT / "compositions" / "title.html").read_text(encoding="utf-8")
        act1 = (ROOT / "compositions" / "act1.html").read_text(encoding="utf-8")
        self.assertNotIn('tl.to("#t1201-cover"', title)
        self.assertIn(HOOK_BREAK, act1)
        self.assertNotIn(HOOK, act1)
        self.assertIn('id="a1201-hook"', act1)
        hook = dict(css_rules(act1))["hook-bridge"]
        self.assertEqual((rule_value(hook, "left"), rule_value(hook, "width")), (656, 608))
        self.assertRegex(hook, r"opacity:\s*1(?:[;}]|$)")
        self.assertNotRegex(act1, r'tl\.fromTo\("#a1201-hook"')
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        end = source[0][1] + 3.2 - timeline["acts"][0]["start"]
        hide = re.search(r'tl\.to\("#a1201-hook",\s*\{[^}]*\},\s*([0-9.]+)\);', act1)
        self.assertIsNotNone(hide)
        self.assertAlmostEqual(float(hide.group(1)), end, delta=0.02)

    def test_primary_geometry_and_centered_text(self):
        for path in (ROOT / "compositions").glob("*.html"):
            for selector, block in css_rules(path.read_text(encoding="utf-8")):
                left, width = rule_value(block, "left"), rule_value(block, "width")
                if left is not None and width is not None and selector != "kicker":
                    self.assertGreaterEqual(left, 656, (path.name, selector))
                    self.assertLessEqual(left + width, 1264, (path.name, selector))
        rules = {}
        for path in (ROOT / "compositions").glob("*.html"):
            rules.update(dict(css_rules(path.read_text(encoding="utf-8"))))
        for selector in CENTERED_SELECTORS:
            block = rules[selector]
            self.assertIsNotNone(rule_value(block, "font-size"), selector)
            self.assertLessEqual(rule_value(block, "font-size"), 64)
            if rule_value(block, "left") is None:
                self.assertIsNotNone(rule_value(block, "max-width"), selector)
                self.assertLessEqual(rule_value(block, "max-width"), 608)
        for selector in ("card", "hook-bridge", "cta", "cover-question"):
            block = rules[selector]
            self.assertEqual((rule_value(block, "left"), rule_value(block, "width")), (656, 608), selector)

    def test_boundary_labels_are_spoken_and_visible(self):
        screen = "\n".join(path.read_text(encoding="utf-8") for path in (ROOT / "compositions").glob("*.html"))
        narration = (HANDOFF / "narration.txt").read_text(encoding="utf-8")
        for label in BOUNDARY_LABELS:
            self.assertIn(label, screen)
            self.assertIn(label, narration)

    def test_parameter_and_toy_labels_precede_their_diagrams(self):
        act1 = (ROOT / "compositions" / "act1.html").read_text(encoding="utf-8")
        self.assertLess(act1.index(BOUNDARY_LABELS[0]), act1.index(BOUNDARY_LABELS[1]))
        self.assertLess(act1.index(BOUNDARY_LABELS[1]), act1.index('id="a1201-tokens"'))
        for token in ("85.8M", "FLOPs", "28.60B"):
            position = act1.find(token)
            if position != -1:
                self.assertLess(act1.index(BOUNDARY_LABELS[0]), position, token)
        narration = (HANDOFF / "narration.txt").read_text(encoding="utf-8")
        self.assertLess(narration.index(BOUNDARY_LABELS[0]), narration.index("85.8M"))
        self.assertLess(narration.index(BOUNDARY_LABELS[1]), narration.index("4 个 token"))

    def test_demo_is_stdlib_only_and_matches_saved_stdout(self):
        source = DEMO.read_text(encoding="utf-8")
        modules = []
        for node in ast.walk(ast.parse(source)):
            if isinstance(node, ast.Import):
                modules.extend(alias.name.split(".")[0] for alias in node.names)
            elif isinstance(node, ast.ImportFrom):
                self.assertEqual(node.level, 0)
                modules.append((node.module or "").split(".")[0])
        self.assertTrue(modules)
        for name in modules:
            self.assertIn(name, sys.stdlib_module_names, name)
        result = subprocess.run([sys.executable, "-I", str(DEMO)], capture_output=True, check=True)
        self.assertEqual(result.stderr, b"")
        self.assertEqual(result.stdout, (HANDOFF / "demo-output.txt").read_bytes())

    def test_act3_measured_values_are_readable(self):
        act3 = (ROOT / "compositions" / "act3.html").read_text(encoding="utf-8")
        size = rule_value(dict(css_rules(act3))["metric"], "font-size")
        self.assertGreaterEqual(size, 28)
        for value in ACT3_METRICS:
            self.assertRegex(act3, rf'class="metric">{re.escape(value)}<', value)

    def test_narration_contract_and_caption_consistency(self):
        lines = narration_lines()
        self.assertEqual(len(lines), 36)
        self.assertEqual(lines[0], HOOK)
        self.assertEqual(lines[-1], CTA)
        for label in BOUNDARY_LABELS:
            self.assertIn(label, "\n".join(lines))
        for line in lines:
            self.assertRegex(line, r"[。？！]$")
        cues = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        self.assertEqual(alnum("".join(text for _, _, text in cues)), alnum("\n".join(lines)))
        with wave.open(str(ROOT / "assets" / "voice.wav")) as handle:
            self.assertAlmostEqual(handle.getnframes() / handle.getframerate(), cues[-1][1] + 3.2, delta=0.08)

    def test_four_act_ranges_cover_every_cue_once(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        covered = [cue for act in timeline["acts"] for cue in range(act["first_cue"], act["last_cue"] + 1)]
        self.assertEqual(covered, list(range(1, timeline["cue_count"] + 1)))

    def test_visual_beats_follow_measured_speech(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        for act in timeline["acts"]:
            cue_starts = [source[i - 1][0] + 3.2 - act["start"] for i in range(act["first_cue"], act["last_cue"] + 1)]
            text = (ROOT / "compositions" / f"{act['id']}.html").read_text(encoding="utf-8")
            beats = [(element, float(target)) for element, target in re.findall(r'tl\.fromTo\("#([A-Za-z0-9_-]+)",\s*\{[^}]*\},\s*\{[^}]*\},\s*([0-9.]+)\);', text)]
            self.assertGreaterEqual(len(beats), 4, act["id"])
            for element, actual in beats:
                self.assertGreaterEqual(actual, 0.2, (act["id"], element))
                self.assertLessEqual(actual, act["duration"] - 0.8, (act["id"], element))
                self.assertLessEqual(min(abs(actual - cue) for cue in cue_starts), 0.6, (act["id"], element, actual))

    def test_cta_text_and_geometry(self):
        text = normalized((ROOT / "compositions" / "act4.html").read_text(encoding="utf-8"))
        self.assertIn(re.sub(r"\s+", "", CTA), text)
        block = dict(css_rules((ROOT / "compositions" / "act4.html").read_text(encoding="utf-8")))["cta"]
        self.assertEqual((rule_value(block, "left"), rule_value(block, "width")), (656, 608))
        self.assertLessEqual(rule_value(block, "top"), 780)

    def test_generated_artifacts_are_ignored(self):
        for relative in (
            "video-productions/12-01_Patch_Tokens/assets/voice.wav",
            "video-productions/12-01_Patch_Tokens/.hyperframes/video-state.json",
            "video-productions/output/12-01_OpenMotion_v1.mp4",
            "video-productions/output/12-01_OpenMotion_subtitled.mp4",
        ):
            result = subprocess.run(["git", "check-ignore", "-q", relative], cwd=REPO, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, relative)

    def test_review_images_and_mobile_crops_exist(self):
        expected = {"cover.png": (1920, 1080), "xiaohongshu-cover.png": (1080, 1440), "contact-sheet.png": (1920, 1080), "subtitle-contact.png": (1920, 1080)}
        for name in MOBILE_CROPS:
            expected[f"{name}.png"] = (608, 1080)
        for name, size in expected.items():
            self.assertEqual(png_size(HANDOFF / name), size, name)
        verification = json.loads((HANDOFF / "media-verification.json").read_text(encoding="utf-8"))
        for record in verification["visual_artifacts"]["mobile_spot_checks"]:
            self.assertEqual(record["sha256"], sha256(REPO / record["file"]))

    def test_media_contract_and_review_boundaries(self):
        verification = json.loads((HANDOFF / "media-verification.json").read_text(encoding="utf-8"))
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
        verification = json.loads((HANDOFF.parent / "12-01-verification.json").read_text(encoding="utf-8"))
        self.assertEqual(verification["episode"], "12-01")
        self.assertEqual(verification["prepared_xiaohongshu_title"], XHS_TITLE)
        self.assertNotIn("published on", verification["publication_status"].lower())
        self.assertIn("not published", verification["publication_status"].lower())
        for flag in ("published", "full_playback_reviewed", "listening_reviewed", "mobile_crop_reviewed", "committed", "pushed", "pull_request_created", "human_review_performed", "automated_checks_are_human_review"):
            self.assertFalse(verification["review_boundaries"][flag])
        facts = verification["source_facts"]
        self.assertTrue(facts["demo_executed"])
        self.assertIn("standard library", facts["runtime"].lower())
        self.assertEqual(tuple(facts["boundary_labels"]), BOUNDARY_LABELS)
        self.assertEqual(facts["title_duration_seconds"], 3.3)
        self.assertEqual(facts["course_title"], COURSE_TITLE)
        self.assertEqual(facts["hook"], HOOK)
        self.assertEqual(facts["comment_prompt"], CTA)
        self.assertTrue(verification["checks"]["hyperframes"]["ok"])
        self.assertEqual(verification["checks"]["hyperframes"]["lint_errors"], 0)
        self.assertEqual(verification["checks"]["hyperframes"]["runtime_errors"], 0)
        self.assertEqual(verification["checks"]["hyperframes"]["layout_errors"], 0)
        self.assertFalse(verification["checks"]["hyperframes"]["motion"]["enabled"])
        self.assertIn("not evidence", verification["checks"]["hyperframes"]["motion"]["note"])
        report = REPO / verification["checks"]["hyperframes"]["report"]
        self.assertEqual(sha256(report), verification["checks"]["hyperframes"]["sha256"])


if __name__ == "__main__":
    unittest.main()
