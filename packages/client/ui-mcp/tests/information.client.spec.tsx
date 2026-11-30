// @vitest-environment jsdom
import { fireEvent, waitFor, within } from '@testing-library/react'
import { expect, it, onTestFinished, vi } from 'vitest'
import { SlotTestRuntime } from '@deepseek-ai/dsh-client-test-runtime'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { PluginInventorySnapshot, PluginEntryId } from '@deepseek-ai/dsh-host-plugin-inventory/types'
import { ProductPage } from '../src/client/ProductPage.tsx'
import { InformationSource } from '../src/client/information-source.ts'
import { ComponentsSource, type ComponentsState } from '../src/client/components-source.ts'
import { McpSource } from '../src/client/source.ts'
import { en, zh } from '../src/client/locales.ts'
import type {} from '../src/client/index.ts'

const inventory = (): PluginInventorySnapshot => ({ entries: [
  { entryId: 'fixture/active' as PluginEntryId, moduleName: 'fixture-active-plugin', enabled: true, fiberPhase: 'active' },
  { entryId: 'fixture/disabled' as PluginEntryId, moduleName: 'fixture-disabled-plugin', enabled: false, fiberPhase: null },
  { entryId: 'fixture/failed' as PluginEntryId, moduleName: 'fixture-failed-plugin', enabled: true, fiberPhase: 'failed', diagnostic: 'API_KEY=fixture-secret-never-display' },
] })
const instructions = () => [{ name: 'deployment:persona-prefix', source: 'systemPrompt / deployment:persona-prefix', body: 'Built-in fixture instructions {{model}}', state: 'active' as const }]

async function page(information: InformationSource) {
  const runtime = await SlotTestRuntime.create()
  onTestFinished(() => runtime.dispose())
  const locale = new LocaleRuntime(runtime.ctx)
  locale.setLocale('zh')
  runtime.ctx.provide('locale', locale)
  runtime.slots.installLocale(locale)
  locale.register('settings.mcp', { en, zh })
  await runtime.declare({ 'settings.section': { kind: 'list', scope: 'root' } })
  const value: NonNullable<ComponentsState['value']> = {
    components: (['wdh', 'adh', 'idh'] as const).map(id => ({ id, installed: null, localCommand: null, localVersion: null,
      previousVersion: null, latestVersion: null, catalogError: null, localError: null, operation: null })),
    wdhTools: null, wdh: [], browser: { state: 'missing', version: null },
    configuration: { revision: 1, writable: true, wdh: { enabled: false, browser: 'system' },
      adh: { enabled: false, command: 'adh', args: [], endpoint: '', devices: [] },
      idh: { enabled: false, command: 'idh', args: [], endpoint: '', devices: [] } },
  }
  const components = createSnapshotStore<ComponentsState>({ value, busy: false, failed: false, connectionFailed: false, connections: [] })
  const write = vi.fn(async () => { throw new Error('read-only fixture must not write') })
  const mcp = new McpSource({ describe: async () => ({ writable: false, hasDocument: true, namespaces: [] }),
    write, credential: write, async *watch() {}, restart: write, probe: write })
  const source = new ComponentsSource({ async *watch() {}, async *connections() {}, snapshot: async () => value,
    checkUpdates: async () => {}, install: write, cancel: write, rollback: write, uninstall: write,
    configure: write, reconnect: write, inspectBrowser: async () => {}, inspectTargets: async () => {},
    installBrowser: write, measureTools: async () => null })
  onTestFinished(() => { source.dispose(); mcp.dispose(); information.dispose() })
  const loadInformation = () => information.load()
  runtime.slots.register({ name: 'settings.section', id: 'product-fixture', label: () => 'DecryptHub', locale: 'settings.mcp',
    inject: () => ({ hooks: { components, mcp: mcp.store, information: information.store }, source, mcp, loadInformation }),
  }, ProductPage)
  const slot = runtime.renderSlot('settings.section', { close: vi.fn() })
  return { ...slot, write }
}

it('opens the independent product list and reaches read-only bodies, sources and observed states', async () => {
  const source = new InformationSource({ instructions: async () => instructions(), plugins: async () => inventory() })
  const { view, write } = await page(source)
  expect(view.getByRole('heading', { name: 'DecryptHub' })).toBeTruthy()
  expect(view.getByText('产品扩展')).toBeTruthy()
  for (const id of ['WDH', 'ADH', 'IDH']) expect(view.getByText(id)).toBeTruthy()
  fireEvent.click(view.getByRole('button', { name: '内置说明与插件环境' }))
  const viewer = within(view.getByTestId('product-information'))
  expect(await viewer.findByText('Built-in fixture instructions {{model}}')).toBeTruthy()
  expect(viewer.getByText('来源：systemPrompt / deployment:persona-prefix')).toBeTruthy()
  expect(viewer.getByText('来源：Loader / fixture/active')).toBeTruthy()
  expect(viewer.getByText('生效状态：已贡献到全局说明，对话可能覆盖')).toBeTruthy()
  expect(viewer.getByText('生效状态：当前 Host 已生效')).toBeTruthy()
  expect(viewer.getByText('生效状态：已停用')).toBeTruthy()
  expect(viewer.getByText('生效状态：加载失败')).toBeTruthy()
  expect(viewer.getByText(/"module": "fixture-active-plugin"/)).toBeTruthy()
  expect([...view.getByTestId('product-information').querySelectorAll('article')].map(article => ({
    name: article.querySelector('h3')?.textContent,
    facts: [...article.querySelectorAll('p')].map(element => element.textContent),
    body: article.querySelector('pre')?.textContent,
  }))).toMatchInlineSnapshot(`
    [
      {
        "body": "Built-in fixture instructions {{model}}",
        "facts": [
          "来源：systemPrompt / deployment:persona-prefix",
          "生效状态：已贡献到全局说明，对话可能覆盖",
        ],
        "name": "deployment:persona-prefix",
      },
      {
        "body": "{
      "module": "fixture-active-plugin",
      "description": null,
      "enabled": true,
      "phase": "active"
    }",
        "facts": [
          "来源：Loader / fixture/active",
          "生效状态：当前 Host 已生效",
        ],
        "name": "fixture-active-plugin",
      },
      {
        "body": "{
      "module": "fixture-disabled-plugin",
      "description": null,
      "enabled": false,
      "phase": null
    }",
        "facts": [
          "来源：Loader / fixture/disabled",
          "生效状态：已停用",
        ],
        "name": "fixture-disabled-plugin",
      },
      {
        "body": "{
      "module": "fixture-failed-plugin",
      "description": null,
      "enabled": true,
      "phase": "failed"
    }",
        "facts": [
          "来源：Loader / fixture/failed",
          "生效状态：加载失败",
        ],
        "name": "fixture-failed-plugin",
      },
    ]
  `)
  expect(viewer.queryByRole('textbox')).toBeNull()
  expect(viewer.queryByRole('switch')).toBeNull()
  expect(viewer.queryByRole('button', { name: /保存|添加|编辑|删除|连接/ })).toBeNull()
  expect(view.getByTestId('product-information').textContent).not.toContain('fixture-secret-never-display')
  expect(view.getByTestId('product-information').querySelector('[contenteditable], input, textarea, select')).toBeNull()
  expect(write).not.toHaveBeenCalled()
  fireEvent.click(view.getByRole('button', { name: '返回 DecryptHub' }))
  expect(view.getByText('WDH')).toBeTruthy()
  expect(view.queryByTestId('product-information')).toBeNull()
})

it('shows a loading outcome, independent failures and honest empty data without leaking errors', async () => {
  let rejectRead: (error: Error) => void = () => {}
  const request = new Promise<ReturnType<typeof instructions>>((_resolve, reject) => { rejectRead = reject })
  const load = vi.fn(() => request)
  const source = new InformationSource({ instructions: load, plugins: async () => ({ entries: [] }) })
  const { view } = await page(source)
  fireEvent.click(view.getByRole('button', { name: '内置说明与插件环境' }))
  expect(view.getByRole('status')).toBeTruthy()
  rejectRead(new Error('TOKEN=fixture-error-never-display'))
  expect(await view.findByRole('alert')).toBeTruthy()
  expect(view.getByText('当前 Host 未提供可查看的信息。')).toBeTruthy()
  expect(view.getByTestId('product-information').textContent).not.toContain('fixture-error-never-display')
  load.mockImplementation(async () => [])
  fireEvent.click(view.getByRole('button', { name: '刷新信息' }))
  await waitFor(() => { expect(view.queryByRole('alert')).toBeNull() })
  expect(view.getAllByText('当前 Host 未提供可查看的信息。')).toHaveLength(2)
})

it('discards superseded reads, clears disconnected data and contains both provider failures', async () => {
  let finish: (value: ReturnType<typeof instructions>) => void = () => {}
  const pending = new Promise<ReturnType<typeof instructions>>((resolve) => { finish = resolve })
  const reads = vi.fn(() => pending)
  const source = new InformationSource({ instructions: reads, plugins: async () => { throw new Error('private diagnostic') } })
  const first = source.load()
  await Promise.resolve()
  reads.mockImplementation(async () => [])
  await source.load()
  finish(instructions())
  await first
  expect(source.store.getSnapshot()).toMatchObject({ loading: false, pluginsFailed: true, instructions: [] })
  source.reset()
  expect(source.store.getSnapshot()).toMatchObject({ loading: true, instructions: [], plugins: [] })
  const final = source.load()
  source.dispose()
  await final
  expect(source.store.getSnapshot().loading).toBe(true)
  await source.load()
  expect(reads).toHaveBeenCalledTimes(3)
})

it('keeps empty templates, literal text and unmounted or broken preset states distinct', async () => {
  const body = '<script>literal, not executable</script> ' + '很长的说明正文'.repeat(40)
  const source = new InformationSource({
    instructions: async () => [
      { ...instructions()[0]!, body },
      { name: 'empty-template', source: 'systemPrompt / empty-template', body: '', state: 'empty' },
      { name: 'missing-template', source: 'systemPrompt / missing-template', body: '', state: 'unavailable' },
    ],
    plugins: async () => ({ entries: [{ ...inventory().entries[0]!, meta: { description: 'Actual module description', error: 'private metadata failure' } }],
      agentPresets: [
        { id: 'conditional-preset', isDefault: true, rows: [
          { entryId: 'conditional', moduleName: 'conditional-plugin', enabled: 'conditional', fiberPhase: null, condition: 'private condition' },
          { entryId: 'stopped', moduleName: 'stopped-plugin', enabled: true, fiberPhase: null, meta: { description: 'Preset module description' } },
          { entryId: null, moduleName: 'disabled-plugin', enabled: false, fiberPhase: null },
          { entryId: 'unloading', moduleName: 'unloading-plugin', enabled: false, fiberPhase: 'unloading' },
        ] },
        { id: 'broken-preset', name: 'Broken preset', isDefault: false, broken: 'TOKEN=private-broken-message', rows: [] },
      ],
    }),
  })
  const { view, write } = await page(source)
  fireEvent.click(view.getByRole('button', { name: '内置说明与插件环境' }))
  await waitFor(() => { expect(view.getByTestId('product-information').textContent).toContain(body) })
  expect(view.getByTestId('product-information').querySelector('script')).toBeNull()
  expect(view.getAllByText('没有说明正文')).toHaveLength(2)
  expect(view.getByText('生效状态：正文为空，未贡献说明')).toBeTruthy()
  expect(view.getByText('生效状态：有条件启用，尚未观测到生效实例')).toBeTruthy()
  expect(view.getByText('生效状态：加载失败')).toBeTruthy()
  expect(view.getByText('生效状态：正在卸载')).toBeTruthy()
  expect(view.getByTestId('product-information').textContent).toContain('Actual module description')
  expect(view.getByTestId('product-information').textContent).not.toMatch(/private metadata|private condition|private-broken/)
  expect(write).not.toHaveBeenCalled()
})

it('contains synchronous read failures without leaving the viewer loading', async () => {
  const source = new InformationSource({ instructions: () => { throw new Error('private synchronous failure') }, plugins: async () => inventory() })
  await source.load()
  expect(source.store.getSnapshot()).toMatchObject({ loading: false, instructionsFailed: true, pluginsFailed: false })
  expect(source.store.getSnapshot().plugins[0]?.state).toBe('active')
  source.dispose()
})
