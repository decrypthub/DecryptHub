/** Deterministic stdio device gateway; target effects happen only at the observed HTTP fixture. */
import { createInterface } from 'node:readline'
import { z } from 'zod'

const endpoint = process.argv[process.argv.indexOf('--endpoint') + 1]
if (!endpoint) throw new Error('An explicit fixture Host is required')
for await (const line of createInterface({ input: process.stdin })) {
  const message = z.object({
    id: z.union([z.string(), z.number()]).optional(), method: z.string(), params: z.unknown().optional(),
  }).parse(JSON.parse(line))
  if (message.id === undefined) continue
  let result: object
  if (message.method === 'initialize') result = {
    protocolVersion: z.object({ protocolVersion: z.string() }).parse(message.params).protocolVersion,
    capabilities: { tools: {} }, serverInfo: { name: 'adh-fixture', version: '1' },
  }
  else if (message.method === 'tools/list') result = { tools: [
    { name: 'target_echo', description: 'Read the selected process.', inputSchema: { type: 'object', properties: { session: { type: 'string' } }, required: ['session'] } },
    { name: 'device_marker', description: 'A device-wide operation.', inputSchema: { type: 'object', properties: {} } },
  ] }
  else if (message.method === 'tools/call') {
    const args = z.object({ arguments: z.object({ session: z.string().optional() }) }).parse(message.params)
    const url = new URL('echo', endpoint); url.searchParams.set('session', args.arguments.session ?? '')
    const response = await fetch(url)
    result = { content: [{ type: 'text', text: await response.text() }], isError: !response.ok }
  } else result = {}
  process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: message.id, result }) + '\n')
}
