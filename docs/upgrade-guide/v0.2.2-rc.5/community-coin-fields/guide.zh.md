---
kind: upgrade-guide
description: 社区账号余额与硬币中心入口统一使用 coins，不再使用 points。
---

# 社区硬币字段

[English](guide.md) | 中文

## 变更

社区资料使用 `coins` 和 `experience`。账号桥接的目标值改为 `coins`，打开 `/coins`，界面将可消费余额标为“硬币”。社区 API 不再输出旧余额别名，旧版桌面客户端须随社区版本配套更新。

## 迁移

1. 在协调的维护窗口应用社区 API 奖励列迁移，并部署配套的 Web/API 版本。
2. 安装包含新社区账号桥接的桌面版本；自定义的 `CommunityProfile` 与 `CommunityAccountBridge.open` 消费方改用 `coins`。
3. 保留社区加密凭据文件。旧缓存缺少硬币余额时仍保持登录并显示未知值；账号页从签发方刷新，不读取旧余额字段。
4. 确认“设置 → 账号”分别显示硬币和经验，硬币中心操作打开 `/coins`。离线缓存的未知余额等待刷新，不伪造为零。
