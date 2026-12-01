---
description: "按桌面端任务查找责任文档、实现入口和验证位置，避免重复摸索整个仓库。"
---

# DecryptHub 桌面端文档库

[English](README.md) | 中文

## 概述

每次查桌面端问题或改代码都从这里开始。选中对应任务，阅读责任文档，再核对链接的实现和测试。本参考页串联已有文档，不替代各处的详细约定。

## 目录

- [阅读路径](#reading-path)
- [按任务定位](#task-map)
- [架构与实现参考](#references)
- [文档归属](#ownership)

<a id="reading-path"></a>
## 阅读路径

通常只读本索引加一至三篇相关文档，不通读全库。第一次处理桌面端任务，先看[桌面端实现地图](desktop-agent.zh.md)；改动 `packages/` 时还要阅读 [Harness 架构](architecture.zh.md)与责任包的指令。动手前和交付前按[文档优先工作流](cookbook/documentation-first.zh.md)执行。

<a id="task-map"></a>
## 按任务定位

每行给出起点，不穷举所有间接依赖。测试链接表示验证归属，不表示当前检出版本已经通过这些测试。按[测试策略](testing.zh.md)选择最小相关检查。

| 任务 | 先读文档 | 实现入口 | 验证归属 |
|---|---|---|---|
| 启动、应用身份、数据目录 | [桌面壳](../apps/desktop/README.zh.md) | [产品启动](../apps/desktop/src/decrypthub-main.ts)、[身份设置](../apps/desktop/src/product-identity.ts) | [身份测试](../apps/desktop/tests/product-identity.spec.ts)、[后端测试](../apps/desktop/tests/backend-controller.spec.ts) |
| 原生窗口、IPC、故障恢复 | [桌面诊断](../apps/desktop/docs/diagnostics/README.zh.md) | [主进程](../apps/desktop/src/main.ts)、[preload](../apps/desktop/src/preload-app.ts) | [桌面测试](../apps/desktop/tests/) |
| 对话、输入框、消息渲染 | [对话 UI](../packages/client/ui-chat/README.zh.md) | [对话客户端](../packages/client/ui-chat/src/client/) | [对话测试](../packages/client/ui-chat/tests/) |
| 项目、会话、工作区导航 | [工作区 UI](../packages/client/ui-workspace/README.zh.md) | [工作区客户端](../packages/client/ui-workspace/src/client/) | [工作区测试](../packages/client/ui-workspace/tests/) |
| 记忆与角色 | [管理页面](../packages/client/ui-decrypthub-settings/README.zh.md)、[记忆服务](../packages/host/product-memory/README.zh.md) | [MemoryPersonaPage](../packages/client/ui-decrypthub-settings/src/client/MemoryPersonaPage.tsx)、[角色服务](../packages/host/product-persona/) | [管理页面测试](../packages/client/ui-decrypthub-settings/tests/) |
| 技能、自定义 MCP | [MCP 页面](../packages/client/ui-mcp/README.zh.md)、[集成服务](../packages/mcp/decrypthub-integrations/README.zh.md) | [SkillsMcpPage](../packages/client/ui-mcp/src/client/SkillsMcpPage.tsx)、[自定义 MCP](../packages/mcp/decrypthub-integrations/src/custom-mcp.ts) | [页面测试](../packages/client/ui-mcp/tests/)、[集成测试](../packages/mcp/decrypthub-integrations/tests/) |
| DecryptHub 产品扩展与 WDH / ADH / IDH | [产品页面](../packages/client/ui-mcp/README.zh.md)、[组件管理](../packages/mcp/decrypthub-components/README.zh.md) | [独立产品页](../packages/client/ui-mcp/src/client/ProductPage.tsx)、[组件服务](../packages/mcp/decrypthub-components/src/index.ts) | [页面测试](../packages/client/ui-mcp/tests/)、[组件测试](../packages/mcp/decrypthub-components/tests/) |
| 组件 MCP 探测导入与依赖审计 | [探测导入](../packages/mcp/decrypthub-components/README.zh.md#mcp-probe-imports) | [工具探测](../packages/mcp/decrypthub-components/src/tool-probe.ts)、[依赖审计](../scripts/verify-package-dependencies.ts) | [Stdio 探测测试](../packages/mcp/decrypthub-components/tests/tool-probe.spec.ts) |
| 只读内置说明与插件环境 | [产品页面](../packages/client/ui-mcp/README.zh.md) | [ProductPage](../packages/client/ui-mcp/src/client/ProductPage.tsx)、[只读数据源](../packages/client/ui-mcp/src/client/information-source.ts) | [信息页测试](../packages/client/ui-mcp/tests/information.client.spec.tsx)、[说明测试](../packages/mcp/decrypthub-components/tests/information.spec.ts) |
| 模型渠道、推理 | [LLM 包组](../packages/llm/README.zh.md)、[流式类型](subsystems/llm-streaming.zh.md) | [提供方包](../packages/llm/) | [测试策略](testing.zh.md) |
| Agent 执行、工具调用 | [Agent 生命周期](agent-lifecycle.zh.md)、[工具执行链](tool-execution-pipeline.zh.md) | [Agent 循环](../packages/core/agent-loop/)、[核心包组](../packages/core/) | [测试策略](testing.zh.md) |
| 会话持久化、恢复 | [会话包组](../packages/session/README.zh.md)、[持久化目录](persistence-catalog.zh.md) | [会话实现](../packages/session/) | [持久化变更审查](cookbook/reviewing-persistence-type-changes.zh.md) |
| 设置、凭据、配置 | [设置](../packages/settings/README.zh.md)、[凭据](../packages/credentials/README.zh.md) | [设置包组](../packages/settings/)、[凭据包组](../packages/credentials/) | [测试策略](testing.zh.md) |
| 打包、更新、跟进上游 | [桌面壳](../apps/desktop/README.zh.md)、[上游差异](../UPSTREAM-CHANGES.zh.md) | [打包脚本](../apps/desktop/scripts/)、[更新协调器](../apps/desktop/src/update-coordinator.ts) | [更新测试](../apps/desktop/tests/update-coordinator.spec.ts)、[桌面测试指南](../apps/desktop/tests/README.zh.md) |

<a id="references"></a>
## 架构与实现参考

仅在任务需要相应深度时打开这些参考文档。

| 问题 | 责任文档 |
|---|---|
| 桌面壳、Host、UI、产品插件怎样连接？ | [桌面端实现地图](desktop-agent.zh.md) |
| 插件怎样组合、一轮任务怎样执行？ | [架构](architecture.zh.md)、[Cordis 入门](cordis-primer.zh.md) |
| 某个能力属于哪个包？ | [包地图](../packages/README.zh.md)、[生成的模块依赖图](module-graph.zh.md) |
| 精确类型与扩展点在哪里？ | [子系统索引](subsystems/README.zh.md)、[能力关系](capability-seams.zh.md) |
| 事件、工具、配置、落盘记录有哪些？ | [事件关系](event-producer-consumer.zh.md)、[工具](tool-catalog.zh.md)、[配置](config-catalog.zh.md)、[持久化](persistence-catalog.zh.md) |
| 怎样开发、测试与安全审查？ | [开发](development.zh.md)、[测试](testing.zh.md)、[防御性规则](defensive-patterns/README.zh.md) |
| 哪些产品决策不能被丢掉？ | [产品决策](../PRODUCT-DESIGN.zh.md)、[上游差异](../UPSTREAM-CHANGES.zh.md) |

<a id="ownership"></a>
## 文档归属

本索引维护任务路由；桌面地图维护跨层源码导航；包 README 维护包的行为；子系统文档维护类型；生成目录维护清单。改代码时同步最底层的责任文档，仅在路由或职责变化时修改本索引。新增主题按[维护模板](cookbook/documentation-first.zh.md#maintenance-template)组织，不复制已有参考文档。

文档负责缩小检索范围，当前源码和实际检查结果负责确认实现事实。发现引用路径或描述过期，在对应范围内核对，并在同一任务中修正责任文档。产品决策仍有冲突时明确保留待裁决事项，不把矛盾实现直接宣布为正确。
