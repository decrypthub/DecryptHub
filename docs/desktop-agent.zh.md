---
description: "定位 DecryptHub 桌面启动、Host、客户端、产品插件和持久化的源码归属。"
---

# 桌面端实现地图

[English](desktop-agent.md) | 中文

## 概述

改桌面端之前，用本参考页确定责任层，再打开实现文件。本页映射当前源码组织，不表示运行中应用的健康状态或安装版本。具体功能的文档与测试归属回到[任务索引](README.zh.md)查找。

## 目录

- [整体组成](#composition)
- [跨层定位路径](#lookup-paths)
- [数据与配置归属](#data-owners)
- [改动归属与验证](#change-placement)

<a id="composition"></a>
## 整体组成

产品启动入口先应用 DecryptHub 身份，再导入共享 Electron 主进程。桌面壳承载 Web 客户端并管理 Host 子进程；Harness 能力与产品扩展通过插件组合。[桌面参考](../apps/desktop/README.zh.md)维护进程、认证、窗口和打包细节；[Harness 架构](architecture.zh.md)维护插件组合与执行机制。

```text
apps/desktop/src/decrypthub-main.ts
  -> product-identity.ts -> main.ts
  -> host-process.ts -> Harness profile / Host services
  -> apps/web + packages/client
       -> ui-chat / ui-workspace
       -> ui-decrypthub-settings / ui-mcp
Host product services: product-memory / product-persona
MCP product services: decrypthub-components / decrypthub-integrations
```

箭头概括组成关系，不是完整导入图或请求图。精确依赖看生成的[模块图](module-graph.zh.md)，生产者与消费者看[事件关系](event-producer-consumer.zh.md)。

<a id="lookup-paths"></a>
## 跨层定位路径

从可见问题的责任层开始，只沿相关连接查找。

| 关注点 | 源码路径 | 详细归属 |
|---|---|---|
| 产品名、数据根目录、初始环境 | [decrypthub-main.ts](../apps/desktop/src/decrypthub-main.ts) → [applyProductIdentity](../apps/desktop/src/product-identity.ts) → [main.ts](../apps/desktop/src/main.ts) | [桌面参考](../apps/desktop/README.zh.md) |
| Host 启动、失败、退出 | [DesktopBackendController](../apps/desktop/src/backend-controller.ts) 与 [host-process.ts](../apps/desktop/src/host-process.ts) | [桌面诊断](../apps/desktop/docs/diagnostics/README.zh.md) |
| 产品插件组合 | [产品 profile 补丁](../packages/bundle/web-app/cordis.decrypthub.patch.yml)、[记忆组合包](../packages/bundle/memory-bundle/cordis.patch.yml)、[MCP 组合包](../packages/bundle/mcp-bundle/cordis.patch.yml) | [Web 组合包](../packages/bundle/web-app/README.zh.md)、[记忆组合包](../packages/bundle/memory-bundle/README.zh.md)、[MCP 组合包](../packages/bundle/mcp-bundle/README.zh.md) |
| 记忆与角色导航 | [UI 注册](../packages/client/ui-decrypthub-settings/src/client/index.ts) → [MemoryPersonaPage](../packages/client/ui-decrypthub-settings/src/client/MemoryPersonaPage.tsx) | [管理页面](../packages/client/ui-decrypthub-settings/README.zh.md)、[记忆](../packages/host/product-memory/README.zh.md)、[角色](../packages/host/product-persona/README.zh.md) |
| 技能与自定义 MCP | [UI 注册](../packages/client/ui-mcp/src/client/index.ts) → [SkillsMcpPage](../packages/client/ui-mcp/src/client/SkillsMcpPage.tsx) → [集成服务](../packages/mcp/decrypthub-integrations/) | [MCP 页面](../packages/client/ui-mcp/README.zh.md)、[集成服务](../packages/mcp/decrypthub-integrations/README.zh.md) |
| 独立 DecryptHub 入口与只读信息 | [UI 注册](../packages/client/ui-mcp/src/client/index.ts) → [ProductPage](../packages/client/ui-mcp/src/client/ProductPage.tsx) → [组件管理](../packages/mcp/decrypthub-components/) / [插件清单](../packages/host/plugin-inventory/) | [产品页面](../packages/client/ui-mcp/README.zh.md)、[组件管理](../packages/mcp/decrypthub-components/README.zh.md) |
| 对话执行 | [对话 UI](../packages/client/ui-chat/) → [Host 包组](../packages/host/) → [Agent API](../packages/core/agent/) / [循环](../packages/core/agent-loop/) | [Agent 生命周期](agent-lifecycle.zh.md)、[工具执行链](tool-execution-pipeline.zh.md) |

<a id="data-owners"></a>
## 数据与配置归属

检查用户数据之前，先确认运行中实例的实际配置。源码默认值不能证明用户正在使用哪份安装或覆盖项。不要把凭据和真实会话内容复制进文档。

| 问题 | 权威位置 |
|---|---|
| 应用身份与默认 home 怎样选择？ | [product-identity.ts](../apps/desktop/src/product-identity.ts)，重点看 `PRODUCT_DATA_DIRECTORY` 和 `applyProductIdentity` |
| 哪些桌面本地设置会落盘？ | [settings-file.ts](../apps/desktop/src/settings-file.ts)、[桌面设置参考](../apps/desktop/README.zh.md#local-desktop-settings) |
| 插件和 profile 覆盖项怎样组合？ | [架构](architecture.zh.md)、[配置目录](config-catalog.zh.md) |
| 哪些记录属于会话数据而非普通存储？ | [持久化目录](persistence-catalog.zh.md)、[会话包组](../packages/session/README.zh.md)、[存储包组](../packages/storage/README.zh.md) |
| 模型密钥怎样保存和解析？ | [凭据包组](../packages/credentials/README.zh.md) |
| 组件校验与安装在哪里实现？ | [组件管理](../packages/mcp/decrypthub-components/README.zh.md)、[manifest 校验](../packages/mcp/decrypthub-components/src/files.ts) |

<a id="change-placement"></a>
## 改动归属与验证

原生窗口、IPC、进程工作归桌面壳；客户端交互归对应 `ui-*`；产品服务归已有插件。优先使用 Harness 已有扩展点，不再造一套 Agent 循环或持久化机制。[产品决策](../PRODUCT-DESIGN.zh.md)和[上游差异](../UPSTREAM-CHANGES.zh.md)维护产品义务与同步约束。

按[任务索引](README.zh.md#task-map)选择相关测试。静态源码导航不能证明原生窗口、模型连接、设备状态或安装包更新可用；这些要按责任方的[测试流程](testing.zh.md)在相应环境验证。改变本页描述的连接或职责后，执行[维护工作流](cookbook/documentation-first.zh.md)。
