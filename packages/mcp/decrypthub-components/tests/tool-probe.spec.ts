/** Component probes use the initialized public MCP host and a real stdio handshake. */
import { Context } from '@deepseek-ai/cordis'
import McpManager from '@deepseek-ai/dsh-mcp-manager'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import Tools from '@deepseek-ai/dsh-tools'
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, onTestFinished } from 'vitest'
import { z } from 'zod'
import { probeTools } from '../src/tool-probe.ts'

const server = `
const fs = require('node:fs');
const readline = require('node:readline');
let initialized = false;
readline.createInterface({ input: process.stdin }).on('line', line => {
  const request = JSON.parse(line);
  fs.appendFileSync('probe-events.jsonl', JSON.stringify({
    pid: process.pid, method: request.method, cwd: process.cwd(), value: process.env.PROBE_FIXTURE_VALUE,
  }) + '\\n');
  if (request.method === 'notifications/initialized') { initialized = true; return; }
  if (request.id === undefined) return;
  const response = { jsonrpc: '2.0', id: request.id };
  if (request.method === 'initialize') {
    response.result = { protocolVersion: request.params.protocolVersion, capabilities: { tools: {} },
      serverInfo: { name: 'component-probe-fixture', version: '1.0.0' } };
  } else if (request.method === 'tools/list' && initialized && process.env.PROBE_FIXTURE_MODE !== 'fail') {
    response.result = { tools: [{ name: 'fixture-ping', description: 'Fixture tool',
      inputSchema: { type: 'object', properties: {} } }] };
  } else {
    response.error = { code: -32603, message: 'Fixture listing failure' };
  }
  process.stdout.write(JSON.stringify(response) + '\\n');
});
`

async function hosted() {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'component-probe-')))
  onTestFinished(async () => { await rm(home, { recursive: true, force: true }) })
  const ctx = new Context()
  onTestFinished(async () => { await ctx.fiber.dispose() })
  await ctx.plugin(SystemPrompt)
  await ctx.plugin(Tools)
  await ctx.plugin(McpManager)
  expect(ctx.get('mcpClientHost')).toBeDefined()
  return { ctx, home }
}

it('initializes and lists through the manager-owned host without mounting a server or expanding literals', async () => {
  const { ctx, home } = await hosted()
  const args = ['--input-type=commonjs', '-e', server]
  const env = { PROBE_FIXTURE_VALUE: '${credential:fixture-literal}' }
  expect(await probeTools(ctx, process.execPath, home, args, env)).toEqual(['fixture-ping'])
  const eventSchema = z.object({ pid: z.number(), method: z.string(), cwd: z.string(), value: z.string() })
  const events = (await readFile(join(home, 'probe-events.jsonl'), 'utf8')).trim().split('\n')
    .map(line => eventSchema.parse(JSON.parse(line)))
  const listing = events.findIndex(event => event.method === 'tools/list')
  expect(listing).toBeGreaterThan(0)
  expect(events.slice(0, listing)).toContainEqual(expect.objectContaining({
    pid: events[listing]!.pid, method: 'notifications/initialized',
  }))
  expect(events.every(event => event.cwd === home && event.value === env.PROBE_FIXTURE_VALUE)).toBe(true)
  expect(ctx.tools.get('mcp__component-probe__fixture-ping')).toBeUndefined()
  expect(ctx.mcpManager.list()).toEqual([])
  expect(args).toEqual(['--input-type=commonjs', '-e', server])
  expect(env).toEqual({ PROBE_FIXTURE_VALUE: '${credential:fixture-literal}' })
})

it('returns null for a real listing failure without adding a managed server', async () => {
  const { ctx, home } = await hosted()
  expect(await probeTools(ctx, process.execPath, home, ['--input-type=commonjs', '-e', server], {
    PROBE_FIXTURE_MODE: 'fail',
  })).toBeNull()
  expect(ctx.mcpManager.list()).toEqual([])
  expect(ctx.tools.get('mcp__component-probe__fixture-ping')).toBeUndefined()
})

it('returns null when the server exits before initialization with the default empty environment', async () => {
  const { ctx, home } = await hosted()
  expect(await probeTools(ctx, process.execPath, home, ['-e', 'process.exit(3)'])).toBeNull()
  expect(ctx.mcpManager.list()).toEqual([])
})
