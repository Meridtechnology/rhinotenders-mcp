import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {
  McpStdioBridge,
  PRODUCTION_MCP_URL,
  SANDBOX_MCP_URL,
  resolveMcpEndpoint,
} from '../src/bridge.mjs'

test('resolveMcpEndpoint selects production and sandbox URLs and blocks untrusted hosts', () => {
  assert.equal(resolveMcpEndpoint({}), PRODUCTION_MCP_URL)
  assert.equal(resolveMcpEndpoint({ RHINOTENDERS_ENV: 'sandbox' }), SANDBOX_MCP_URL)
  assert.equal(
    resolveMcpEndpoint({ RHINOTENDERS_MCP_URL: 'https://mcp.rhinotenders.com/' }),
    'https://mcp.rhinotenders.com/',
  )
  assert.throws(
    () => resolveMcpEndpoint({ RHINOTENDERS_MCP_URL: 'https://evil.example/mcp' }),
    /Refusing untrusted MCP host/,
  )
  assert.equal(
    resolveMcpEndpoint({ RHINOTENDERS_MCP_URL: 'http://127.0.0.1:8080/mcp' }, { allowCustomUrl: true }),
    'http://127.0.0.1:8080/mcp',
  )
})

test('McpStdioBridge forwards JSON-RPC requests, tracks protocol version, handles 202 and maps auth errors safely', async () => {
  const seen = []
  const server = http.createServer((req, res) => {
    let body = ''
    req.on('data', (chunk) => {
      body += chunk
    })
    req.on('end', () => {
      const parsed = JSON.parse(body)
      seen.push({ auth: req.headers.authorization, method: parsed.method, proto: req.headers['mcp-protocol-version'] })

      if (req.headers.authorization !== 'Bearer demo-test-token') {
        res.writeHead(401, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ success: false, message: 'Unauthenticated.' }))
        return
      }

      if (parsed.method === 'notifications/initialized') {
        res.writeHead(202, { 'MCP-Protocol-Version': '2025-06-18' })
        res.end()
        return
      }

      if (parsed.method === 'initialize') {
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'MCP-Protocol-Version': '2025-03-26',
        })
        res.end(JSON.stringify({ jsonrpc: '2.0', id: parsed.id, result: { protocolVersion: '2025-03-26' } }))
        return
      }

      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ jsonrpc: '2.0', id: parsed.id, result: {} }))
    })
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  const endpoint = `http://127.0.0.1:${port}/mcp`

  try {
    const bridge = new McpStdioBridge({ endpoint, token: 'demo-test-token' })

    const initOut = JSON.parse(
      await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} })),
    )
    assert.equal(initOut.result.protocolVersion, '2025-03-26')

    // Notification returns null (silent on stdout) and sends negotiated protocol version
    const notifyOut = await bridge.handleLine(
      JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    )
    assert.equal(notifyOut, null)
    assert.equal(seen[1].proto, '2025-03-26')

    // Subsequent call retains negotiated protocol header even if 202 returned a different default
    const pingOut = JSON.parse(await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'ping' })))
    assert.deepEqual(pingOut.result, {})
    assert.equal(seen[2].proto, '2025-03-26')

    // Malformed JSON -> JSON-RPC -32700
    const parseErr = JSON.parse(await bridge.handleLine('{bad-json'))
    assert.equal(parseErr.error.code, -32700)

    // Auth failure maps cleanly to -32001 and never echoes token
    const badBridge = new McpStdioBridge({ endpoint, token: 'wrong-secret-value' })
    const authOut = await badBridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'ping' }))
    assert.ok(!authOut.includes('wrong-secret-value'))
    const authParsed = JSON.parse(authOut)
    assert.equal(authParsed.error.code, -32001)
    assert.equal(authParsed.error.data.httpStatus, 401)
  } finally {
    server.close()
  }
})
