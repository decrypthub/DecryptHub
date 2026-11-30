/** Small process-boundary fixture for the official CLI's status and IDH identity output. */
import { argv, stdout } from 'node:process'

const args = argv.slice(2)
const operation = args[0]
const endpoint = args[args.indexOf('--endpoint') + 1]
if (!operation || !endpoint || !args.includes('--json')) throw new Error('Expected a scoped JSON request')
const metadata = args[0] === 'call' && args[1] === 'capabilities'
const snapshot = args[0] === 'call' && args[1] === 'capture_controls'
if (args[0] !== 'status' && !metadata && !snapshot && !(args[0] === 'call' && args.at(-1) === 'get_capabilities' && args.includes('--no-saved'))) {
  throw new Error('Unexpected device operation')
}
const response = await fetch(new URL(metadata ? 'capabilities' : snapshot ? 'snapshot' : operation, endpoint))
if (!response.ok) throw new Error('Fixture target unavailable')
stdout.write(await response.text())
