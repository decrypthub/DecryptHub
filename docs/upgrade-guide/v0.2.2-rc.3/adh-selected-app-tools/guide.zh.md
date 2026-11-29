---
kind: upgrade-guide
description: "已绑定 ADH 的聊天可调用所选 App 工具；未验证的进程调用改为返回 CHAT_TARGET_UNAVAILABLE。"
---

# 已选择 App 的聊天调用 ADH 工具

[English](guide.md) | 中文

## 变更

此前，选中手机 App 后，所有设备 MCP 调用均被 `CHAT_TARGET_STATUS_ONLY` 拒绝。现在 ADH 允许调用已配置 Host 上的 App 级工具，但 `session` 必须精确对应所选进程。Android 进程已过期或无响应时，在派发前返回 `CHAT_TARGET_UNAVAILABLE`。IDH 仍仅查询状态；选择 App 不会开放设备级管理。

## 迁移

1. 配置并启用官方 `adh mcp` 命令及 Host 地址。已有连接配置与保留的选择不变。
2. 调用 `decrypthub_status`，将返回的 `target.id` 作为 ADH App 工具的 `session`。工具需要认证 Device 路由字段时，先用 `capabilities` 读取。
3. 遇到 `CHAT_TARGET_UNAVAILABLE` 时，检查连接并显式重新选择 App；不改用其他进程，不重放 unknown 写入。
4. 确认所选 App 的读取成功，其他 session 的调用被拒绝。写入仍要求 ADH 当前操作版本和控制权；本次修改不释放人工暂停，不处置未知结果。
