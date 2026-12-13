import json
import re
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / "11-06_RAG"
HANDOFF = Path(__file__).resolve().parents[1] / "handoff" / "11-06"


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


class OpenMotion1106Tests(unittest.TestCase):
    def test_root_mounts_title_four_acts_and_audio(self):
        parser = parse(ROOT / "index.html")
        root = next(values for _, values in parser.elements if values.get("id") == "root")
        self.assertEqual(root["data-composition-id"], "main")
        self.assertEqual(root["data-width"], "1920")
        self.assertEqual(root["data-height"], "1080")
        self.assertEqual(root["data-fps"], "30")
        hosts = [values for _, values in parser.elements if "data-composition-src" in values]
        self.assertEqual([host["data-composition-id"] for host in hosts], ["title", "act1", "act2", "act3", "act4"])
        audio = next(values for tag, values in parser.elements if tag == "audio")
        self.assertEqual(audio["id"], "narration")
        self.assertEqual(audio["data-start"], "0")

    def test_composition_durations_match_measured_timeline(self):
        timeline = json.loads((HANDOFF / "timeline.json").read_text(encoding="utf-8"))
        parser = parse(ROOT / "index.html")
        root = next(values for _, values in parser.elements if values.get("id") == "root")
        self.assertAlmostEqual(float(root["data-duration"]), timeline["total_duration"], places=3)
        hosts = {values["data-composition-id"]: values for _, values in parser.elements if "data-composition-src" in values}
        self.assertAlmostEqual(float(hosts["title"]["data-duration"]), 3.2, places=3)
        for act in timeline["acts"]:
            host = hosts[act["id"]]
            self.assertAlmostEqual(float(host["data-start"]), act["start"], places=3)
            self.assertAlmostEqual(float(host["data-duration"]), act["duration"], places=3)
            composition = parse(ROOT / host["data-composition-src"])
            composition_root = next(
                values for _, values in composition.elements
                if values.get("data-composition-id") == act["id"]
            )
            self.assertAlmostEqual(float(composition_root["data-duration"]), act["duration"], places=3)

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
        self.assertIn("公司文档里的 60 天，AI 怎么知道？", title)
        self.assertIn("答案不在模型权重里", title)
        self.assertIn("RAG · 检索增强生成", title)
        self.assertIn("第 06 课", title)
        self.assertNotRegex(title, r"\.(?:cover-question|cover-card|cover-answer)\s*\{[^}]*opacity:\s*0")
        for selector in ("cover-question", "cover-flow"):
            match = re.search(rf"\.{selector}\s*\{{([^}}]*)\}}", title)
            self.assertIsNotNone(match)
            assert match is not None
            left = re.search(r"left:\s*([0-9.]+)px", match.group(1))
            width = re.search(r"width:\s*([0-9.]+)px", match.group(1))
            self.assertIsNotNone(left)
            self.assertIsNotNone(width)
            assert left is not None and width is not None
            self.assertGreaterEqual(float(left.group(1)), 656)
            self.assertLessEqual(float(left.group(1)) + float(width.group(1)), 1264)

    def test_measured_demo_facts_and_baseline_labels_are_present(self):
        text = "\n".join(path.read_text(encoding="utf-8") for path in (ROOT / "compositions").glob("*.html"))
        for fact in ("5 篇", "15 个块", "270", "50", "10", "top_k = 3", "0.3419", "refund-policy.md"):
            self.assertIn(fact, text)
        self.assertIn("TF-IDF", text)
        self.assertIn("教学基线", text)
        self.assertIn("不是神经语义嵌入", text)
        self.assertIn("简单生成器", text)

    def test_grounding_abstention_and_sources_are_present(self):
        text = "\n".join(path.read_text(encoding="utf-8") for path in (ROOT / "compositions").glob("*.html"))
        self.assertIn("ONLY", text)
        self.assertIn("信息不足", text)
        self.assertIn("I don't have enough information", text)
        self.assertIn("Source", text)
        self.assertIn("检索命中 ≠ 生成正确", text)

    def test_visual_beats_follow_measured_speech(self):
        expected = {
            "act1.html": {
                "a61-generic": (13.606, 13.606),
                "a61-wiki": (19.758, 19.758),
                "a61-finetune": (25.704, 25.704),
                "a61-ragflow": (31.747, 31.747),
                "a61-reindex": (37.4, 37.4),
                "a61-conclusion": (37.4, 37.4),
            },
            "act2.html": {
                "a62-tradeoff": (9.902, 9.902),
                "a62-tfidf": (15.326, 15.326),
                "a62-baseline": (22.217, 22.217),
                "a62-store": (27.554, 27.554),
                "a62-conclusion": (27.554, 27.554),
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

    def test_end_card_has_specific_comment_prompt_and_safe_geometry(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text(encoding="utf-8")
        self.assertIn("你的 AI 最容易在哪一步答错", act4)
        self.assertIn("检索、上下文，还是生成", act4)
        self.assertIn("评论区选一个", act4)
        for selector, maximum in (("conclusion", 900), ("cta", 780), ("sub", 860)):
            match = re.search(rf"\.{selector}\s*\{{([^}}]*)\}}", act4)
            self.assertIsNotNone(match)
            assert match is not None
            top = re.search(r"top:\s*([0-9.]+)px", match.group(1))
            self.assertIsNotNone(top)
            assert top is not None
            self.assertLessEqual(float(top.group(1)), maximum)
        cta = re.search(r"\.cta\s*\{([^}]*)\}", act4)
        assert cta is not None
        left = re.search(r"left:\s*([0-9.]+)px", cta.group(1))
        width = re.search(r"width:\s*([0-9.]+)px", cta.group(1))
        self.assertIsNotNone(left)
        self.assertIsNotNone(width)
        assert left is not None and width is not None
        self.assertGreaterEqual(float(left.group(1)), 656)
        self.assertLessEqual(float(left.group(1)) + float(width.group(1)), 1264)

    def test_pipeline_step_numbers_use_accessible_green(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text(encoding="utf-8")
        match = re.search(r"\.pipeline-step small\s*\{([^}]*)\}", act4)
        self.assertIsNotNone(match)
        assert match is not None
        self.assertRegex(match.group(1), r"color:\s*#268342")

    def test_generated_hyperframes_artifacts_are_ignored(self):
        result = subprocess.run(
            ["git", "check-ignore", "video-productions/11-06_RAG/.hyperframes/video-state.json"],
            cwd=ROOT.parents[1],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
