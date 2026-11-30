/** Built-in viewing uses real global prompt contributions and excludes private model inputs. */
import { Context } from '@deepseek-ai/cordis'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import { expect, it, onTestFinished } from 'vitest'
import { builtinInstructions } from '../src/information.ts'

it('reads live built-in templates without interpolated secrets, memory, roles or runtime context', async () => {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  await ctx.plugin(SystemPrompt, { personaPrefix: 'Actual configured instructions {{model}}', personaSuffix: '' })
  ctx.systemPrompt.variable('model', () => 'fixture-secret-model-value')
  ctx.systemPrompt.section({ name: 'product-memory', order: 10, text: 'fixture-private-memory' })
  ctx.systemPrompt.section({ name: 'product-persona', order: 20, text: 'fixture-private-role' })
  ctx.systemPrompt.context({ name: 'fixture-runtime', order: 1, text: 'TOKEN=fixture-private-environment' })
  const rows = builtinInstructions(await ctx.systemPrompt.assemble())
  expect(rows).toMatchObject([
    { name: 'harness:identity', state: 'active', source: 'systemPrompt / harness:identity' },
    { name: 'deployment:persona-prefix', body: 'Actual configured instructions {{model}}', state: 'active' },
    { name: 'deployment:persona-suffix', body: '', state: 'empty' },
  ])
  expect(JSON.stringify(rows)).not.toMatch(/fixture-secret|fixture-private/)
})

it('reports an absent provider or suppressed built-in as absent rather than active', async () => {
  expect(builtinInstructions(undefined)).toEqual([])
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  await ctx.plugin(SystemPrompt, { includeHarnessIdentity: false })
  expect(builtinInstructions(await ctx.systemPrompt.assemble())[0]).toMatchObject({ state: 'unavailable', body: '' })
})
