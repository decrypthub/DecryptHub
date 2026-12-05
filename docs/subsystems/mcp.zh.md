# MCP

[English](mcp.md) | 中文

## 摘要

模型上下文协议（Model Context Protocol，MCP）让模型使用外部服务器提供的工具。每个已配置服务器都会提供普通 Harness 工具，支持取消、权限检查、结果记录和受支持的图像输出。调用方作用域中配置了服务器时，共享工具负责发现和读取资源，服务器指令则加入已记录的系统提示词。官方 SDK 协商现代或受支持的旧版协议。本参考页介绍 MCP 包组的职责、作用域和组合选择；服务器配置由[客户端 README](../../packages/mcp/mcp-client/README.zh.md) 维护。

## 目录

- [配置](#configuration)
- [职责与作用域](#responsibilities-and-scope)
- [协议与结果](#protocol-and-results)
- [资源与指令](#resources-and-instructions)
- [资源提供方类型](#resource-provider-types)
- [限制](#limits)
- [延伸阅读](#further-reading)

-----

<a id="configuration"></a>
## 配置

MCP 服务器需要主动配置。在目标 Cordis 作用域中，为每台服务器配置一个 `@deepseek-ai/dsh-mcp-client` 条目。每个随附 profile 都提供[工具注册表](tools.zh.md)，并统一挂载共享资源服务一次；用户只需配置客户端条目。调用方没有可见的已配置服务器时，在 native 或 PTC 模式下都不会获得 MCP 提示词文本或工具。

Web 与 Desktop profile 还统一挂载一次 [MCP 服务器管理器](../../packages/mcp/mcp-manager/README.zh.md)。它运行通过 Settings 配置的服务器，以及已安装插件在自身生命周期内注册的服务器，并向 Remote 客户端提供它们的状态、重启与探测操作。注册 OAuth 服务器的插件通过 [`dsh-mcp-account`](../../packages/mcp/mcp-account/README.zh.md) 的 `ctx.mcpAccounts` 注册账号，使其显示在**插件**页面上。

| 选择 | 配置维护位置 |
|---|---|
| 服务器身份、本地进程或 HTTP 端点、凭据和进程环境 | [客户端配置](../../packages/mcp/mcp-client/README.zh.md#use-this-package) |
| 工具与资源请求超时、启动失败策略和重连 | [客户端配置](../../packages/mcp/mcp-client/README.zh.md#use-this-package) |
| 资源发现与读取 | 随附 profile 已包含 [MCP 资源服务](../../packages/mcp/mcp-resources/README.zh.md#use-this-package)；该服务没有配置字段 |
| 服务器指令大小限制 | 客户端 `maxInstructionBytes`；组合提供[系统提示词装配](system-prompt.zh.md) |
| 权限决策和受支持的图像输出 | [工具执行](tools.zh.md)和[附件](attachment.zh.md) |

协议协商遵循 SDK 支持的修订版；产品没有强制指定协议修订版的设置。[配置目录](../config-catalog.zh.md#deepseek-aidsh-mcp-client) 列出客户端接受的字段和默认值。

DecryptHub [组件服务](../../packages/mcp/decrypthub-components/README.zh.md)还返回只读 [`ProductInstruction`](../../packages/mcp/decrypthub-components/src/types.ts)：`name` 标识内置全局片段，`source` 标识注册来源，`body` 是插值前正文，`state` 区分已贡献、正文为空与片段不存在。记录仅供所有者查看，不表示某次对话的最终提示词，不包含运行时上下文、记忆或变量值。

`McpConnectionStatusHandle` 观测单个客户端 Fiber：`current()` 返回最新的 `McpConnectionStatus`，`closure()` 返回最近一代连接的清理结果，`onChange(callback)` 同步订阅并返回取消订阅函数。抛出异常的观察者会被隔离并记录。最终销毁会移除观察者，同时保留最后可读的状态。

`McpConnectionToolCaller` 是 Host 为单个客户端当前传输代次的固定操作持有的函数：`(name: string, args: Record<string, JsonValue>, signal: AbortSignal) => Promise<JsonValue>`。监督器尚未提供调用器时，`ctx.mcpClientHost.connectionToolCallerOf` 返回 undefined；使用已捕获的函数前，调用方必须重新检查连接及其生命周期。

-----

<a id="responsibilities-and-scope"></a>
## 职责与作用域

客户端是每服务器一个的连接插件，也是 Harness 工具注册表的消费者。它不发布共享的 `ctx.mcp` 服务；管理器为其挂载的宿主全局服务器发布 `ctx.mcpManager`。外部服务器实现 MCP 操作；SDK 拥有协议交换；客户端将发现的工具适配到 Harness 执行过程。

`mcp-resources` 拥有共享工具，并在调用方作用域中选择提供方。每个 MCP 客户端通过自己的连接提供操作及协商后的资源可用性。作用域中仍有提供方注册时保留 `mcp_server_status`；仅在提供方报告资源能力时提供三个资源操作工具。断线或连接不支持资源时移除资源工具，不移除状态工具。移除最后一个提供方时移除本地注册；继承的提供方仍然可见。服务独立于任何单一客户端拥有这些注册。

配置的 `serverName` 在注册作用域内标识服务器。同一作用域中的两个条目不能占用相同名称；不同 Agent 作用域可以复用该名称。公开工具名包含配置的服务器名称，因此不同服务器的同名工具仍可区分。注册副作用拥有名称和已发现工具；插件释放时关闭连接并移除其贡献。

[原生 Cua Driver 提供方](../../packages/experimental/computer-use-cua-driver-native/README.zh.md) 复用客户端导出的结果适配器，无需打开 MCP 连接。桌面提供方选择属于[计算机使用子系统](computer-use.zh.md)。

-----

<a id="protocol-and-results"></a>
## 协议与结果

stdio 和 Streamable HTTP 都使用官方 SDK 的协商、发现、协议校验和取消机制。工具列表变化通过旧版通知或现代订阅触发发现。刷新失败时保留上一代工具；连接恢复遵循[客户端生命周期](../../packages/mcp/mcp-client/README.zh.md#use-this-package)。

结果适配器为程序化调用方保留规范 MCP JSON，并准备普通工具内容。受支持的图像使用附件系统；不受支持的富内容产生明确的文本诊断。服务器 `isError` 结果与请求失败抛出 `McpToolError`，其 code 告诉调用方请求结果是否已知，例如 `MCP_TOOL_ERROR`、`MCP_CONNECTION_CLOSED` 或 `MCP_TIMEOUT`；客户端 README 列出全部 code。工具注册表仍决定策略失败和结果替换。[工具契约](tools.zh.md) 维护记录和最终呈现规则；[客户端结果参考](../../packages/mcp/mcp-client/README.zh.md#use-this-package) 维护 MCP 特有的投影细节。

-----

<a id="resources-and-instructions"></a>
## 资源与指令

资源调用必须显式指定配置的服务器名称。系统提示词组装服务可用时，资源服务从派发所用的同一注册表列出调用方可见的名称，包括没有工具或指令的服务器。共享注册表在分发前，于调用 Agent 的作用域中解析该名称；不可用的服务器会在发出网络请求前失败。发现和读取均按需执行，也支持只提供资源而不提供工具的服务器。[资源包](../../packages/mcp/mcp-resources/README.zh.md) 维护分页和内容渲染规则；其生成的工具 schema 位于[工具目录](../tool-catalog.zh.md#deepseek-aidsh-mcp-resources)。

资源提供方仍由连接拥有。作用域释放时移除注册；MCP 客户端控制取消和恢复。规范结果为程序化调用方保留完整 JSON，文本投影则以描述替换二进制 blob。返回的文本进入普通工具历史；服务器连接本身不会触发内容读取。

组合包含系统提示词装配时，客户端将非空白的服务器指令发布为带服务器归属的作用域章节。指令保持字面文本，并在发布前通过配置的大小限制。替换连接仅在发现成功后发布指令；缺少指令时不添加章节。[系统提示词子系统](system-prompt.zh.md) 维护装配与记录规则。

-----

<a id="resource-provider-types"></a>
## 资源提供方类型

连接提供方接收一个操作与原始工具执行对象，其中包含调用方和取消信号。

```ts type-equiv
/** One supported resource operation, with server-owned cursors and URIs. */
type McpResourceRequest =
  | { method: 'resources/list' | 'resources/templates/list'; cursor?: string }
  | { method: 'resources/read'; uri: string }
```

```ts type-equiv
/** One configured server's resource access, owned by its MCP connection plugin. */
interface McpResourceProvider {
  /**
   * Describe resource availability for the current connection. Providers
   * without connection negotiation can omit this and advertise resources directly.
   * @returns The live resource capability or the reason it is unavailable.
   */
  availability?(): ResourceAvailability
  /**
   * Subscribe to changes in the negotiated resource capability.
   * @param changed - Refreshes the tools for this provider's scope.
   * @returns Disposer for this subscription.
   */
  onAvailabilityChange?(changed: () => void): () => void

  /**
   * Run an operation against one live connection generation. The resource tools
   * dispatch in parallel, so one provider may receive several concurrent requests;
   * each must settle independently.
   * @param request - MCP resource method and parameters.
   * @param exec - caller identity and cancellation for this invocation.
   * @returns the protocol result as lossless JSON.
   */
  request(request: McpResourceRequest, exec: ToolExecution): Promise<JsonValue>
}
```

-----

<a id="limits"></a>
## 限制

不支持 MCP 提示词模板、人工输入征询、基于任务的执行和资源订阅。资源工具需要调用方可见的已配置服务器；二进制资源保留为程序化数据，模型接收其文本描述。没有工具能力的服务器以空工具集连接。连接和发现超时遵循 SDK；客户端没有对应的独立设置。

-----

<a id="further-reading"></a>
## 延伸阅读

- [MCP 包组](../../packages/mcp/README.zh.md) — 包入口。
- [MCP 资源](../../packages/mcp/mcp-resources/README.zh.md) — 共享工具与资源提供方语义。
- [MCP 管理器](../../packages/mcp/mcp-manager/README.zh.md) — 通过 Settings 配置与插件注册的服务器、状态及 Remote 操作。
- [资源可见性参考](../../packages/mcp/mcp-resources/README.zh.md) — profile 统一挂载及由已配置服务器决定的可见性。
- [第三方记忆服务器](../user/guide/mcp-memory.zh.md) — 产品配置指南。
- [协议协商参考](../../packages/mcp/mcp-client/README.zh.md) — SDK 职责与兼容性决策。
- [Computer Use MCP 服务器](../../packages/experimental/cua-mcp/README.zh.md) — DSH 作为 MCP stdio 服务器向其他 harness 提供 Computer Use 程序。

<!-- BEGIN GENERATED cordis-surface (gen-cordis-catalog.ts) — do not edit between markers -->

<a id="cordis-surface"></a>

## Cordis API

Generated from source by `scripts/gen-cordis-catalog.ts` (verified fresh by `pnpm run verify-cordis-catalog` in doc-sync; regenerate with `pnpm run gen-cordis-catalog`) — the language sides differ only in locale-specific paired document paths. Signature blocks use a `ts cordis-catalog` fence and keep the original source JSDoc; dispatch modes are defined in the [primer](../cordis-primer.zh.md#dispatch-modes), and the framework-inherited `ctx` API lives in [cordis-api/inherited.md](../cordis-api/inherited.md).

<a id="ctxdecrypthubcomponents--decrypthubcomponents"></a>

### `ctx.decrypthubComponents` — `DecryptHubComponents`

One owner of official installations; the MCP client remains the transport owner.

```ts cordis-catalog
/**
 * Read built-in global instruction templates for the Host owner's read-only page.
 * No Session is assembled, and runtime contexts and variable values are omitted.
 * @returns actual built-in templates and their global contribution state; empty without a prompt provider.
 */
@Remote async information(): Promise<ProductInstruction[]>

/** Describe official Harness data that can be copied into this product home.
 * @param source - harness home; empty uses `~/.dsh`.
 * @returns counts and a planning duration for each category.
 */
@Remote async importPreview(source: string): Promise<{ source: string; items: ImportItem[] }>

/** Copy the selected categories. Existing rows in this product home stay.
 * @param source - harness home; empty uses `~/.dsh`.
 * @param kinds - categories the user selected.
 * @returns one outcome per selected category.
 */
@Remote async importRun(source: string, kinds: ImportKind[]): Promise<{ results: ImportResult[] }>

/** Read actual local installations without performing network requests.
 * @returns component versions, local CLI availability and observed WDH transports.
 */
@Remote async snapshot(): Promise<ComponentsSnapshot>

/** Query configured services through the verified CLI without changing a target.
 * @param id - official component to inspect.
 * @param signal - caller lifetime.
 * @returns fresh service and target facts, including an explicit query failure.
 */
@Remote async inspectTargets(id: ComponentId, signal: AbortSignal): Promise<ComponentInventory>

/** Whether a chat has an explicit scope, including a pending change or a selection that needs to be renewed.
 * @param sessionId - owning chat.
 * @returns true while a selection exists or a change is in progress.
 */
hasChatTarget(sessionId: SessionId): boolean

/** Read the selected process for final tool dispatch, without discovering or changing a target.
 * @param sessionId - owning chat.
 * @param address - Host endpoint used by the configured MCP gateway.
 * @returns the retained selection, unavailable during a change or on a different Host.
 */
chatTargetScope(sessionId: SessionId, address: string): ChatTargetView | null

/** Read only this chat's chosen device and verify the original process identity.
 * @param sessionId - owning chat.
 * @param signal - caller lifetime.
 * @returns fresh scoped status, or null for an unbound chat.
 */
@Remote async chatTarget(sessionId: SessionId, signal: AbortSignal): Promise<ChatTargetView | null>

/** Bind a chat to a process from an explicitly configured device, or clear the binding.
 * @param sessionId - owning chat.
 * @param choice - exact device and App observation, or null to clear it.
 * @param signal - caller lifetime.
 * @returns the selection or null for a clear, after the durable write.
 */
@Remote async setChatTarget(sessionId: SessionId, choice: ChatTargetChoice | null, signal: AbortSignal): Promise<ChatTargetView | null>

/** Start one installed component once and list its tools without keeping a connection.
 * @param id - component whose runtime is started.
 * @returns the advertised raw tool names, or null when the component cannot start.
 */
@Remote async measureTools(id: ComponentId): Promise<string[] | null>

/** Observe version, installation and WDH state changes with a complete initial snapshot.
 * @param signal - subscription lifetime.
 * @returns credential-free component observations.
 */
@Remote({ mode: 'stream' }) async *watch(signal: AbortSignal): AsyncIterable<ComponentsSnapshot>

/** Explicitly query code-owned official repositories; installed components remain usable on failure.
 * @returns updated catalog observations, including per-component lookup failures.
 */
@Remote checkUpdates(): Promise<ComponentsSnapshot>

/** Start one reviewed official installation; no post-install program executes.
 * @param id - fixed product component.
 * @param expectedVersion - version the user reviewed.
 * @returns once its cancellable transaction is registered.
 */
@Remote installComponent(id: ComponentId, expectedVersion: string): void

/** Cancel only the named installation; activation already committed is not undone.
 * @param id - component operation.
 * @returns after its cleanup settles.
 */
@Remote async cancelInstall(id: ComponentId): Promise<void>

/** Restore the prior verified version; current MCP clients switch at their next safe rebind.
 * @param id - component identity.
 * @returns updated local state.
 */
@Remote async rollback(id: ComponentId): Promise<ComponentsSnapshot>

/** Remove a managed official installation; packaged WDH remains when the deployment ships one.
 * @param id - component identity.
 * @returns updated local state after the activation pointer moves.
 */
@Remote async uninstall(id: ComponentId): Promise<ComponentsSnapshot>

/** Resolve the verified WDH entry or the deployment fallback.
 * @param fallback - explicitly configured local WDH entry.
 * @returns installed entry for the next Agent step.
 */
async wdhEntry(fallback: string): Promise<string>

/** Resolve a managed Python gateway or an explicitly configured local CLI.
 * @param id - device integration.
 * @param command - configured local fallback.
 * @param args - reviewed MCP arguments.
 * @param endpoint - optional device-daemon address.
 * @returns actual invocation without shell expansion.
 */
async runtime(id: 'adh' | 'idh', command: string, args: readonly string[], endpoint: string = ''): Promise<ComponentRuntime>

/** Publish one real Agent-owned connection; disposing it removes the observation.
 * @param agentId - owning Agent identity.
 * @param workspace - current working directory.
 * @param read - live connection state.
 * @param subscribe - underlying MCP observation.
 * @param readCapture - optional capture reader owned by this exact connection.
 * @returns connection-observation disposer.
 */
observeWdh(agentId: SessionId, workspace: string, read: () => McpConnectionStatus, subscribe: (listener: () => void) => () => void, readCapture?: WdhCaptureReader): () => void

/** List recent requests from the browser already bound to the chat.
 * @param sessionId - chat owning the WDH connection.
 * @param signal - caller lifetime.
 * @returns a capture list scoped to the connection.
 */
@Remote({ resources: { session: sessionId => sessionId } }) async wdhCaptureList(sessionId: SessionId, signal: AbortSignal): Promise<WdhCaptureList>

/** Read the selected capture's response and initiating stack together.
 * @param sessionId - chat owning the WDH connection.
 * @param selection - identifier and connection generation from the list.
 * @param signal - caller lifetime.
 * @returns selected details, or null if the capture expired.
 */
@Remote({ resources: { session: sessionId => sessionId } }) async wdhCaptureDetail(sessionId: SessionId, selection: WdhCaptureSelection, signal: AbortSignal): Promise<WdhCaptureDetail | null>

/** Bind the integration's actual connection replacement operation.
 * @param id - component identity.
 * @param reconnect - integration-owned replacement.
 * @returns disposer that cannot remove a newer binding.
 */
registerReconnect(id: ComponentId, reconnect: () => Promise<void>): () => void

/** Reconnect an enabled integration using the currently verified component version.
 * @param id - component identity.
 * @returns after replacement is requested.
 */
@Remote async reconnect(id: ComponentId): Promise<void>

/** Persist reviewed official connection choices without replacing unrelated settings.
 * @param id - component identity.
 * @param enabled - persisted enablement choice.
 * @param command - local fallback CLI, unused for WDH.
 * @param args - local MCP arguments, unused for WDH.
 * @param endpoint - device daemon address, or empty.
 * @param browser - WDH browser choice.
 * @param expectedRevision - configuration revision captured by the editor.
 * @returns after a revision-checked Settings commit.
 */
@Remote async configure(id: ComponentId, enabled: boolean, command: string, args: string[], endpoint: string, browser: 'system' | 'cloak', expectedRevision: number): Promise<void>

/** Inspect installed browser files without starting a browser or connecting a device.
 * @returns the selected kernel's file-discovery state.
 */
@Remote async inspectBrowser(): Promise<BrowserKernelView>

/** Download the browser through WDH's maintained official kernel installer.
 * @param acceptedLicense - explicit acknowledgement from the download confirmation.
 * @returns once the cancellable operation is registered.
 */
@Remote installBrowser(acceptedLicense: boolean): void
```

Types: [SessionId](core.zh.md)

Source: [`packages/mcp/decrypthub-components/src/index.ts`](../../packages/mcp/decrypthub-components/src/index.ts)

<a id="ctxmcpaccounts--mcpaccounts"></a>

### `ctx.mcpAccounts` — `McpAccounts`

Shows each connector's MCP server account in the connector account registry.

```ts cordis-catalog
/**
 * Show one connector's server account on its bundle page for as long as the returned disposer has not run. The
 * account's key is `mcp:<server>`.
 * @param registration - the server name, the bundle package, and the connector's text.
 * @returns the registry's idempotent disposer, which withdraws the account.
 * @throws when another account already uses the server or the package.
 */
register(registration: McpAccountRegistration): () => void
```

Source: [`packages/mcp/mcp-account/src/index.ts`](../../packages/mcp/mcp-account/src/index.ts)

<a id="ctxmcpclienthost--mcpclienthost"></a>

### `ctx.mcpClientHost` — `McpClientHost`

Validates, mounts, probes, and authorizes MCP servers for the plugin that manages them.

```ts cordis-catalog
/** Check the MCP server-name syntax without reserving a name.
 * @param value - proposed server name.
 * @returns whether the name matches the shared transport schemas.
 */
isValidServerName(value: string): boolean

/** Validate a credential-template string without resolving a credential.
 * @param value - literal or credential-template text.
 * @param field - field path included in a validation failure.
 */
validateTemplate(value: string, field: string): void

/** Read the stable status handle of one managed client.
 * @param fiber - the client Fiber or its plugin handle.
 * @returns the registered status handle, or undefined before registration.
 */
connectionStatusOf(fiber: Fiber): McpConnectionStatusHandle | undefined

/** Read the current-generation tool caller for a fixed Host operation.
 * @param fiber - the specific client Fiber providing the transport.
 * @returns its supervisor-owned caller, or undefined before activation.
 */
connectionToolCallerOf(fiber: Fiber): McpConnectionToolCaller | undefined

/**
 * Resolve a server configuration and refuse what an instance would refuse when it starts.
 * @param input - server configuration before defaults.
 * @param path - configuration path naming the server; every failure message starts with it.
 * @returns the resolved configuration.
 * @throws when the server name, a field, a template token, the reconnect policy, or OAuth beside an Authorization
 *   header is invalid.
 */
validate(input: ConfigInput, path: readonly string[]): Config

/**
 * Mount one server instance below the host. The instance registers its tools and holds its `serverName` until disposed.
 * @param config - resolved server configuration, usually from {@link McpClientHost.validate}.
 * @returns the instance's activation and disposal.
 */
mount(config: Config): McpServerInstance

/**
 * Probe a server without mounting it: resolve its templates, connect, list its tools, and close.
 * @param config - resolved server configuration; its startup budget does not bound the probe.
 * @param options - whole-probe budget, listing caps, and cancellation signal.
 * @returns the connect and list outcome with the cleanup result.
 * @throws for invalid options, malformed templates, or a missing required credentials provider.
 */
probe(config: Config, options?: McpProbeOptions): Promise<McpProbeResult>

/**
 * Create the explicit OAuth authorization owner of one server.
 * @param config - resolved Streamable HTTP configuration with OAuth.
 * @param changed - called after each change of the owner's attempt view.
 * @returns the owner; its caller retires and disposes it.
 */
authorization(config: StreamableHttpConfig & { oauth: McpOAuthConfig }, changed: () => void): McpOAuthAuthorization
```

Source: [`packages/mcp/mcp-client/src/host.ts`](../../packages/mcp/mcp-client/src/host.ts)

<a id="ctxmcpmanager--mcpservermanager"></a>

### `ctx.mcpManager` — `McpServerManager`

The manager service. Reconciliation and `restart` serialize instance replacement. Probes run independently and are cancelled before replacement or disposal waits for their cleanup.

```ts cordis-catalog
/**
 * Read configured and registered servers and retained runtime records without mounting or probing.
 * @returns configured entries in document order, then registered entries, then retained records for removed entries.
 */
list(): McpManagedServerView[]

/**
 * Contribute one server for the calling plugin's lifetime. A registered
 * entry is enabled while registered; its removal awaits the instance's
 * unmount, so plugin disposal withdraws the server's tools before settling.
 * @param name - server key and tool namespace, unique across configured and registered servers.
 * @param entry - transport, endpoint, and budgets, validated like a configured entry.
 * @returns an idempotent disposer that removes the registration.
 * @throws when the name is taken, the entry is invalid, or the manager is disposed.
 */
register(name: string, entry: McpServerRegistration): () => void

/**
 * Stream server views for a management surface: the current list on
 * subscription, then the complete list again after each status or entry change.
 * @param signal - subscription lifetime; aborting ends only this stream.
 * @returns coalesced server lists until the subscriber or the manager stops.
 */
@Remote({ mode: 'stream' }) async* watch(signal: AbortSignal): AsyncIterable<McpManagedServerView[]>

/**
 * Rebuild one server from its current entry: dispose the live instance (if
 * any) and mount a fresh one with a fresh reconnect budget. Incomplete
 * cleanup blocks replacement until the Host restarts.
 * @param name - the configured or registered server key.
 * @throws when the manager is disposed, no such entry exists, or cleanup is incomplete.
 */
@Remote async restart(name: string): Promise<void>

/**
 * Probe one server for a management surface; see {@link McpServerManager.probe}.
 * @param name - the configured or registered server key.
 * @param signal - caller cancellation.
 * @returns the stage-classified probe outcome and independent cleanup result.
 */
@Remote('probe') probeFromClient(name: string, signal: AbortSignal): Promise<McpProbeResult>

/**
 * Probe one configured server without touching its live instance: resolve
 * the entry's templates, connect, list tools, close. A disabled entry can be
 * probed — that is how a management surface tests it before enabling.
 * Configuration changes and manager disposal cancel the probe.
 * @param name - the configured or registered server key.
 * @param options - probe budget, listing caps, and abort signal.
 * @returns the stage-classified probe outcome and independent cleanup result.
 * @throws when the manager is disposed, the entry is absent or changing, cleanup is
 * incomplete, options are invalid, or a required credentials provider is missing.
 */
async probe(name: string, options?: McpProbeOptions): Promise<McpProbeResult>

/**
 * Start explicit OAuth authorization, retaining the active grant until a successful commit.
 * @param name - configured or registered OAuth entry, including disabled entries.
 * @returns current attempt progress; absent services, changing entries, or failed cleanup reject.
 */
async startAuthorization(name: string): Promise<McpOAuthAttemptView>

/**
 * Cancel the selected attempt and drain its work; an admitted credential commit completes.
 * @param name - managed entry.
 * @param id - selected attempt; stale or absent attempts are ignored.
 */
async cancelAuthorization(name: string, id: McpOAuthAttemptId): Promise<void>

/**
 * Drain authorization, probes, and connections before deleting the local grant; retain client registration.
 * A configuration change before deletion preserves the grant and rejects.
 * @param name - configured or registered OAuth entry; cleanup failure preserves the grant and blocks replacement.
 */
async signOut(name: string): Promise<void>
```

Source: [`packages/mcp/mcp-manager/src/index.ts`](../../packages/mcp/mcp-manager/src/index.ts)

<a id="ctxmcpresources--mcpresourceruntime"></a>

### `ctx.mcpResources` — `McpResourceRuntime`

Scoped MCP connection status and resource access.

```ts cordis-catalog
/**
 * Register one server's status and expose resource tools for connected providers that support resources.
 * @param server - configured server name, unique in this scope.
 * @param provider - connection-owned resource operations.
 * @returns the effect disposer for this exact registration.
 */
register(server: string, provider: McpResourceProvider): () => void
```

Source: [`packages/mcp/mcp-resources/src/index.ts`](../../packages/mcp/mcp-resources/src/index.ts)

<a id="decrypthub-components-events"></a>

### `decrypthub-components/*` events

<a id="decrypthub-componentsactivated--parallel"></a>

#### `decrypthub-components/activated` — parallel

A verified activation committed; providers prepare idle connections before the operation settles.

```ts cordis-catalog
/** A verified activation committed; providers prepare idle connections before the operation settles.
 * @param id - activated component.
 * @mode parallel
 */
'decrypthub-components/activated'(id: ComponentId): void | Promise<void>
```

Source: [`packages/mcp/decrypthub-components/src/types.ts`](../../packages/mcp/decrypthub-components/src/types.ts)

<a id="mcp-manager-events"></a>

### `mcp-manager/*` events

<a id="mcp-managerstatus--parallel"></a>

#### `mcp-manager/status` — parallel

A managed server's connection status or authorization view changed; read `list()` for the current authorization view. Emitted while the manager is live and either the entry is configured or registered, or a runtime record remains. Removed entries may emit cleanup failures; `watch` and `list()` report removals. Lifecycle operations do not wait for listeners. Synchronous throws and returned promise rejections are logged without skipping other listeners.

```ts cordis-catalog
/**
 * A managed server's connection status or authorization view changed;
 * read `list()` for the current authorization view. Emitted while the
 * manager is live and either the entry is configured or registered, or a
 * runtime record remains. Removed entries may emit cleanup
 * failures; `watch` and `list()` report removals.
 * Lifecycle operations do not wait for listeners. Synchronous throws and
 * returned promise rejections are logged without skipping other listeners.
 * @param name - the configured `servers` key or registered name.
 * @param status - the status now current for that server.
 * @mode parallel
 */
'mcp-manager/status'(name: string, status: McpManagedServerStatus): void | Promise<void>
```

Source: [`packages/mcp/mcp-manager/src/types.ts`](../../packages/mcp/mcp-manager/src/types.ts)
<!-- END GENERATED cordis-surface -->
