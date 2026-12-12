export const PRODUCTION_MCP_URL = 'https://api.rhinotenders.com/api/v1/mcp'
export const SANDBOX_MCP_URL = 'https://api.rhinotenders.com/api/v1/sandbox/mcp'

const ALLOWED_REMOTE_HOSTS = new Set([
  'api.rhinotenders.com',
  'mcp.rhinotenders.com',
  'api.preprod.rhinotenders.com',
  'mcp.preprod.rhinotenders.com',
])

export function resolveMcpEndpoint(env = process.env, { allowCustomUrl = false } = {}) {
  const explicitUrl = (env.RHINOTENDERS_MCP_URL || '').trim()
  if (explicitUrl) {
    let parsed
    try {
      parsed = new URL(explicitUrl)
    } catch {
      throw new Error(`Invalid RHINOTENDERS_MCP_URL: ${explicitUrl}`)
    }
    if (!allowCustomUrl) {
      if (parsed.protocol !== 'https:' || !ALLOWED_REMOTE_HOSTS.has(parsed.hostname)) {
        throw new Error(
          `Refusing untrusted MCP host "${parsed.hostname}". Allowed hosts: ${[...ALLOWED_REMOTE_HOSTS].join(', ')} (pass --allow-custom-url for local development).`,
        )
      }
    }
    return parsed.toString()
  }

  const mode = (env.RHINOTENDERS_ENV || 'production').trim().toLowerCase()
  if (mode === 'sandbox') {
    return SANDBOX_MCP_URL
  }
  return PRODUCTION_MCP_URL
}

export function createJsonRpcError(id, code, message, data = undefined) {
  const error = { code, message }
  if (data !== undefined) {
    error.data = data
  }
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error,
  }
}

export class McpStdioBridge {
  constructor({ endpoint, token, fetchImpl = globalThis.fetch, protocolVersion = '2025-06-18' }) {
    if (!token || !String(token).trim()) {
      throw new Error(
        'Missing RHINOTENDERS_API_TOKEN. Generate a free 24h Sandbox token or Production token at https://rhinotenders.com/dashboard/api.',
      )
    }
    this.endpoint = endpoint
    this.token = String(token).trim()
    this.fetchImpl = fetchImpl
    this.protocolVersion = protocolVersion
  }

  async handleLine(rawLine) {
    const trimmed = String(rawLine || '').trim()
    if (!trimmed) {
      return null
    }

    let message
    try {
      message = JSON.parse(trimmed)
    } catch {
      return JSON.stringify(createJsonRpcError(null, -32700, 'Parse error: invalid JSON on stdin.'))
    }

    if (!message || typeof message !== 'object' || Array.isArray(message)) {
      return JSON.stringify(
        createJsonRpcError(null, -32600, 'Invalid Request: expected a single JSON-RPC 2.0 object.'),
      )
    }

    const hasId = Object.prototype.hasOwnProperty.call(message, 'id')
    const requestId = hasId ? message.id : null

    let response
    try {
      response = await this.fetchImpl(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'MCP-Protocol-Version': this.protocolVersion,
          'User-Agent': 'rhinotenders-mcp-bridge/1.0.0',
        },
        body: JSON.stringify(message),
      })
    } catch (err) {
      if (!hasId) return null
      return JSON.stringify(
        createJsonRpcError(requestId, -32000, `Network error contacting RhinoTenders MCP: ${err.message}`),
      )
    }

    const negotiatedHeader = response.headers?.get?.('mcp-protocol-version')
    if (message.method === 'initialize' && negotiatedHeader) {
      this.protocolVersion = negotiatedHeader
    }

    // 202 Accepted for JSON-RPC notifications (no response expected on stdout)
    if (response.status === 202 || !hasId) {
      return null
    }

    const bodyText = await response.text()
    if (response.ok) {
      const clean = bodyText.trim()
      if (message.method === 'initialize' && clean) {
        try {
          const parsedInit = JSON.parse(clean)
          if (typeof parsedInit?.result?.protocolVersion === 'string' && parsedInit.result.protocolVersion) {
            this.protocolVersion = parsedInit.result.protocolVersion
          }
        } catch {
          // Keep header-negotiated protocol version if body is non-JSON
        }
      }
      return clean || null
    }

    let parsedError = null
    try {
      parsedError = JSON.parse(bodyText)
    } catch {
      parsedError = null
    }

    // Forward upstream JSON-RPC error envelopes unchanged
    if (parsedError && parsedError.jsonrpc === '2.0' && parsedError.error) {
      return JSON.stringify(parsedError)
    }

    const upstreamMessage =
      parsedError?.message || `HTTP ${response.status} returned by RhinoTenders MCP endpoint.`
    const code = response.status === 401 || response.status === 403 ? -32001 : -32000

    return JSON.stringify(
      createJsonRpcError(requestId, code, upstreamMessage, {
        httpStatus: response.status,
        code: parsedError?.code ?? null,
      }),
    )
  }
}
