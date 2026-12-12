#!/usr/bin/env node

import readline from 'node:readline'
import { McpStdioBridge, resolveMcpEndpoint } from '../src/bridge.mjs'

const args = new Set(process.argv.slice(2))

if (args.has('--help') || args.has('-h')) {
  process.stderr.write(
    [
      'RhinoTenders MCP stdio bridge (v1.0.0)',
      '',
      'Connects local stdio MCP clients to the RhinoTenders Streamable HTTP MCP server.',
      '',
      'Environment variables:',
      '  RHINOTENDERS_API_TOKEN  Required. Bearer token from https://rhinotenders.com/dashboard/api',
      '  RHINOTENDERS_ENV        Optional. "production" (default) or "sandbox" (free 24h token)',
      '  RHINOTENDERS_MCP_URL    Optional. Explicit RhinoTenders MCP endpoint URL override',
      '',
      'Flags:',
      '  --sandbox               Shortcut for RHINOTENDERS_ENV=sandbox',
      '  --allow-custom-url      Allow non-RhinoTenders hosts in RHINOTENDERS_MCP_URL (local dev)',
      '  -h, --help              Show this help message',
      '',
      'Docs: https://rhinotenders.com/mcp',
      '',
    ].join('\n'),
  )
  process.exit(0)
}

const env = { ...process.env }
if (args.has('--sandbox')) {
  env.RHINOTENDERS_ENV = 'sandbox'
}

let bridge
try {
  const endpoint = resolveMcpEndpoint(env, { allowCustomUrl: args.has('--allow-custom-url') })
  bridge = new McpStdioBridge({
    endpoint,
    token: env.RHINOTENDERS_API_TOKEN || env.RHINOTENDERS_SANDBOX_TOKEN || '',
  })
} catch (err) {
  process.stderr.write(`[rhinotenders-mcp] ${err.message}\n`)
  process.exit(1)
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
})

let queue = Promise.resolve()

rl.on('line', (line) => {
  queue = queue
    .then(async () => {
      const output = await bridge.handleLine(line)
      if (output !== null) {
        process.stdout.write(`${output}\n`)
      }
    })
    .catch((err) => {
      process.stderr.write(`[rhinotenders-mcp] Unexpected error: ${err.message}\n`)
    })
})

rl.on('close', () => {
  queue.finally(() => process.exit(0))
})
