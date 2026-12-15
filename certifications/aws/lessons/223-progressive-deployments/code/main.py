"""渐进式部署与回滚：离线决策实验。参阅 docs/zh.md。"""


def decide(compatible, candidate_requests, errors, minimum_requests, max_error_fraction):
    if not compatible:
        return "block rollout"
    if candidate_requests == 0 or candidate_requests < minimum_requests:
        return "observe"
    if errors / candidate_requests >= max_error_fraction:
        return "roll back"
    return "advance"


if __name__ == "__main__":
    cases = {
        'healthy cohort': [True, 10, 0, 10, 0.1],
        'tiny cohort': [True, 9, 3, 10, 0.1],
        'threshold breach': [True, 10, 1, 10, 0.1],
        'breaking migration': [False, 10, 0, 10, 0.1],
        'no traffic': [True, 0, 0, 10, 0.1],
    }
    for name, args in cases.items():
        print(f"{name}: {decide(*args)}")
