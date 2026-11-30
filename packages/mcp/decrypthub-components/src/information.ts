/** Read-only projection of built-in global instructions, without runtime contexts or variables. */
import type { PromptAssembly } from '@deepseek-ai/dsh-system-prompt'
import type { ProductInstruction } from './types.ts'

const BUILTIN_SECTIONS = ['harness:identity', 'deployment:persona-prefix', 'deployment:persona-suffix'] as const

/**
 * Select built-in instruction templates from the actual global assembly.
 * User memory, the editable product role, runtime contexts and resolved variables
 * are not part of this view. Agent-scoped overrides require a separate inspection.
 * @param assembly - current global prompt assembly, or an absent prompt service.
 * @returns built-in text and its observed global contribution state.
 */
export function builtinInstructions(assembly: PromptAssembly | undefined): ProductInstruction[] {
  if (assembly === undefined) return []
  return BUILTIN_SECTIONS.map((name) => {
    const section = assembly.sections.find(candidate => candidate.name === name)
    return {
      name, source: `systemPrompt / ${name}`, body: section?.text ?? '',
      state: section === undefined ? 'unavailable' : section.text.trim() === '' ? 'empty' : 'active',
    }
  })
}
