# AWS 安全专项学习路径：242-threat-detection-and-findings.
# 课程：certifications/aws/lessons/242-threat-detection-and-findings/docs/zh.md
# 参考资料：https://docs.aws.amazon.com/guardduty/latest/ug/what-is-guardduty.html
# 只使用本地模拟数据；本示例不调用 AWS。

SEVERITY_RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}
PORT_PROBE = "Recon:EC2/PortProbeUnprotectedPort"
SCANNER_RULES = [{"name": "scanner", "match": {
    "type": PORT_PROBE, "resource": "i-embedding", "remote_ip": "10.0.5.20",
}}]
SCANNER_FINDING = {"type": PORT_PROBE, "resource": "i-embedding", "remote_ip": "10.0.5.20", "severity": "low"}
INFERENCE_FINDING = {"type": PORT_PROBE, "resource": "i-inference", "remote_ip": "203.0.113.9", "severity": "high"}


def is_suppressed(finding, rules):
    for rule in rules:
        if all(finding.get(key) == value for key, value in rule["match"].items()):
            return True
    return False


def unsafe_rules(rules):
    return [rule["name"] for rule in rules if set(rule["match"]) <= {"type"}]


def route(finding, rules):
    if is_suppressed(finding, rules):
        return "archived by suppression rule"
    rank = SEVERITY_RANK.get(finding.get("severity"), 0)
    if rank >= SEVERITY_RANK["high"]:
        return "page on-call and open incident"
    if rank == SEVERITY_RANK["medium"]:
        return "ticket for triage within one business day"
    return "aggregate for weekly review"


def deduplicate(findings):
    seen = {}
    for finding in findings:
        key = (finding["type"], finding["resource"])
        current = seen.get(key)
        if current is None or SEVERITY_RANK[finding["severity"]] > SEVERITY_RANK[current["severity"]]:
            seen[key] = finding
    return sorted(seen.values(), key=lambda f: (f["type"], f["resource"]))


if __name__ == "__main__":
    for finding in (SCANNER_FINDING, INFERENCE_FINDING):
        print(f"{finding['resource']}: {route(finding, SCANNER_RULES)}")
