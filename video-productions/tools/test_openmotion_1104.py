import json
import re
import subprocess
import unittest
from html.parser import HTMLParser
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1] / "11-04_Embeddings"
HANDOFF = Path(__file__).resolve().parents[1] / "handoff" / "11-04"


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


class OpenMotion1104Tests(unittest.TestCase):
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
            source = ROOT / host["data-composition-src"]
            composition = parse(source)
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

    def test_measured_facts_and_boundary_labels_are_present(self):
        text = "\n".join(path.read_text(encoding="utf-8") for path in (ROOT / "compositions").glob("*.html"))
        for fact in ("0.4314", "0.1601", "0.1106", "0.2488", "TF-IDF", "Precision@k", "Recall"):
            self.assertIn(fact, text)
        self.assertIn("不是神经语义模型", text)
        self.assertIn("分数高 ≠ 答案对", text)

    def test_title_copy_is_visible_without_entrance_opacity(self):
        title = (ROOT / "compositions" / "title.html").read_text(encoding="utf-8")
        self.assertIn("AI 工程从零开始", title)
        self.assertIn("嵌入与向量检索", title)
        self.assertIn("第 04 课", title)
        self.assertNotRegex(title, r"\.(?:course|title|chapter)\s*\{[^}]*opacity:\s*0")

    def test_cosine_vectors_have_visible_strokes(self):
        act2 = (ROOT / "compositions" / "act2.html").read_text(encoding="utf-8")
        self.assertRegex(act2, r"\.blue\s*\{[^}]*stroke:\s*#257de0")
        self.assertRegex(act2, r"\.orange\s*\{[^}]*stroke:\s*#f47230")

    def test_act4_visual_beats_follow_measured_speech(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text(encoding="utf-8")
        expected = {
            "a4-query": (0.2, 0.0),
            "a4-wrong": (2.8, 2.631),
            "a4-expected": (6.7, 6.566),
            "a4-synonym": (9.9, 9.750),
            "a4-reason": (14.3, 14.174),
            "a4-warning": (18.3, 18.131),
            "a4-eval-title": (21.0, 20.957),
            "a4-precision": (24.7, 24.598),
            "a4-recall": (28.1, 28.000),
            "a4-tune": (28.4, 28.000),
            "a4-conclusion": (29.4, 28.000),
            "a4-cta": (31.2, 31.044),
            "a4-sub": (34.3, 34.163),
        }
        for element, (target, speech_start) in expected.items():
            with self.subTest(element=element):
                match = re.search(
                    rf'tl\.fromTo\("#{re.escape(element)}".*?\}},\s*([0-9.]+)\);',
                    act4,
                    re.DOTALL,
                )
                self.assertIsNotNone(match)
                assert match is not None
                self.assertEqual(float(match.group(1)), target)
                tolerance = 1.5 if element == "a4-conclusion" else 0.6
                self.assertLessEqual(abs(target - speech_start), tolerance)

    def test_end_card_stays_above_caption_safe_area(self):
        act4 = (ROOT / "compositions" / "act4.html").read_text(encoding="utf-8")
        cta = re.search(r"\.cta\s*\{([^}]*)\}", act4)
        sub = re.search(r"\.sub\s*\{([^}]*)\}", act4)
        self.assertIsNotNone(cta)
        self.assertIsNotNone(sub)
        assert cta is not None and sub is not None
        cta_position = re.search(r"top:\s*([0-9.]+)px", cta.group(1))
        sub_position = re.search(r"top:\s*([0-9.]+)px", sub.group(1))
        assert cta_position is not None and sub_position is not None
        cta_top = float(cta_position.group(1))
        sub_top = float(sub_position.group(1))
        self.assertLessEqual(cta_top, 760)
        self.assertLessEqual(sub_top, 850)

    def test_flow_connectors_are_hidden_until_animated(self):
        act2 = (ROOT / "compositions" / "act2.html").read_text(encoding="utf-8")
        self.assertRegex(
            act2, r"\.flow-line\s*\{[^}]*stroke-dashoffset:\s*260;[^}]*opacity:\s*0"
        )
        for connector in ("a2-l1", "a2-l2", "a2-l3", "a2-l4"):
            with self.subTest(connector=connector):
                self.assertIn(f'tl.fromTo("#{connector}"', act2)

    def test_cosine_diagram_geometry_matches_labels(self):
        import math

        act2 = (ROOT / "compositions" / "act2.html").read_text(encoding="utf-8")
        expected = {"a2-same": 1.0, "a2-orth": 0.0, "a2-opp": -1.0}
        for card, cosine in expected.items():
            with self.subTest(card=card):
                match = re.search(
                    rf'<div id="{card}".*?<svg[^>]*>(.*?)</svg>', act2, re.DOTALL
                )
                self.assertIsNotNone(match)
                assert match is not None
                vectors = []
                for attrs in re.findall(r'<line class="vec (?:blue|orange)"([^>]*)/>', match.group(1)):
                    values = dict(re.findall(r'(x1|y1|x2|y2)="([0-9.]+)"', attrs))
                    dx = float(values["x2"]) - float(values["x1"])
                    dy = float(values["y2"]) - float(values["y1"])
                    vectors.append((dx, dy))
                self.assertEqual(len(vectors), 2)
                (ax, ay), (bx, by) = vectors
                measured = (ax * bx + ay * by) / (
                    math.hypot(ax, ay) * math.hypot(bx, by)
                )
                self.assertAlmostEqual(measured, cosine, delta=0.005)

    def test_act2_visual_beats_follow_measured_speech(self):
        act2 = (ROOT / "compositions" / "act2.html").read_text(encoding="utf-8")
        expected = {
            "a2-embedder": (0.6, 0.0),
            "a2-vector": (3.7, 3.533),
            "a2-cos-title": (15.8, 15.903),
            "a2-doc": (24.3, 24.239),
            "a2-index": (27.7, 27.376),
            "a2-brute": (32.0, 31.489),
            "a2-hnsw": (32.6, 31.489),
            "a2-tradeoff": (37.0, 36.653),
            "a2-pipeline": (40.8, 40.750),
            "a2-conclusion": (41.2, 40.750),
        }
        for element, (target, speech_start) in expected.items():
            with self.subTest(element=element):
                match = re.search(
                    rf'tl\.fromTo\("#{re.escape(element)}".*?\}},\s*([0-9.]+)\);',
                    act2,
                    re.DOTALL,
                )
                self.assertIsNotNone(match)
                assert match is not None
                self.assertEqual(float(match.group(1)), target)
                tolerance = 1.5 if element == "a2-hnsw" else 0.6
                self.assertLessEqual(abs(target - speech_start), tolerance)

    def test_act3_rankings_fit_mobile_center_crop(self):
        act3 = (ROOT / "compositions" / "act3.html").read_text(encoding="utf-8")
        row = re.search(r"\.rank-row\s*\{([^}]*)\}", act3)
        name = re.search(r"\.rank-name\s*\{([^}]*)\}", act3)
        score = re.search(r"\.score\s*\{([^}]*)\}", act3)
        for match in (row, name, score):
            self.assertIsNotNone(match)
        assert row is not None and name is not None and score is not None
        left_match = re.search(r"left:\s*([0-9.]+)px", row.group(1))
        width_match = re.search(r"width:\s*([0-9.]+)px", row.group(1))
        name_match = re.search(r"font-size:\s*([0-9.]+)px", name.group(1))
        score_match = re.search(r"font-size:\s*([0-9.]+)px", score.group(1))
        for match in (left_match, width_match, name_match, score_match):
            self.assertIsNotNone(match)
        assert left_match is not None and width_match is not None
        assert name_match is not None and score_match is not None
        left = float(left_match.group(1))
        width = float(width_match.group(1))
        name_size = float(name_match.group(1))
        score_size = float(score_match.group(1))
        crop_left, crop_right = 656, 1264
        self.assertGreaterEqual(left, crop_left)
        self.assertLessEqual(left + width, crop_right)
        self.assertGreaterEqual(name_size, 32)
        self.assertGreaterEqual(score_size, 30)

    def test_act_conclusions_stay_above_caption_safe_area(self):
        selectors = {
            "act1.html": "conclusion",
            "act2.html": "conclusion",
            "act3.html": "boundary",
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
                "video-productions/11-04_Embeddings/.hyperframes/video-state.json",
            ],
            cwd=ROOT.parents[1],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
