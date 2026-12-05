/** Product integrations consume validation and connection observations through the existing Host service. */
import { Context } from '@deepseek-ai/cordis'
import { expect, it, onTestFinished } from 'vitest'
import { McpClientHost } from '../src/index.ts'
import { registerStatusCell } from '../src/status.ts'

function hosted() {
  const ctx = new Context()
  onTestFinished(async () => { await ctx.fiber.dispose() })
  return { ctx, host: new McpClientHost(ctx) }
}

it('validates names and credential templates without mounting a connection', () => {
  const { host } = hosted()
  expect(host.isValidServerName('custom_server-1')).toBe(true)
  expect(host.isValidServerName('invalid/server')).toBe(false)
  expect(() => { host.validateTemplate('Bearer ${credential:custom_token}', 'headers.Authorization') }).not.toThrow()
  expect(() => { host.validateTemplate('${environment:custom_token}', 'headers.Authorization') }).toThrow('headers.Authorization')
})

it('observes only the requested client and its currently available caller', () => {
  const { ctx, host } = hosted()
  expect(host.connectionStatusOf(ctx.fiber)).toBeUndefined()
  expect(host.connectionToolCallerOf(ctx.fiber)).toBeUndefined()
  const status = registerStatusCell(ctx.fiber, () => {})
  expect(host.connectionStatusOf(ctx.fiber)).toBe(status)
  expect(host.connectionToolCallerOf(ctx.fiber)).toBeUndefined()
  const call: NonNullable<typeof status.callTool> = async () => ({ content: [] })
  status.callTool = call
  expect(host.connectionToolCallerOf(ctx.fiber)).toBe(call)
})
