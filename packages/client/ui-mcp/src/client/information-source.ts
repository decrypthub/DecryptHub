/** Authenticated read-only observations for the product information page. */
import { createSnapshotStore } from '@deepseek-ai/dsh-client-store'
import type { ProductInstruction } from '@deepseek-ai/dsh-decrypthub-components/types'
import type { PluginInventorySnapshot } from '@deepseek-ai/dsh-host-plugin-inventory/types'

/** Safe Loader facts, without configuration, diagnostic strings or environment values. */
export interface PluginInformation {
  readonly name: string
  readonly source: string
  readonly body: string
  readonly state: 'disabled' | 'active' | 'pending' | 'loading' | 'failed' | 'unloading' | 'unavailable' | 'conditional'
}

/** Independent load outcomes keep a failed provider from concealing the other. */
export interface InformationState {
  readonly loading: boolean
  readonly instructionsFailed: boolean
  readonly pluginsFailed: boolean
  readonly instructions: readonly ProductInstruction[]
  readonly plugins: readonly PluginInformation[]
}

/** The page has no configuration writer or tool executor. */
export interface InformationOperations {
  /** @returns built-in templates from the current global assembly. */
  instructions(): Promise<ProductInstruction[]>
  /** @returns live Loader entries and declared agent-preset compositions. */
  plugins(): Promise<PluginInventorySnapshot>
}

/** Observe current instructions and Loader facts without retaining a Session. */
export class InformationSource {
  /** Framework-observed information and independent provider outcomes. */
  readonly store = createSnapshotStore<InformationState>({
    loading: true, instructionsFailed: false, pluginsFailed: false, instructions: [], plugins: [],
  })
  private sequence = 0
  private closed = false

  /** @param operations - authenticated read-only Remote capabilities. */
  constructor(private readonly operations: InformationOperations) {}

  /** Refresh both providers and discard any superseded or disposed read.
   * @returns after both independent provider outcomes have settled.
   */
  async load(): Promise<void> {
    if (this.closed) return
    const sequence = ++this.sequence
    this.store.set({ loading: true, instructionsFailed: false, pluginsFailed: false, instructions: [], plugins: [] })
    const [instructions, plugins] = await Promise.allSettled([
      Promise.resolve().then(() => this.operations.instructions()),
      Promise.resolve().then(() => this.operations.plugins()),
    ])
    if (!this.isCurrent(sequence)) return
    this.store.set({
      loading: false,
      instructionsFailed: instructions.status === 'rejected',
      pluginsFailed: plugins.status === 'rejected',
      instructions: instructions.status === 'fulfilled' ? instructions.value : [],
      plugins: plugins.status === 'fulfilled' ? [...plugins.value.entries.map(entry => ({
        name: entry.moduleName,
        source: `Loader / ${entry.entryId}`,
        body: JSON.stringify({ module: entry.moduleName, description: entry.meta?.description ?? null,
          enabled: entry.enabled, phase: entry.fiberPhase }, null, 2),
        state: entry.fiberPhase ?? (entry.enabled ? 'unavailable' : 'disabled'),
      } satisfies PluginInformation)), ...(plugins.value.agentPresets ?? []).flatMap(preset => preset.broken === undefined
        ? preset.rows.map((entry, index) => ({
          name: entry.moduleName,
          source: `Loader / preset:${preset.id} / ${entry.entryId ?? `row:${String(index)}`}`,
          body: JSON.stringify({ module: entry.moduleName, description: entry.meta?.description ?? null, preset: preset.id,
            default: preset.isDefault, enabled: entry.enabled, phase: entry.fiberPhase }, null, 2),
          state: entry.fiberPhase ?? (entry.enabled === false ? 'disabled' : entry.enabled === 'conditional' ? 'conditional' : 'unavailable'),
        } satisfies PluginInformation)) : [{
          name: preset.name ?? preset.id, source: `Loader / preset:${preset.id}`,
          body: JSON.stringify({ preset: preset.id, readable: false }, null, 2), state: 'failed' as const,
        }])] : [],
    })
  }

  private isCurrent(sequence: number): boolean { return !this.closed && sequence === this.sequence }

  /** Clear data from a disconnected Host before its replacement can be observed. */
  reset(): void {
    this.sequence++
    this.store.set({ loading: true, instructionsFailed: false, pluginsFailed: false, instructions: [], plugins: [] })
  }

  /** Prevent a late Remote completion from publishing after plugin disposal. */
  dispose(): void { this.closed = true; this.sequence++ }
}
