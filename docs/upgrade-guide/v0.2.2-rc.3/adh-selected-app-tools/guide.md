---
kind: upgrade-guide
description: "Bound ADH chats can call selected-App tools, and unverified process calls now return CHAT_TARGET_UNAVAILABLE."
---

# ADH tools in selected-App chats

English | [中文](guide.zh.md)

## Change

Previously, selecting a mobile App blocked every device MCP call with `CHAT_TARGET_STATUS_ONLY`. ADH now permits App-scoped calls on the configured Host when `session` is the exact selected process. A stale or unresponsive Android process returns `CHAT_TARGET_UNAVAILABLE` before dispatch. IDH remains status-only; device-wide management is not enabled by selecting an App.

## Migration

1. Configure and enable the official `adh mcp` command and its Host endpoint. Existing connection settings and stored selections are retained.
2. Call `decrypthub_status`, then pass its `target.id` as `session` to ADH App tools. Use `capabilities` to obtain authenticated Device routing fields when a tool requires them.
3. Handle `CHAT_TARGET_UNAVAILABLE` by checking the connection and explicitly selecting the App again. Do not substitute another process or replay an unknown write.
4. Confirm that a selected-App read succeeds and another session is refused. Writes still require ADH's current operation versions and controller authority; this change does not release manual holds or resolve unknown results.
