"""DOP-C02 备考导引与服务速查：离线决策实验。参阅 docs/zh.md。"""


def decide(code, guide, language_available, price, budget):
    if code != guide:
        return "switch guide"
    if not language_available:
        return "check delivery language"
    if price > budget:
        return "review budget"
    return "ready to plan"


if __name__ == "__main__":
    cases = {
        'matching code and fee': ['DOP-C02', 'DOP-C02', True, 300, 300],
        'different guide': ['DOP-C02', 'DOP-C01', True, 300, 300],
        'delivery unavailable': ['DOP-C02', 'DOP-C02', False, 300, 300],
        'fee over budget': ['DOP-C02', 'DOP-C02', True, 310, 300],
        'budget headroom': ['DOP-C02', 'DOP-C02', True, 300, 350],
    }
    for name, args in cases.items():
        print(f"{name}: {decide(*args)}")
