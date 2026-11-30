// @vitest-environment jsdom
/** Production registration owns one product entry and removes its entries on disposal. */
import { waitFor } from '@testing-library/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { SlotTestRuntime } from '@deepseek-ai/dsh-client-test-runtime'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import { apply, inject } from '../src/client/index.ts'
import { ProductMainPage } from '../src/client/ProductPage.tsx'
import { SkillsMcpMainPage } from '../src/client/SkillsMcpPage.tsx'

it('registers one independent product panel without duplicate device navigation and reverses registration', async () => {
  const runtime = await SlotTestRuntime.create()
  onTestFinished(() => runtime.dispose())
  const locale = new LocaleRuntime(runtime.ctx)
  locale.setLocale('zh')
  runtime.ctx.provide('locale', locale)
  runtime.slots.installLocale(locale)
  // This fixture only reaches the startSession capability of workspace navigation.
  runtime.ctx.provide('uiWorkspace', { startSession: vi.fn() } as never)
  runtime.remote.provideNamespaces({
    settings: { describe: async () => ({ ok: true, value: { writable: true, hasDocument: true, namespaces: [] } }) },
    credentials: {}, mcpManager: { async *watch() {} },
    decrypthubComponents: { async *watch() {} }, pluginInventory: {}, skills: {},
  })
  await runtime.declare({ main: { kind: 'keyed', scope: 'root' },
    'sidebar.panellist': { kind: 'list', scope: 'root' }, 'settings.section': { kind: 'list', scope: 'root' } })
  const feature = await runtime.mount({ inject: [...inject], apply })
  await waitFor(() => { expect(runtime.slots.entries('sidebar.panellist')).toHaveLength(2) })
  expect(runtime.slots.entries('main').map(entry => [entry.options.key, entry.component])).toEqual([
    ['decrypthub-components', ProductMainPage], ['decrypthub-skills-mcp', SkillsMcpMainPage],
  ])
  expect(runtime.slots.entries('sidebar.panellist').map(entry => ({ id: entry.options.id,
    label: typeof entry.options.label === 'function' ? entry.options.label() : entry.options.label,
  }))).toEqual([
    { id: 'decrypthub-skills-mcp', label: '技能与 MCP' }, { id: 'decrypthub-components', label: 'DecryptHub' },
  ])
  expect(runtime.slots.entries('settings.section').map(entry => entry.options.id)).toEqual(['harness-import', 'skills-mcp'])
  await feature.dispose()
  expect(runtime.slots.entries('main')).toEqual([])
  expect(runtime.slots.entries('sidebar.panellist')).toEqual([])
  expect(runtime.slots.entries('settings.section')).toEqual([])
})
