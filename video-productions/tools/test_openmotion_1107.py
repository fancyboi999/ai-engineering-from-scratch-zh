import hashlib
import json
import re
import subprocess
import unittest
import wave
from html.parser import HTMLParser
from pathlib import Path


TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent / "11-07_Advanced_RAG"
HANDOFF = TOOLS.parent / "handoff" / "11-07"
REPO = TOOLS.parents[1]

BOUNDARY_LABELS = (
    "TF-IDF 教学基线，不是神经语义嵌入",
    "词重叠重排器，不是 cross-encoder",
    "模板 HyDE，不是真实 LLM 假设答案",
    "小样本演示，不代表生产效果",
    "source-level HIT ≠ 答案正确",
)

DEMO_FACTS = (
    "4.9526",
    "0.3773",
    "0.0328",
    "5.1639",
    "0.3069",
    "0.3052",
    "555",
    "23",
    "3.8",
    "1.00",
    "0.67",
    "$50",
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
        start = (
            int(match.group(1)) * 3600
            + int(match.group(2)) * 60
            + int(match.group(3))
            + int(match.group(4)) / 1000
        )
        end = (
            int(match.group(5)) * 3600
            + int(match.group(6)) * 60
            + int(match.group(7))
            + int(match.group(8)) / 1000
        )
        text_lines = block.splitlines()
        timing_index = next(i for i, line in enumerate(text_lines) if "-->" in line)
        cues.append((start, end, "".join(text_lines[timing_index + 1 :]).strip()))
    return cues


class OpenMotion1107Tests(unittest.TestCase):
    def test_root_mounts_title_four_acts_and_audio(self):
        parser = parse(ROOT / "index.html")
        root = next(values for _, values in parser.elements if values.get("id") == "root")
        self.assertEqual(root["data-composition-id"], "main")
        self.assertEqual(root["data-width"], "1920")
        self.assertEqual(root["data-height"], "1080")
        self.assertEqual(root["data-fps"], "30")
        hosts = [values for _, values in parser.elements if "data-composition-src" in values]
        self.assertEqual(
            [host["data-composition-id"] for host in hosts],
            ["title", "act1", "act2", "act3", "act4"],
        )
        audio = next(values for tag, values in parser.elements if tag == "audio")
        self.assertEqual(audio["id"], "narration")
        self.assertEqual(audio["data-start"], "0")
        self.assertEqual(audio["src"], "assets/voice.wav")

    def test_timeline_duration_agrees_with_root_and_wav(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        parser = parse(ROOT / "index.html")
        root = next(values for _, values in parser.elements if values.get("id") == "root")
        self.assertAlmostEqual(float(root["data-duration"]), timeline["total_duration"], places=3)
        self.assertEqual(timeline["title_duration"], 3.2)
        self.assertEqual(timeline["caption_offset"], 3.2)

        with wave.open(str(ROOT / "assets" / "voice.wav")) as handle:
            wav_duration = handle.getnframes() / handle.getframerate()
            self.assertEqual(handle.getframerate(), 48000)
            self.assertEqual(handle.getnchannels(), 2)
        self.assertAlmostEqual(wav_duration, timeline["total_duration"], delta=0.08)
        self.assertAlmostEqual(
            wav_duration, float(root["data-duration"]), delta=0.08
        )

        hosts = {
            values["data-composition-id"]: values
            for _, values in parser.elements
            if "data-composition-src" in values
        }
        self.assertAlmostEqual(float(hosts["title"]["data-duration"]), 3.2, places=3)
        self.assertEqual(len(timeline["acts"]), 4)
        for act in timeline["acts"]:
            host = hosts[act["id"]]
            self.assertAlmostEqual(float(host["data-start"]), act["start"], places=3)
            self.assertAlmostEqual(float(host["data-duration"]), act["duration"], places=3)
            composition = parse(ROOT / host["data-composition-src"])
            composition_root = next(
                values
                for _, values in composition.elements
                if values.get("data-composition-id") == act["id"]
            )
            self.assertAlmostEqual(
                float(composition_root["data-duration"]), act["duration"], places=3
            )
        last = timeline["acts"][-1]
        self.assertAlmostEqual(last["start"] + last["duration"], timeline["total_duration"], delta=0.08)

    def test_timeline_records_measured_audio_hash_and_cue_ranges(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        digest = hashlib.sha256((ROOT / "assets" / "voice.wav").read_bytes()).hexdigest()
        self.assertEqual(timeline["voice"]["sha256"], digest)
        self.assertEqual(timeline["voice"]["path"], "assets/voice.wav")
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        self.assertEqual(timeline["cue_count"], len(source))
        self.assertEqual(timeline["acts"][0]["first_cue"], 1)
        self.assertEqual(timeline["acts"][-1]["last_cue"], len(source))
        for previous, current in zip(timeline["acts"], timeline["acts"][1:]):
            self.assertEqual(previous["last_cue"] + 1, current["first_cue"])
            self.assertAlmostEqual(
                previous["start"] + previous["duration"], current["start"], delta=0.08
            )
        for act in timeline["acts"]:
            first_cue = source[act["first_cue"] - 1][0]
            self.assertAlmostEqual(act["start"], first_cue + 3.2, delta=0.08)
        last_cue_end = source[-1][1]
        self.assertAlmostEqual(
            timeline["total_duration"], last_cue_end + 3.2, delta=0.08
        )

    def test_shifted_vtt_is_source_plus_caption_offset(self):
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        shifted = vtt_cues((HANDOFF / "narration.vtt").read_text(encoding="utf-8"))
        self.assertEqual(len(source), len(shifted))
        for source_cue, shifted_cue in zip(source, shifted):
            self.assertAlmostEqual(shifted_cue[0], source_cue[0] + 3.2, delta=0.002)
            self.assertAlmostEqual(shifted_cue[1], source_cue[1] + 3.2, delta=0.002)
            self.assertEqual(shifted_cue[2], source_cue[2])

    def test_assembled_ids_are_unique(self):
        ids = []
        for path in composition_sources():
            ids.extend(parse(path).ids)
        duplicates = sorted({item for item in ids if ids.count(item) > 1})
        self.assertEqual(duplicates, [])

    def test_project_has_no_remote_asset_dependencies(self):
        remote = []
        for path in composition_sources():
            remote.extend(parse(path).remote_assets)
        self.assertEqual(remote, [])

    def test_frame_zero_hook_is_visible_and_mobile_safe(self):
        title = (ROOT / "compositions" / "title.html").read_text(encoding="utf-8")
        self.assertIn("搜得准，为什么还答错？", title)
        self.assertIn("相似 ≠ 相关，候选 ≠ 答案", title)
        self.assertIn("进阶 RAG · 混合搜索与重排", title)
        self.assertIn("第 07 课", title)
        self.assertNotRegex(
            title, r"\.cover(?:-question|-flow|-note)?\s*\{[^}]*opacity:\s*0"
        )
        rules = dict(css_rules(title))
        for selector in ("cover-question", "cover-flow", "cover-note"):
            self.assertIn(selector, rules)
            left = rule_value(rules[selector], "left")
            width = rule_value(rules[selector], "width")
            self.assertIsNotNone(left, selector)
            self.assertIsNotNone(width, selector)
            assert left is not None and width is not None
            self.assertGreaterEqual(left, 656)
            self.assertLessEqual(left + width, 1264)

    def test_primary_geometry_stays_inside_mobile_safe_column(self):
        for path in composition_sources():
            if path.name == "index.html":
                continue
            for selector, block in css_rules(path.read_text(encoding="utf-8")):
                left = rule_value(block, "left")
                width = rule_value(block, "width")
                if left is None or width is None or selector == "kicker":
                    continue
                with self.subTest(file=path.name, selector=selector):
                    self.assertGreaterEqual(left, 656)
                    self.assertLessEqual(left + width, 1264)

    def test_required_demo_facts_and_boundary_labels_are_present(self):
        text = "\n".join(
            path.read_text(encoding="utf-8")
            for path in sorted((ROOT / "compositions").glob("*.html"))
        )
        for fact in DEMO_FACTS:
            with self.subTest(fact=fact):
                self.assertIn(fact, text)
        for label in BOUNDARY_LABELS:
            with self.subTest(label=label):
                self.assertIn(label, text)
        self.assertIn("RRF(d)", text)
        self.assertIn("k = 60", text)
        self.assertIn("Top 50", text)
        self.assertIn("Top 5", text)
        self.assertIn("生产模式，不是本演示的候选数", text)
        self.assertIn("$47.2M", text)
        self.assertIn("答案正确", text)

    def test_demo_output_records_expected_measurements(self):
        demo = (HANDOFF / "demo-output.txt").read_text(encoding="utf-8")
        for fact in (
            "score=4.9526",
            "score=0.3773",
            "rrf=0.0328",
            "score=5.1639",
            "#1 [refund] 0.3069",
            "#1 [refund] 0.3052",
            "Total words: 555",
            "Parent chunks: 6",
            "Child chunks: 23",
            "Ratio: 3.8",
            "Faithfulness: 1.00",
            "Faithfulness: 0.67",
            "$50 processing fee",
        ):
            with self.subTest(fact=fact):
                self.assertIn(fact, demo)

    def test_top1_chunk_is_labeled_as_q3_2025_tail(self):
        act1 = (ROOT / "compositions" / "act1.html").read_text(encoding="utf-8")
        act2 = (ROOT / "compositions" / "act2.html").read_text(encoding="utf-8")
        narration = (HANDOFF / "narration.txt").read_text(encoding="utf-8")
        for name, source in (("act1.html", act1), ("act2.html", act2)):
            with self.subTest(file=name):
                self.assertIn("Q3 2025 尾段", source)
                self.assertNotIn("Q3 2024 尾部", source)
                self.assertNotIn("Q3 2024 复盘", source)
        self.assertIn("Q3 2024 仅客户数对比", act1)
        self.assertIn("不含 $47.2M", act1)
        first_place = [
            line
            for line in narration.splitlines()
            if "第一名" in line and "向量分数" in line
        ]
        self.assertEqual(len(first_place), 1)
        self.assertIn("Q3 2025 财报的尾段", first_place[0])
        self.assertNotIn("Q3 2024", first_place[0])
        for name in ("narration-source.vtt", "narration.ass"):
            generated = (HANDOFF / name).read_text(encoding="utf-8")
            with self.subTest(generated=name):
                self.assertIn("Q3 2025", generated)
                self.assertNotIn("Q3 2024", generated)

    def test_course_title_fits_mobile_safe_column(self):
        title = (ROOT / "compositions" / "title.html").read_text(encoding="utf-8")
        rules = dict(css_rules(title))
        self.assertIn("course-title", rules)
        block = rules["course-title"]
        font_size = rule_value(block, "font-size")
        max_width = rule_value(block, "max-width")
        self.assertIsNotNone(font_size)
        self.assertIsNotNone(max_width)
        assert font_size is not None and max_width is not None
        self.assertLessEqual(max_width, 608)
        self.assertLessEqual(font_size, 48)
        self.assertIn("text-align: center", block)

    def test_comment_cta_text_and_safe_geometry(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text(encoding="utf-8")
        normalized = re.sub(r"\s+", "", re.sub(r"<[^>]+>", "", act4))
        self.assertIn("你的RAG最常卡在哪：检索、重排，还是生成？", normalized)
        self.assertIn("评论区选一个", act4)
        rules = dict(css_rules(act4))
        for selector, maximum in (("cta", 780), ("sub", 880)):
            self.assertIn(selector, rules)
            left = rule_value(rules[selector], "left")
            width = rule_value(rules[selector], "width")
            top = rule_value(rules[selector], "top")
            self.assertIsNotNone(left, selector)
            self.assertIsNotNone(width, selector)
            self.assertIsNotNone(top, selector)
            assert left is not None and width is not None and top is not None
            self.assertGreaterEqual(left, 656)
            self.assertLessEqual(left + width, 1264)
            self.assertLessEqual(top, maximum)

    def test_narration_has_34_to_40_sentences_with_boundary_notes(self):
        lines = [
            line.strip()
            for line in (HANDOFF / "narration.txt").read_text(encoding="utf-8").splitlines()
            if line.strip()
        ]
        self.assertGreaterEqual(len(lines), 34)
        self.assertLessEqual(len(lines), 40)
        self.assertEqual(lines[0], "搜得准，为什么还答错？")
        for line in lines:
            self.assertRegex(line, r"[。？！]$")
        text = "\n".join(lines)
        self.assertIn("教学场景", text)
        self.assertIn("不是这次本地演示的输出", text)
        self.assertIn("分数区分度", text)
        self.assertIn("没有提升", text)
        self.assertIn("只是定义", text)
        self.assertIn("小样本演示", text)
        self.assertIn("评论区选一个", text)

    def test_visual_beats_follow_measured_speech(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        source = vtt_cues((HANDOFF / "narration-source.vtt").read_text(encoding="utf-8"))
        expected = {
            "act1.html": {
                "a71-query": 0.2,
                "a71-retrievers": 5.8,
                "a71-ranking": 9.3,
                "a71-gap": 29.211,
                "a71-hit": 39.211,
                "a71-scenario": 44.41,
                "a71-conclusion": 51.511,
            },
            "act2.html": {
                "a72-lanes": 0.2,
                "a72-pool": 11.4,
                "a72-formula": 15.9,
                "a72-fusion": 22.8,
                "a72-result": 30.5,
                "a72-baseline": 43.7,
                "a72-conclusion": 43.7,
            },
            "act3.html": {
                "a73-pattern": 0.2,
                "a73-local": 9.5,
                "a73-reranker": 15.0,
                "a73-compare": 19.9,
                "a73-separation": 23.5,
                "a73-hyde": 34.5,
                "a73-hyde-scores": 40.1,
                "a73-baseline": 51.8,
            },
            "act4.html": {
                "a74-parent": 0.2,
                "a74-context": 16.8,
                "a74-eval": 22.8,
                "a74-faith": 33.0,
                "a74-boundary": 42.6,
                "a74-cta": 51.9,
                "a74-sub": 56.3,
            },
        }
        for act in timeline["acts"]:
            cue_starts = [
                source[index - 1][0] + 3.2 - act["start"]
                for index in range(act["first_cue"], act["last_cue"] + 1)
            ]
            source_text = (ROOT / "compositions" / f"{act['id']}.html").read_text(
                encoding="utf-8"
            )
            for element, target in expected[f"{act['id']}.html"].items():
                with self.subTest(act=act["id"], element=element):
                    match = re.search(
                        rf'tl\.fromTo\("#{re.escape(element)}".*?\}},\s*([0-9.]+)\);',
                        source_text,
                        re.DOTALL,
                    )
                    self.assertIsNotNone(match)
                    assert match is not None
                    actual = float(match.group(1))
                    self.assertEqual(actual, target)
                    self.assertLessEqual(
                        min(abs(actual - cue) for cue in cue_starts), 0.6
                    )

    def test_generated_artifacts_are_ignored(self):
        for relative in (
            "video-productions/11-07_Advanced_RAG/.hyperframes/video-state.json",
            "video-productions/11-07_Advanced_RAG/.thumbnails/thumb.jpg",
            "video-productions/11-07_Advanced_RAG/.waveform-cache/peaks.json",
            "video-productions/11-07_Advanced_RAG/assets/voice.wav",
        ):
            with self.subTest(path=relative):
                result = subprocess.run(
                    ["git", "check-ignore", relative],
                    cwd=REPO,
                    capture_output=True,
                    text=True,
                )
                self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
