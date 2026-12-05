---
description: "技能与自定义 MCP 两个页签、独立的 DecryptHub 组件入口及只读产品信息。"
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-mcp

[English](README.md) | 中文

设备编辑页提供主动状态检查，分别显示服务在线情况、在线应用列表和检查时间；上次观测不代表持续在线。

组件编辑器共用安装操作和进度渲染，同时保留浏览器与设备的容器及各自的错误展示。

## 概述

「技能与 MCP」保留自定义 MCP 与技能两个页签。产品扩展中的 DecryptHub 使用独立侧栏入口，列出 WDH / ADH / IDH；设备管理不在技能与 MCP 或通用插件设置中重复挂载。组件卡片显示已观测状态，并打开配置对话框。导入会在保存前报告冲突和不支持的传输；连接编辑使用修订检查与凭据引用。「从 DSH 导入」把 Harness 数据目录中的对话复制到本应用，并按原工作区分组；仅导入对话。

## 目录

- [使用此包](#use-this-package)
- [理解实现](#understand-the-implementation)
- [Model Experience](#model-experience)
- [已知限制和后续工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

<a id="use-this-package"></a>
## 使用此包

DecryptHub Web 组合挂载此插件。在「技能与 MCP」中添加本机命令或 Streamable HTTP 服务、审查后导入 mcpServers JSON，或切到技能页签。在独立的 DecryptHub 产品扩展中，打开 WDH / ADH / IDH 状态行进行安装、选择内核或连接设备。下载浏览器内核前确认许可条款。

DecryptHub 还提供原位打开的**内置说明与插件环境**。只读页显示说明正文、注册来源、全局贡献状态，以及 Loader 和智能体预设中的模块描述、启用配置与已观测生命周期状态。刷新读取当前已认证 Host 的数据。无数据、加载中、读取失败分别显示；一侧读取失败不会隐藏另一侧结果。查看页不持有配置写入、编辑、凭据读取或工具执行能力。

在已连接 WDH 的聊天中打开 **浏览器已连接 · 抓包**。选中一条请求即可查看响应和 WDH 记录的 JavaScript 发起栈。刷新可读取新请求或重新选择已失效的记录。

<a id="understand-the-implementation"></a>
## 理解实现

连接生命周期由 DSH MCP 客户端管理，配置通过 Settings 服务检查版本。界面仅展示观测到的事实；取消、卸载和重新连接会释放对应订阅或进程。

桌面端对话使用共享确认卡展示待添加的 MCP 配置。「添加并连接」只确认本次请求，「取消」不修改配置。

`src/client/index.ts` 分别注册 `SkillsMcpPage` 与 `ProductMainPage`，只有后者挂载 `ComponentsPage`。`InformationSource` 读取仅所有者可用的[内置说明接口](../../mcp/decrypthub-components/README.zh.md)和既有脱敏[插件清单](../../host/plugin-inventory/README.zh.md)，只投影模块描述和生命周期事实，不复制配置、失败诊断或环境变量值。插件释放与 Host 更换都会使未完成读取失效。

<a id="model-experience"></a>
## Model Experience

间接影响，通过 MCP 配置和官方组件选择改变可连接的工具。

#### KV Cache effect

间接影响，重新连接可能改变工具定义。

## 已知限制和后续工作

<a id="known-limitations-and-deferred-work"></a>

- 导入暂不支持 SSE，冲突名称需要先解决再导入。
- Harness 导入只复制对话记录：自动化任务、模型密钥与插件有意不导入；技能目录按最新对话解析，没有对话时显示说明性空状态。
- MCP 握手成功不代表 Android 或 iOS 设备已连接。
- 查看页是 Host 快照，不是某次对话的最终提示词；只显示变量插值前的三项内置全局说明模板，不包含记忆、可编辑角色或动态运行时上下文。插件实例已加载不代表设备已连接，未挂载或有条件启用的预设行不标为已生效。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护说明</summary>

不在用户正在运行的安装包上覆盖构建；使用隔离数据验收。

</details>
