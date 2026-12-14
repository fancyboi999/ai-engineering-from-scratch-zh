#!/usr/bin/env python3
"""Contract checks for the site's agent-facing discovery surfaces."""

import hashlib
import json
import re
from pathlib import Path
from urllib.parse import parse_qsl, unquote, urlencode, urlsplit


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


SITE_SKILL = "ai-engineering-from-scratch-zh"
STRICT_MARKDOWN_ACCEPT = "(?i)(^|.*,)\\s*text/markdown\\s*(;\\s*([^q;,\\s][^;,]*|q\\s*=\\s*(1(\\.0*)?|0?\\.\\d*[1-9]\\d*)\\s*))*(,.*)?$"


def assert_markdown_accept(config: dict) -> None:
    """Static Markdown rewrites must not fire for text/markdown;q=0."""
    pattern = re.compile(STRICT_MARKDOWN_ACCEPT[4:], re.I)
    for accept in ("text/markdown", "text/html, text/markdown;q=0.5", "text/markdown; charset=utf-8"):
        assert pattern.search(accept), accept
    for accept in ("text/markdown;q=0", "text/html", "text/markdown;q=0.0, text/html"):
        assert not pattern.search(accept), accept
    loose = [r for r in config["rewrites"] + config["routes"] for c in r.get("has", []) if c.get("value") == "(?i).*text/markdown.*"]
    assert not loose, "Markdown rewrites must use the q-aware Accept pattern"


def assert_markdown_urls(config: dict) -> None:
    """Every Markdown family is reachable at a .md URL, and .md responses are noindex."""
    rewrites = {r["source"]: r["destination"] for r in config["rewrites"]}
    for source, destination in {
        "/index.md": "/agent-pages/index.md",
        "/:index(practice|interviews|compare|how-to|free-credits).md": "/agent-pages/:index/index.md",
        "/:family(glossary|phase|practice|interviews|compare|how-to)/:page([a-z0-9-]+).md": "/agent-pages/:family/:page.md",
        "/lessons/:phase([a-z0-9-]+)/:lesson([a-z0-9-]+).md": "/api/lesson?path=phases/:phase/:lesson&format=md",
        "/:page([a-z0-9-]+).md": "/agent-pages/:page.md",
        "/certification.md": "/api/certification?format=md",
        "/cheatsheets.md": "/agent-pages/cheatsheets/index.md",
        "/cheatsheets/:topic([a-z0-9-]+).md": "/agent-pages/cheatsheets/:topic.md",
        "/:page(manual-[a-z0-9-]+).md": "/agent-pages/:page.md",
        "/:manual(manual-[a-z0-9-]+)/:section([a-z0-9-]+).md": "/agent-pages/manual/:manual/:section.md",
        "/project/:id([a-z0-9-]+).md": "/agent-pages/project/:id.md",
        "/project/:id([a-z0-9-]+)/:stage([a-z0-9-]+).md": "/agent-pages/project/:id/:stage.md",
    }.items():
        assert rewrites.get(source) == destination, source
    # /manual-:id 的 HTML 重写也会匹配 /manual-x.md，Markdown 地址必须排在它前面。
    assert order_of(config, "/:page(manual-[a-z0-9-]+).md") < order_of(config, "/manual-:id")
    order = [r["source"] for r in config["rewrites"]]
    assert order.index("/:page([a-z0-9-]+).md") < order.index("/api/:missing*") < order.index("/:path*")
    noindex = next(h for h in config["headers"] if h["source"] == "/(.*)\\.md")
    assert {"key": "X-Robots-Tag", "value": "noindex"} in noindex["headers"]
    for name in ("about", "catalog", "glossary", "developer", "index", "landscape", "projects", "manuals", "cheatsheets/index"):
        assert (SITE / "agent-pages" / f"{name}.md").is_file(), name
    for family in ("cheatsheets", "manual", "project"):
        assert list((SITE / "agent-pages" / family).rglob("*.md")), f"build did not publish {family} Markdown"


def order_of(config: dict, source: str) -> int:
    return next(index for index, rule in enumerate(config["rewrites"]) if rule["source"] == source and "has" not in rule)


ORIGIN = "https://aieng-zh.cn"
COVERAGE_EXCLUSIONS = re.compile(
    r"^/(?:blog|pricing|about|careers?|jobs?|contact|legal|privacy|terms|login|signup|sign-up|sign-in|register|404|500)(?:/|$)"
)
COVERAGE_PASS = 0.95


def coverage_path(url: str) -> str:
    """把 .md、.html、index 与结尾斜杠归一，查询参数排序，便于比较站点地图与 llms 链接。"""
    parts = urlsplit(url)
    path = parts.path or "/"
    path = re.sub(r"/index\.(?:md|mdx|html?)$", "/", path, flags=re.IGNORECASE)
    path = re.sub(r"\.(?:md|mdx|html?)$", "", path, flags=re.IGNORECASE)
    if len(path) > 1 and path.endswith("/"):
        path = path[:-1]
    query = urlencode(sorted(parse_qsl(parts.query, keep_blank_values=True)))
    return path.lower() + (f"?{query}" if query else "")


def assert_llms_coverage() -> None:
    """llms.txt 与 llms-full.txt 合起来至少列出站点地图中 95% 的页面。"""
    assert coverage_path(f"{ORIGIN}/certification?id=a") != coverage_path(f"{ORIGIN}/certification?id=b")
    assert coverage_path(f"{ORIGIN}/lesson.md?path=a%2Fb") == coverage_path(f"{ORIGIN}/lesson?path=a/b")
    assert coverage_path(f"{ORIGIN}/project/x/") == coverage_path(f"{ORIGIN}/project/x.md")
    text = (SITE / "llms.txt").read_text(encoding="utf-8") + (SITE / "llms-full.txt").read_text(encoding="utf-8")
    listed = {coverage_path(url) for url in re.findall(r"\]\(([^)\s]+)\)", text) if url.startswith(ORIGIN)}
    pages = set()
    for sitemap in SITE.glob("sitemap*.xml"):
        for loc in re.findall(r"<loc>([^<]+)</loc>", sitemap.read_text(encoding="utf-8")):
            path = coverage_path(loc.replace("&amp;", "&"))
            if not loc.endswith(".xml") and not COVERAGE_EXCLUSIONS.match(path):
                pages.add(path)
    missing = sorted(pages - listed)
    coverage = (len(pages) - len(missing)) / len(pages)
    assert coverage >= COVERAGE_PASS, (
        f"llms.txt and llms-full.txt list {len(pages) - len(missing)} of {len(pages)} sitemap pages "
        f"({coverage:.1%}); missing: {missing[:40]}"
    )


def assert_site_skill(config: dict) -> None:
    source = SITE / "agent-skills" / SITE_SKILL / "SKILL.md"
    data = source.read_bytes()
    text = data.decode("utf-8")
    front = re.match(r"^---\n([\s\S]*?)\n---\n", text)
    assert front, "the site skill needs YAML front matter"
    fields = dict(re.findall(r"^([a-z-]+):\s*(.+)$", front.group(1), re.M))
    assert fields["name"] == SITE_SKILL
    assert 0 < len(fields["description"]) <= 1024
    assert (SITE / "skill.md").read_bytes() == data, "skill.md is a copy of the site skill"
    index = json.loads((SITE / "agent-skills" / "index.json").read_text(encoding="utf-8"))
    assert index["$schema"] == "https://schemas.agentskills.io/discovery/0.2.0/schema.json"
    assert index["skills"] == [{
        "name": SITE_SKILL,
        "type": "skill-md",
        "description": fields["description"],
        "url": f"/.well-known/agent-skills/{SITE_SKILL}/SKILL.md",
        "digest": "sha256:" + hashlib.sha256(data).hexdigest(),
    }]
    legacy = json.loads((SITE / "agent-skills" / "legacy-index.json").read_text(encoding="utf-8"))
    assert legacy == {"skills": [{"name": SITE_SKILL, "description": fields["description"], "files": ["SKILL.md"]}]}
    rewrites = {r["source"]: r["destination"] for r in config["rewrites"]}
    assert rewrites["/.well-known/agent-skills/index.json"] == "/agent-skills/index.json"
    assert rewrites["/.well-known/agent-skills/:name/SKILL.md"] == "/agent-skills/:name/SKILL.md"
    assert rewrites["/.well-known/skills/index.json"] == "/agent-skills/legacy-index.json"
    assert "aiengineeringfromscratch.com" not in text



def assert_ard_and_webmcp(config: dict) -> None:
    rewrites = {r["source"]: r["destination"] for r in config["rewrites"] if "has" not in r}
    assert rewrites["/.well-known/ard.json"] == "/ard.json"
    manifest = json.loads((SITE / "ard.json").read_text(encoding="utf-8"))
    urn = re.compile(r"^urn:air:aieng-zh\.cn:[a-z]+:[a-z0-9-]+$")
    types = set()
    for entry in manifest["entries"]:
        assert urn.match(entry["identifier"]), entry["identifier"]
        assert entry["displayName"] and ("url" in entry) != ("data" in entry)
        assert entry["url"].startswith(ORIGIN + "/"), entry["url"]
        assert 2 <= len(entry["representativeQueries"]) <= 5, entry["identifier"]
        types.add(entry["type"])
    assert {"application/mcp-server-card+json", "application/agent-skills+md"} <= types
    for name in ("index.html", "lesson.html", "about.html"):
        text = (SITE / name).read_text(encoding="utf-8")
        head = text[: text.lower().index("</head>")]
        assert head.count('<link rel="ard" href="/.well-known/ard.json">') == 1, name
        assert len(re.findall(r'<script src="/webmcp\.js(?:\?v=[a-f0-9]+)?" defer></script>', head)) == 1, name
    script = (SITE / "webmcp.js").read_text(encoding="utf-8")
    for name in ("document.modelContext", "navigator.modelContext", ".registerTool("):
        assert name in script, f"webmcp.js must name {name} so scanners find the registration"
    assert not re.search(r"https?://", script), "WebMCP tools must call same-origin paths only"


def assert_mcp_icons() -> None:
    server = json.loads((SITE / "server.json").read_text(encoding="utf-8"))
    mime = {".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp"}
    assert server["icons"], "mcp.json needs registry branding icons"
    for icon in server["icons"]:
        src = icon["src"]
        assert src.startswith(ORIGIN + "/") and len(src) <= 255, src
        local = SITE / urlsplit(src).path.lstrip("/")
        assert local.is_file(), f"{src} is not published"
        assert icon["mimeType"] == mime[local.suffix], src
        for size in icon["sizes"]:
            assert re.fullmatch(r"\d+x\d+|any", size), size
        if local.suffix == ".png":
            data = local.read_bytes()
            width, height = int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
            assert icon["sizes"] == [f"{width}x{height}"], src
        else:
            assert icon["sizes"] == ["any"], src



def main() -> None:
    config = json.loads((ROOT / "vercel.json").read_text(encoding="utf-8"))
    assert_markdown_accept(config)
    assert_markdown_urls(config)
    assert_llms_coverage()
    assert_site_skill(config)
    assert_ard_and_webmcp(config)
    assert_mcp_icons()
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
