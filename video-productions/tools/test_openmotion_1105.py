import json
import re
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / "11-05_Context_Engineering"
HANDOFF = Path(__file__).resolve().parents[1] / "handoff" / "11-05"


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


class OpenMotion1105Tests(unittest.TestCase):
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

    def test_composition_durations_match_measured_timeline(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        parser = parse(ROOT / "index.html")
        root = next(values for _, values in parser.elements if values.get("id") == "root")
        self.assertAlmostEqual(float(root["data-duration"]), timeline["total_duration"], places=3)
        hosts = {
            values["data-composition-id"]: values
            for _, values in parser.elements
            if "data-composition-src" in values
        }
        self.assertAlmostEqual(float(hosts["title"]["data-duration"]), 3.2, places=3)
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

    def test_assembled_ids_are_unique(self):
        ids = []
        for path in [ROOT / "index.html", *sorted((ROOT / "compositions").glob("*.html"))]:
            ids.extend(parse(path).ids)
        duplicates = sorted({item for item in ids if ids.count(item) > 1})
        self.assertEqual(duplicates, [])

    def test_project_has_no_remote_asset_dependencies(self):
        remote = []
        for path in [ROOT / "index.html", *sorted((ROOT / "compositions").glob("*.html"))]:
            remote.extend(parse(path).remote_assets)
        self.assertEqual(remote, [])

    def test_frame_zero_cover_is_visible_and_mobile_safe(self):
        title = (ROOT / "compositions" / "title.html").read_text(encoding="utf-8")
        self.assertIn("上下文越长，AI 反而越笨？", title)
        self.assertIn("128K 窗口，答案却消失在中间", title)
        self.assertIn("第 05 课", title)
        cover = re.search(r"\.cover\s*\{([^}]*)\}", title)
        self.assertIsNotNone(cover)
        assert cover is not None
        self.assertNotRegex(cover.group(1), r"opacity:\s*0(?:[;}]|$)")
        self.assertNotIn('tl.fromTo("#a5-cover"', title)
        left = re.search(r"left:\s*([0-9.]+)px", cover.group(1))
        width = re.search(r"width:\s*([0-9.]+)px", cover.group(1))
        self.assertIsNotNone(left)
        self.assertIsNotNone(width)
        assert left is not None and width is not None
        self.assertGreaterEqual(float(left.group(1)), 656)
        self.assertLessEqual(float(left.group(1)) + float(width.group(1)), 1264)

    def test_comment_prompt_is_specific_and_visible(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text(encoding="utf-8")
        self.assertIn("你的上下文最浪费在哪：工具、历史，还是检索文档？", act4)
        self.assertIn("评论区选一个", act4)
        self.assertNotIn("评论区聊聊", act4)
        cta = re.search(r"\.cta\s*\{([^}]*)\}", act4)
        sub = re.search(r"\.cta-sub\s*\{([^}]*)\}", act4)
        self.assertIsNotNone(cta)
        self.assertIsNotNone(sub)
        assert cta is not None and sub is not None
        for block, maximum in ((cta.group(1), 780), (sub.group(1), 860)):
            top = re.search(r"top:\s*([0-9.]+)px", block)
            self.assertIsNotNone(top)
            assert top is not None
            self.assertLessEqual(float(top.group(1)), maximum)

    def test_course_facts_and_boundaries_are_present(self):
        text = "\n".join(
            path.read_text(encoding="utf-8")
            for path in (ROOT / "compositions").glob("*.html")
        )
        for fact in (
            "22,700",
            "4,000",
            "10 个工具",
            "1,580",
            "710",
            "Lost-in-the-Middle",
            "近似 token 计数",
            "特定实验",
            "短期记忆",
            "长期记忆",
            "情景记忆",
        ):
            self.assertIn(fact, text)
        self.assertIn("不是模型官方分词器", text)
        self.assertIn("模型没变，上下文变了", text)

    def test_visual_beats_follow_measured_speech(self):
        expected = {
            "act1.html": {
                "a1-budget": (11.141, 11.141),
            },
            "act2.html": {
                "a2-experiment": (1.934, 1.934),
                "a2-chart": (9.228, 9.228),
                "a2-boundary": (13.869, 13.869),
                "a2-reorder": (17.945, 17.945),
                "a2-conclusion": (25.261, 25.261),
            },
            "act3.html": {
                "a3-history-math": (2.957, 2.957),
                "a3-compress": (7.25, 7.25),
                "a3-compression-ratio": (10.544, 10.544),
                "a3-tools": (15.348, 15.348),
                "a3-selected-tools": (23.272, 23.272),
                "a3-dynamic-tools": (31.142, 31.142),
                "a3-retrieval": (36.044, 36.044),
                "a3-memory": (40.544, 40.544),
                "a3-short": (43.022, 43.022),
                "a3-long": (46.859, 46.859),
                "a3-episodic": (51.326, 51.326),
                "a3-conclusion": (55.881, 55.881),
            },
        }
        for filename, beats in expected.items():
            source = (ROOT / "compositions" / filename).read_text(encoding="utf-8")
            for element, (target, speech_start) in beats.items():
                with self.subTest(filename=filename, element=element):
                    match = re.search(
                        rf'tl\.fromTo\("#{re.escape(element)}".*?\}},\s*([0-9.]+)\);',
                        source,
                        re.DOTALL,
                    )
                    self.assertIsNotNone(match)
                    assert match is not None
                    actual = float(match.group(1))
                    self.assertEqual(actual, target)
                    self.assertLessEqual(abs(actual - speech_start), 0.6)

    def test_act_conclusions_stay_above_caption_safe_area(self):
        selectors = {
            "act1.html": "conclusion",
            "act2.html": "conclusion",
            "act3.html": "conclusion",
            "act4.html": "conclusion",
        }
        for filename, selector in selectors.items():
            with self.subTest(filename=filename):
                source = (ROOT / "compositions" / filename).read_text(encoding="utf-8")
                match = re.search(rf"\.{selector}\s*\{{([^}}]*)\}}", source)
                self.assertIsNotNone(match)
                assert match is not None
                top = re.search(r"top:\s*([0-9.]+)px", match.group(1))
                self.assertIsNotNone(top)
                assert top is not None
                self.assertLessEqual(float(top.group(1)), 900)

    def test_generated_hyperframes_artifacts_are_ignored(self):
        result = subprocess.run(
            [
                "git",
                "check-ignore",
                "video-productions/11-05_Context_Engineering/.hyperframes/video-state.json",
            ],
            cwd=ROOT.parents[1],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
