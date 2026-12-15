#!/usr/bin/env python3
"""检查可验证的中文编辑约束，不对行文质量打分。"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = "https://github.com/rohitg00/ai-engineering-from-scratch/blob/main/"
ZH = "https://github.com/fancyboi999/ai-engineering-from-scratch-zh/blob/main/"
LINK = re.compile(r"\]\((https://github\.com/[^)\s#]+)(?:#[^)]+)?\)")


def check_links(root: Path, text: str) -> list[str]:
    """可额外列出原表；若已翻译，读者必须能直接拿到中文版本。"""
    findings = []
    links = set(LINK.findall(text))
    for url in sorted(links):
        if not url.startswith((UPSTREAM, ZH)):
            continue
        prefix = ZH if url.startswith(ZH) else UPSTREAM
        path = url[len(prefix):]
        if not path.startswith(("certifications/aws/", "certifications/google/")):
            continue
        exists = (root / path).is_file()
        if prefix == ZH and not exists:
            findings.append(f"本仓链接没有对应文件：{path}")
        if prefix == UPSTREAM and exists and ZH + path not in links:
            findings.append(f"已有中文资料，请提供本仓链接：{path}")
    return findings


def check_sap(root: Path) -> list[str]:
    """相同答案组交换顺序仍是原题；只检查本路线课末的情境评审题。"""
    track = root / "certifications/aws/tracks/sap-c03.json"
    findings = []
    seen = {}
    for lesson in json.loads(track.read_text(encoding="utf-8"))["lessons"]:
        if lesson["role"] == "foundation":
            continue
        path = lesson["path"]
        folder = root / path
        body = (folder / "docs/zh.md").read_text(encoding="utf-8")
        for phrase in ("另测一条不利记录", "哪些信号看起来仍然健康，实际阻止批准的又是哪条硬性要求"):
            if phrase in body:
                findings.append(f"{path}: 请结合本课的具体条件提问：{phrase}")
        questions = json.loads((folder / "quiz.json").read_text(encoding="utf-8"))["questions"]
        question = questions[-1]
        if question["stage"] != "post":
            continue  # 题目数、阶段与结构由 audit_certifications.py 检查
        choices = tuple(sorted(re.sub(r"\s+", "", item) for item in question["options"]))
        if choices in seen:
            findings.append(f"{path}: 课末题与 {seen[choices]} 的备选方案完全相同")
        else:
            seen[choices] = path
    return findings


def main() -> int:
    errors = check_sap(ROOT)
    lessons = banks = 0
    for provider in ("aws", "google"):
        base = ROOT / "certifications" / provider
        for pattern in ("lessons/*/docs/zh.md", "lessons/*/quiz.json", "assessments/*/*.json", "tracks/*.json"):
            for path in sorted(base.glob(pattern)):
                label = path.relative_to(ROOT)
                text = path.read_text(encoding="utf-8")
                if path.name == "zh.md":
                    lessons += 1
                    errors.extend(f"{label}: {msg}" for msg in check_links(ROOT, text))
                else:
                    data = json.loads(text)
                    if pattern.startswith("tracks/"):
                        # 认证全名和短名保留本地化名称，其余教学文字遵守 TRANSLATION.md。
                        data.pop("credential", None)
                        data.pop("shortName", None)
                    else:
                        banks += 1
                        data = data["questions"]
                    text = json.dumps(data, ensure_ascii=False)
                if "智能体" in text:
                    errors.append(f"{label}: 教学文字中的 agent 请保留英文（TRANSLATION.md）")
    for issue in errors:
        print(issue, file=sys.stderr)
    print(f"中文编辑检查：{lessons} 课，{banks} 份随堂题及评测，{len(errors)} 个问题")
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
