/** Product MCP composition; the upstream client owns transports and tool execution. @module */
import type { Context, Fiber } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import type { Agent } from '@deepseek-ai/dsh-agent'
import type {} from '@deepseek-ai/dsh-app-boot'
import * as McpClient from '@deepseek-ai/dsh-mcp-client'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type {} from '@deepseek-ai/dsh-tools'
import type {} from '@deepseek-ai/dsh-working-directory'
import type {} from '@deepseek-ai/dsh-decrypthub-components'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type { Volatile } from '@deepseek-ai/cosmokit'
import { createHash } from 'node:crypto'
import { isAbsolute, join } from 'node:path'
import { mcpAddTool } from './custom-mcp.ts'

/** Configurable executable for an independently installed device integration. */
interface DeviceServer {
  /** Start only after an explicit deployment choice. */
  enabled: boolean
  /** Installed CLI executable; no shell expansion is performed. */
  command: string
  /** Arguments passed directly to the installed CLI. */
  args: string[]
  /** Optional device daemon address, distinct from the local MCP transport. */
  endpoint: string
}

/** Deployment paths and optional device servers; credentials stay in their owning CLIs. */
export interface IntegrationConfig {
  /** Installed browser component and per-Agent profile storage. */
  wdh: {
    /** Prepare one client per loaded Agent when WDH is installed. */
    enabled: boolean
    /** Absolute entry path in an installed WDH component. */
    entry: string
    /** Absolute storage root for isolated Agent browser profiles. */
    dataDirectory: string
    /** System browser by default; Cloak requires a separately installed kernel. */
    browser: 'system' | 'cloak'
  }
  /** Optional Android CLI; configuration never installs or roots a device. */
  adh: DeviceServer
  /** Optional iOS CLI; credentials remain owned by that CLI. */
  idh: DeviceServer
  /** Budget for initial MCP negotiation and tool discovery. */
  startupTimeoutMs: number
  /** Budget for confirming transport and process cleanup. */
  closeTimeoutMs: number
  /** Maximum duration of an individual MCP tool call. */
  toolCallTimeoutMs: number
}



const deviceServer = (command: string): z<Partial<DeviceServer>, DeviceServer> => z.object({
  enabled: z.boolean().default(false),
  command: z.string().default(command),
  args: z.array(String).default(['mcp']),
  endpoint: z.string().default(''),
  devices: z.array(String).default([]),
})

/** Product composition schema; no device server starts until explicitly enabled. */
export const Config = z.object({
  wdh: z.object({
    enabled: z.boolean().default(false),
    entry: z.string().default(''),
    dataDirectory: z.string().default(''),
    browser: z.union(['system', 'cloak']).default('system'),
  }),
  adh: deviceServer('adh'),
  idh: deviceServer('idh'),
  startupTimeoutMs: z.number().min(1).default(10_000),
  closeTimeoutMs: z.number().min(1).default(5_000),
  toolCallTimeoutMs: z.number().min(1).default(60_000),
}).default({}).volatile()

/** Live product connection configuration. */
export type Config = Volatile<IntegrationConfig>

/** Product plugin identity. */
export const name = 'decrypthub-integrations'
/** Existing services own MCP lifecycle, dispatch policy and working directories. */
export const inject = ['agents', 'tools', 'workingDirectory', 'mcpManager', 'mcpClientHost']

interface Binding { cwd: string; entry: string; handle: Fiber; unobserve?: () => void }

/**
 * Mount one WDH client per Agent and optional device clients in the upstream manager.
 * Directory changes retire the old client before replacement; a final dispatch guard
 * refuses calls admitted against an older directory. Unconfirmed cleanup blocks replacement.
 * @param ctx - product plugin context; unloading it drains its child clients.
 * @param config - validated deployment settings.
 */
export async function apply(ctx: Context, config: Config): Promise<void> {
  ctx.inject(['profileContext', 'settings', 'userQuestions'], (scope) => {
    if (scope.profileContext.name === 'desktop') {
      scope.effect(() => scope.tools.register(mcpAddTool(scope)), 'decrypthub: add custom MCP from chat')
    }
  })
  ctx.effect(() => ctx.tools.register(defineTool({
    name: 'decrypthub_status',
    description: 'Read the current chat’s selected mobile App and verify that its original process is still online. For ADH, pass the returned target.id as session to App tools on the configured Host; writes retain ADH control and version checks. If the selected process is stale, ask the user to select it again. If the chat has no target, report WDH availability and configured Android/iOS services and Apps. This tool only reads status.',
    parameters: {},
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] },
    execute: async (_args, exec) => {
      const components = ctx.get('decrypthubComponents')
      if (components === undefined) throw new Error('Official component management is unavailable')
      if (exec.agent !== undefined && components.hasChatTarget(exec.agent.id)) {
        const target = await components.chatTarget(exec.agent.id, exec.signal)
        return JSON.stringify({ target, scope: 'chat', access: target?.component === 'adh' ? 'selected-app-tools' : 'status-only' }, null, 2)
      }
      const statuses = await Promise.all((['wdh', 'adh', 'idh'] as const).map(id => components.inspectTargets(id, exec.signal)))
      const selected = config.get()
      const mcp = ctx.mcpManager.list().filter(server => server.name === 'adh' || server.name === 'idh')
        .map(server => ({ component: server.name, status: server.status }))
      return JSON.stringify({ components: statuses, mcp,
        configuredEndpoints: { adh: selected.adh.endpoint, idh: selected.idh.endpoint } }, null, 2)
    },
  })), 'decrypthub: read-only integration status')
  ctx.on('tools/pre-execute', async (exec, next) => {
    if (exec.name.startsWith('mcp__adh__') && exec.agent !== undefined) {
      const components = ctx.get('decrypthubComponents')
      if (components?.hasChatTarget(exec.agent.id)) {
        try {
          const target = await components.chatTarget(exec.agent.id, exec.signal)
          if (target?.component !== 'adh' || target.state !== 'bound') return { kind: 'deny',
            reason: 'The selected Android process is no longer verified. Refresh its status and select the App again.',
            info: { name: 'ChatTargetScopeError', code: 'CHAT_TARGET_UNAVAILABLE' } }
        }
        catch (error) {
          ctx.logger.error('Unable to verify the selected Android process', error)
          return { kind: 'deny', reason: 'The selected Android process is unavailable. Refresh its status before calling ADH.',
            info: { name: 'ChatTargetScopeError', code: 'CHAT_TARGET_UNAVAILABLE' } }
        }
      }
    }
    return next()
  })
  ctx.tools.guard((exec) => {
    const server = typeof exec.arguments === 'object' && exec.arguments !== null && 'server' in exec.arguments
      ? exec.arguments.server : undefined
    const resourceCall = ['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'].includes(exec.name)
      && (server === 'adh' || server === 'idh' || server === undefined)
    if (!/^mcp__(adh|idh)__/.test(exec.name) && !resourceCall) return undefined
    if (exec.agent === undefined) return undefined
    try {
      if (!ctx.get('decrypthubComponents')?.hasChatTarget(exec.agent.id)) return undefined
    } catch (error) {
      ctx.logger.error('Unable to verify the device scope for this chat', error)
      return { reason: 'The chat device scope is unavailable. Check its target before using device tools.',
        info: { name: 'ChatTargetScopeError', code: 'CHAT_TARGET_UNAVAILABLE' } }
    }
    if (exec.name.startsWith('mcp__adh__')) {
      const target = ctx.get('decrypthubComponents')?.chatTargetScope(exec.agent.id, config.get().adh.endpoint)
      const args = exec.arguments
      const rawName = exec.name.slice('mcp__adh__'.length)
      const properties = ctx.tools.get(exec.name, exec.agent)?.parameters.properties
      const declaresSession = typeof properties === 'object' && properties !== null && 'session' in properties
      const scoped = typeof args === 'object' && args !== null && !Array.isArray(args)
        && 'session' in args && args.session === target?.id
        && (!('package' in args) || args.package === target?.appId)
      // These management operations can ignore an incidental session field.
      const global = ['unpack_package', 'hook_plans'].includes(rawName)
        || rawName === 'capture_controls' && typeof args === 'object' && args !== null && 'action' in args && args.action === 'save'
        || rawName === 'trace_session' && typeof args === 'object' && args !== null && 'action' in args && args.action === 'drop'
        || rawName === 'root_watch' && typeof args === 'object' && args !== null && 'action' in args && ['prepare', 'stop'].includes(String(args.action))
      const operationSnapshot = rawName !== 'operations'
        || typeof args === 'object' && args !== null && 'action' in args && args.action === 'snapshot'
          && !['resource', 'tool', 'arguments', 'id', 'taskId'].some(key => key in args)
      if (target?.component === 'adh' && target.state === 'bound' && declaresSession && scoped && !global && operationSnapshot) return undefined
    }
    return {
      reason: 'Use decrypthub_status to verify the selected App. ADH target tools require its exact session and configured Host; device-wide management and other targets are not allowed from this chat.',
      info: { name: 'ChatTargetScopeError', code: 'CHAT_TARGET_STATUS_ONLY' },
    }
  })
  const settings = ctx.get('settings')
  if (settings !== undefined) ctx.effect(() => settings.configure({ auto: false }, ctx.fiber))
  let child: Fiber | undefined
  let previous = ''
  let stopped = false
  let tail: Promise<void> = Promise.resolve()
  const reconcile = async (): Promise<void> => {
    if (stopped) return
    const next = config.get()
    const key = JSON.stringify(next)
    if (key === previous) return
    await child?.dispose()
    if (isStopped()) return
    const plain: IntegrationConfig = { ...next, adh: { ...next.adh, args: [...next.adh.args] },
      idh: { ...next.idh, args: [...next.idh.args] } }
    try {
      child = ctx.plugin(mountIntegration, plain)
      await child.await()
      previous = key
    } catch (error) {
      // Keep the settings namespace alive so Official components stays configurable.
      child = undefined
      ctx.logger.error(error)
    }
  }
  const isStopped = (): boolean => stopped
  ctx.on('loader/volatile-update', () => {
    tail = tail.then(reconcile, reconcile)
    void tail.catch((error: unknown) => { ctx.logger.error(error) })
  })
  ctx.effect(() => async () => { stopped = true; await tail.catch(() => undefined); await child?.dispose() })
  await reconcile()
}

async function mountIntegration(ctx: Context, config: IntegrationConfig): Promise<void> {
  const { wdh } = config
  const devices = new Map<'adh' | 'idh', () => Promise<void>>()
  for (const serverName of ['adh', 'idh'] as const) {
    const server = config[serverName]
    if (!server.enabled) continue
    const components = ctx.get('decrypthubComponents')
    const connect = async (): Promise<void> => {
      const runtime = components === undefined ? { command: server.command,
        args: [...server.args, ...(server.endpoint ? ['--endpoint', server.endpoint] : [])], env: {} }
        : await components.runtime(serverName, server.command, server.args, server.endpoint)
      await devices.get(serverName)?.()
      const dispose = ctx.effect(() => ctx.mcpManager.register(serverName, {
        transport: 'stdio', ...runtime,
        startupTimeoutMs: config.startupTimeoutMs, closeTimeoutMs: config.closeTimeoutMs,
        toolCallTimeoutMs: config.toolCallTimeoutMs,
      }))
      devices.set(serverName, async () => { await dispose() })
    }
    await connect()
    if (components !== undefined) ctx.effect(() => components.registerReconnect(serverName, connect))
  }
  if (!wdh.enabled) return

  const components = ctx.get('decrypthubComponents')
  let dataDirectory = wdh.dataDirectory
  if (!isAbsolute(dataDirectory)) {
    const home = process.env.DSH_HOME
    if (typeof home === 'string' && isAbsolute(home)) dataDirectory = join(home, 'wdh')
  }
  if (!isAbsolute(dataDirectory)) {
    ctx.logger.warn('DecryptHub WDH: configure an absolute dataDirectory before connecting.')
    return
  }

  const bindings = new Map<Agent, Binding>()
  const operations = new Map<Agent, Promise<void>>()
  let stopped = false

  const retire = async (binding: Binding): Promise<void> => {
    await binding.handle.dispose()
    const closure = ctx.mcpClientHost.connectionStatusOf(binding.handle)?.closure()
    if (closure !== undefined && (!closure.closeConfirmed || closure.cleanupError !== undefined)) {
      throw new Error('DecryptHub WDH: the previous connection did not close cleanly. Restart this application before reconnecting.')
    }
    binding.unobserve?.()
  }

  const bind = async (agent: Agent, reconnect: boolean): Promise<void> => {
    if (stopped) return
    const cwd = ctx.workingDirectory.get(agent.session)
    const liveComponents = ctx.get('decrypthubComponents')
    const nextEntry = liveComponents === undefined ? wdh.entry : await liveComponents.wdhEntry(wdh.entry)
    const previous = bindings.get(agent)
    if (!reconnect && previous?.cwd === cwd && previous.entry === nextEntry) return
    if (previous !== undefined) {
      await retire(previous)
      bindings.delete(agent)
    }
    // oxlint-disable-next-line typescript/no-unnecessary-condition -- Teardown may set stopped while transport closure is awaited.
    if (stopped || !isAbsolute(nextEntry)) return
    const directoryKey = createHash('sha256').update(`${agent.id}\0${cwd}`).digest('hex')
    const handle = agent.ctx.plugin(McpClient, {
      transport: 'stdio', serverName: 'wdh', command: process.execPath,
      args: [nextEntry, 'mcp', '--browser', wdh.browser, '--root', cwd,
        '--data-dir', join(dataDirectory, directoryKey), '--kernel-dir', dataDirectory, '--desktop'],
      env: {}, cwd, startupTimeoutMs: config.startupTimeoutMs,
      closeTimeoutMs: config.closeTimeoutMs, toolCallTimeoutMs: config.toolCallTimeoutMs,
    })
    const binding: Binding = { cwd, entry: nextEntry, handle }
    bindings.set(agent, binding)
    await handle.await()
    const status = ctx.mcpClientHost.connectionStatusOf(handle)
    if (liveComponents !== undefined && status !== undefined) {
      const call = ctx.mcpClientHost.connectionToolCallerOf(handle)
      binding.unobserve = liveComponents.observeWdh(agent.id, cwd, () => status.current(), listener => status.onChange(listener),
        call === undefined ? undefined : async (selection, signal) => {
          const check = (): void => {
            if (stopped || bindings.get(agent) !== binding || ctx.workingDirectory.get(agent.session) !== cwd) {
              throw new Error('The WDH workspace changed. Refresh the capture after reconnection.')
            }
          }
          check()
          const result = await call('wdh_control', selection === null
            ? { action: 'capture-list' }
            : { action: 'capture-detail', args: { id: selection.id, generation: selection.generation } }, signal)
          check()
          return result
        })
    }
  }

  const queueBind = (agent: Agent, reconnect = false): Promise<void> => {
    const start = (): Promise<void> => bind(agent, reconnect)
    const operation = (operations.get(agent) ?? Promise.resolve()).then(start, start)
    operations.set(agent, operation)
    return operation.finally(() => { if (operations.get(agent) === operation) operations.delete(agent) })
  }
  const prepare = async (agent: Agent): Promise<void> => {
    try {
      await queueBind(agent)
    } catch (error) {
      ctx.logger.error('Unable to prepare the WDH connection for this chat', error)
    }
  }
  if (components !== undefined) ctx.effect(() => components.registerReconnect('wdh', async () => {
    if (!isAbsolute(await components.wdhEntry(wdh.entry))) throw new Error('Install WDH before reconnecting.')
    await Promise.all(ctx.agents.list().map(agent => queueBind(agent, true)))
  }))

  // Pre-step runs after the model's tool selection. Prepare new connections before a chat can take its first step.
  ctx.on('agent/created', async ({ agent }) => { await prepare(agent); return undefined })
  ctx.on('decrypthub-components/activated', async (id) => {
    if (id !== 'wdh') return
    const candidates = ctx.agents.list().filter(agent => agent.status !== 'running' || !bindings.has(agent))
    await Promise.all(candidates.map(prepare))
  })

  ctx.tools.guard((exec) => {
    const resourceCall = ['list_mcp_resources', 'list_mcp_resource_templates', 'read_mcp_resource'].includes(exec.name)
      && typeof exec.arguments === 'object' && exec.arguments !== null
      && 'server' in exec.arguments && exec.arguments.server === 'wdh'
    if (!exec.name.startsWith('mcp__wdh__') && !resourceCall) return undefined
    const binding = exec.agent === undefined ? undefined : bindings.get(exec.agent)
    if (stopped || exec.agent === undefined || binding === undefined
      || ctx.mcpClientHost.connectionStatusOf(binding.handle)?.current().state !== 'connected'
      || binding.cwd !== ctx.workingDirectory.get(exec.agent.session)) {
      return 'The WDH workspace changed or its connection is unavailable. Retry in the next step after reconnection.'
    }
    return undefined
  })

  ctx.on('agent/pre-step', async ({ agent, signal }, next) => {
    const decision = await next()
    if (decision.kind === 'reject' || stopped) return decision
    signal.throwIfAborted()
    await queueBind(agent)
    signal.throwIfAborted()
    return decision
  })
  // oxlint-disable-next-line typescript/no-misused-promises -- AgentRegistry awaits these lifecycle observers through Cordis parallel().
  ctx.on('agent/disposed', async ({ agent }) => {
    await operations.get(agent)
    const binding = bindings.get(agent)
    if (binding !== undefined) {
      await retire(binding)
      bindings.delete(agent)
    }
  })
  ctx.effect(() => async () => {
    stopped = true
    await Promise.allSettled(operations.values())
    const results = await Promise.allSettled([...bindings.values()].map(retire))
    bindings.clear()
    const failures = results.filter(result => result.status === 'rejected')
    if (failures.length > 0) throw new AggregateError(failures.map(result => new Error(String(result.reason))), 'DecryptHub WDH cleanup failed; restart the application.')
  })
  await Promise.all(ctx.agents.list().filter(agent => agent.status !== 'running').map(prepare))
}
