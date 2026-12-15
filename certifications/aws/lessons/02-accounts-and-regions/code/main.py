# AWS 共享基础课： 02-accounts-and-regions.
# Lesson: certifications/aws/lessons/02-accounts-and-regions/docs/zh.md
# Reference: https://docs.aws.amazon.com/global-infrastructure/latest/regions/aws-regions.html
# 只使用本地模拟数据，示例不会调用 AWS。

def check_location(account, region, zone, inventory):
    if account not in inventory:
        return "unapproved account"
    regions = inventory[account]
    if region not in regions:
        return "unapproved region"
    if zone not in regions[region]:
        return "unapproved zone"
    return "approved fixture location"


if __name__ == "__main__":
    inventory = {"lab": {"east": ["east-a", "east-b"]}, "prod": {"west": ["west-a"]}}
    print(check_location("lab", "east", "east-b", inventory))
