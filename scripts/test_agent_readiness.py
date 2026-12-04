#!/usr/bin/env python3
"""Contract checks for the site's agent-facing discovery surfaces."""

import json
import re
from pathlib import Path
from urllib.parse import unquote


ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "site"
WEBSITE_ID = "https://aieng-zh.cn/#website"
COURSE_ID = "https://aieng-zh.cn/#course"


def load_json_ld(path: Path) -> list[dict]:
    blocks = re.findall(
        r'<script\s+type="application/ld\+json"\s*>(.*?)</script>',
        path.read_text(encoding="utf-8"),
        flags=re.IGNORECASE | re.DOTALL,
    )
    return [json.loads(block) for block in blocks]


def assert_public_html_route(
    paths: dict, route: str, parameter_name: str, operation_suffix: str
) -> None:
    path_item = paths[route]
    parameters = {
        (parameter["in"], parameter["name"]): parameter
        for parameter in path_item["parameters"]
    }
    query_parameter = parameters[("query", parameter_name)]
    assert query_parameter["required"] is True
    assert query_parameter["schema"]["type"] == "string"

    expected_statuses = {"200", "308", "404", "405", "500"}
    for method in ("get", "head"):
        operation = path_item[method]
        assert operation.get("deprecated") is not True
        assert operation["operationId"].lower().endswith(operation_suffix)
        assert expected_statuses <= set(operation["responses"])
        assert operation["responses"]["308"] == {
            "$ref": "#/components/responses/PermanentRedirect"
        }

    get_responses = path_item["get"]["responses"]
    assert "text/html" in get_responses["200"]["content"]
    assert "text/html" in get_responses["404"]["content"]


def assert_legacy_redirect(paths: dict, route: str, parameter_name: str) -> None:
    path_item = paths[route]
    parameter = path_item["parameters"][0]
    assert parameter["name"] == parameter_name
    assert parameter["in"] == "query"
    assert parameter["required"] is True
    for method in ("get", "head"):
        operation = path_item[method]
        assert operation["deprecated"] is True
        assert set(operation["responses"]) == {"308"}
        assert "Location" in operation["responses"]["308"]["headers"]


def main() -> None:
    config = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    rewrites = config["rewrites"]
    markdown_rewrites = [r for r in rewrites if "has" in r and r["destination"] == "/llms.txt"]
    negotiator_rewrites = [r for r in rewrites if r.get("destination", "").startswith("/api/markdown")]
    assert negotiator_rewrites, "markdown negotiation rewrite is missing"
    assert all("accept" in h["key"].lower() for r in negotiator_rewrites for h in r["has"])

    route_rewrites = {rewrite["source"]: rewrite["destination"] for rewrite in rewrites}
    assert route_rewrites["/lesson"] == "/api/lesson"
    assert (
        route_rewrites["/learn/:cleanPhase([a-z0-9-]+)/:cleanLesson([a-z0-9-]+)"]
        == "/api/lesson?cleanPhase=:cleanPhase&cleanLesson=:cleanLesson"
    )
    assert (
        route_rewrites["/learn/:cleanPhase([a-z0-9-]+)/:cleanLesson([a-z0-9-]+)/"]
        == "/api/lesson?cleanPhase=:cleanPhase&cleanLesson=:cleanLesson"
    )
    assert route_rewrites["/certification"] == "/api/certification"
    assert "/lesson.html" not in route_rewrites
    assert "/certification.html" not in route_rewrites

    # 中文站保留 lesson.html / certification.html 作为真实兼容入口，不把它们
    # 重定向到上游 extensionless canonical；主课程 canonical 始终是 /lessons/**。
    legacy_routes = {route["src"]: route for route in config.get("routes", [])}
    assert r"/lesson\.html" not in legacy_routes
    assert r"/certification\.html" not in legacy_routes

    headers = config["headers"]
    llms_header = next(h for h in headers if h["source"] == "/llms.txt")
    values = {h["key"].lower(): h["value"] for h in llms_header["headers"]}
    assert values["content-type"].startswith("text/markdown")
    assert values["vary"] == "Accept, Accept-Encoding"

    for name in ("404.html", "developer.html", "contact.html", "privacy.html", "openapi.json"):
        assert (SITE / name).is_file(), f"missing {name}"

    for name in ("developer.html", "contact.html", "privacy.html"):
        text = (SITE / name).read_text(encoding="utf-8")
        assert "AI Engineering from Scratch" in text
        assert len(" ".join(text.split())) > 500, f"{name} is too thin to be a trust page"

    openapi = json.loads((SITE / "openapi.json").read_text(encoding="utf-8"))
    assert openapi["openapi"].startswith("3.")
    assert openapi["servers"][0]["url"] == "https://aieng-zh.cn"
    paths = openapi["paths"]
    assert {
        "/llms.txt",
        "/sitemap.xml",
        "/lesson",
        "/certification",
    } <= set(paths)
    assert_public_html_route(paths, "/lesson", "path", "lesson")
    assert_public_html_route(paths, "/certification", "id", "certification")
    representation = paths["/api/v1/markdown"]
    assert representation["parameters"][0]["name"] == "path"
    assert {"200", "400", "404", "405", "406", "503"} == set(representation["get"]["responses"])
    for response in representation["head"]["responses"].values():
        assert "content" not in response, "HEAD must not advertise a response body"
    for status in ("200", "404"):
        assert {"text/html", "text/markdown"} <= set(
            representation["get"]["responses"][status]["content"]
        )
    problem = openapi["components"]["schemas"]["Problem"]
    assert problem["properties"]["type"]["const"] == "about:blank"
    assert set(problem["required"]) == {"type", "title", "status", "code", "detail"}
    assert (ROOT / "api/v1/markdown.js").is_file()
    assert "/api/v1/markdown" in (SITE / "developer.html").read_text(encoding="utf-8")

    def check_refs(value):
        if isinstance(value, dict):
            if "$ref" in value:
                target = openapi
                assert value["$ref"].startswith("#/"), "unexpected external schema ref"
                for key in value["$ref"][2:].split("/"):
                    target = target[key]
            for child in value.values():
                check_refs(child)
        elif isinstance(value, list):
            for child in value:
                check_refs(child)

    check_refs(openapi)
    redirect_response = openapi["components"]["responses"]["PermanentRedirect"]
    assert redirect_response["headers"]["Location"]["schema"]["type"] == "string"

    lesson_manifest = json.loads((SITE / "lesson-seo.json").read_text(encoding="utf-8"))
    lessons = lesson_manifest["lessons"]
    assert len(lessons) >= 500, "lesson SEO manifest regressed to a generic shell"
    assert all(entry["path"] == lesson_path for lesson_path, entry in lessons.items())
    core_lessons = {
        lesson_path: entry
        for lesson_path, entry in lessons.items()
        if lesson_path.startswith("phases/")
    }
    certification_lessons = {
        lesson_path: entry
        for lesson_path, entry in lessons.items()
        if lesson_path.startswith("certifications/")
    }
    assert all(
        entry["canonicalUrl"]
        == "https://aieng-zh.cn/lessons/" + lesson_path.removeprefix("phases/") + "/"
        for lesson_path, entry in core_lessons.items()
    )
    assert all(
        entry["canonicalUrl"].startswith("https://aieng-zh.cn/lesson?path=")
        for entry in certification_lessons.values()
    )

    certification_manifest = json.loads((SITE / "certification-seo.json").read_text(encoding="utf-8"))
    tracks = certification_manifest["tracks"]
    assert len(tracks) >= 4, "certification SEO manifest regressed to a generic shell"
    assert all(entry["id"] == track_id for track_id, entry in tracks.items())
    assert all(
        entry["canonicalUrl"].startswith(
            "https://aieng-zh.cn/certification?id="
        )
        and "/certification.html?" not in entry["canonicalUrl"]
        for entry in tracks.values()
    )

    sitemap = (SITE / "sitemap.xml").read_text(encoding="utf-8")
    assert sitemap.count("/lessons/") == len(core_lessons)
    sitemap_lessons = {
        "phases/" + value.strip("/")
        for value in re.findall(r"https://aieng-zh\.cn/lessons/([^<]+)", sitemap)
    }
    assert sitemap_lessons == set(core_lessons)
    assert sitemap.count("/lesson?path=") == len(certification_lessons)
    assert sitemap.count("/certification?id=") == len(tracks)
    assert "/learn/" not in sitemap
    # llms.txt 是精简索引；逐课链接在 llms-full.txt，二者都不得出现旧 /learn/ 路由。
    llms_txt = (SITE / "llms.txt").read_text(encoding="utf-8")
    llms_full = (SITE / "llms-full.txt").read_text(encoding="utf-8")
    assert "https://aieng-zh.cn/learn/" not in llms_txt
    assert "https://aieng-zh.cn/learn/" not in llms_full
    assert "https://aieng-zh.cn/llms-full.txt" in llms_txt
    assert llms_full.count("https://aieng-zh.cn/lessons/") >= len(core_lessons)

    templates_and_markers = (
        ("lesson.html", "AIFS:LESSON-SEO:START", "AIFS:LESSON-FALLBACK:START"),
        (
            "certification.html",
            "AIFS:CERTIFICATION-SEO:START",
            "AIFS:CERTIFICATION-FALLBACK:START",
        ),
    )
    for template_name, seo_marker, fallback_marker in templates_and_markers:
        template = (SITE / template_name).read_text(encoding="utf-8")
        assert template.count(seo_marker) == 1
        assert template.count(fallback_marker) == 1

    for name in ("lesson.js", "certification.js"):
        assert (ROOT / "api" / name).is_file(), f"missing api/{name}"
    assert (ROOT / "scripts" / "test_seo_routes.js").is_file()

    home_schema = load_json_ld(SITE / "index.html")[0]
    home_graph = {node["@type"]: node for node in home_schema["@graph"]}
    assert {"WebSite", "Course"} <= set(home_graph)
    assert home_graph["WebSite"]["@id"] == WEBSITE_ID
    assert home_graph["Course"]["@id"] == COURSE_ID
    assert home_graph["Course"]["hasCourseInstance"] == {
        "@type": "CourseInstance",
        "courseMode": "online",
    }

    about_schema = load_json_ld(SITE / "about.html")[0]
    assert about_schema["@type"] == "AboutPage"
    assert about_schema["isPartOf"] == {"@id": WEBSITE_ID}
    assert about_schema["about"] == {"@id": COURSE_ID}

    identity_json = json.dumps([home_schema, about_schema])
    assert "https://aieng-zh.cn" in identity_json
    assert "aiengineeringfromscratch.com" not in identity_json

    not_found = (SITE / "404.html").read_text(encoding="utf-8")
    assert "/llms.txt" in not_found and "/sitemap.xml" in not_found
    assert (ROOT / "api" / "markdown.js").is_file()
    assert "Vary" in (ROOT / "api" / "markdown.js").read_text(encoding="utf-8")
    print("agent readiness contracts: ok")


if __name__ == "__main__":
    main()
