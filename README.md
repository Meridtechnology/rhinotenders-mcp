# RhinoTenders MCP Server

[![Official Docs](https://img.shields.io/badge/Docs-rhinotenders.com%2Fmcp-6d28d9)](https://rhinotenders.com/mcp)
[![Official MCP Registry](https://img.shields.io/badge/MCP%20Registry-com.rhinotenders%2Fmcp-10b981)](https://registry.modelcontextprotocol.io/v0.1/servers/com.rhinotenders%2Fmcp/versions/latest)
[![npm](https://img.shields.io/npm/v/rhinotenders-mcp)](https://www.npmjs.com/package/rhinotenders-mcp)
[![Protocol](https://img.shields.io/badge/MCP-Streamable%20HTTP%202025--06--18-059669)](https://modelcontextprotocol.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

[![RhinoTenders Procurement Intelligence MCP connector](https://glama.ai/mcp/connectors/com.rhinotenders/mcp/badges/score.svg)](https://glama.ai/mcp/connectors/com.rhinotenders/mcp)
[![mcptry](https://mcptry.com/badge/com.rhinotenders/mcp)](https://mcptry.com/servers/com.rhinotenders/mcp)

Official **Model Context Protocol (MCP)** server for **[RhinoTenders](https://rhinotenders.com/mcp)**, the AI procurement intelligence and B2B KYB platform for Algeria (BOMOP, BAOSEM, public tenders, online consultations, and CNRC/SCF company intelligence, built by SARL Merid Technology).

Connect **Claude Code**, **Cursor**, **VS Code Copilot**, **OpenAI Codex**, **Antigravity**, or **Claude Desktop** directly to **12 read-only MCP tools**, **2 resources**, and **3 domain prompts** over stateless **Streamable HTTP** (zero local installation required) or via the official npm `stdio` bridge (`npx -y rhinotenders-mcp`).

- **Official MCP Setup & Documentation (11 languages):** https://rhinotenders.com/mcp (English: https://rhinotenders.com/en/mcp)
- **Official MCP Registry Listing (`com.rhinotenders/mcp`):** https://registry.modelcontextprotocol.io/v0.1/servers/com.rhinotenders%2Fmcp/versions/latest
- **Official npm Package (`rhinotenders-mcp`):** https://www.npmjs.com/package/rhinotenders-mcp
- **Glama MCP Connector & Inspector:** https://glama.ai/mcp/connectors/com.rhinotenders/mcp
- **mcptry Verified Server Listing & Live Status:** https://mcptry.com/servers/com.rhinotenders/mcp
- **REST & MCP Developer Reference:** https://rhinotenders.com/developers
- **LLM Plain-Text Reference (`llms-full.txt`):** https://rhinotenders.com/developers/llms-full.txt
- **Free 24-Hour Sandbox Token (self-serve):** https://rhinotenders.com/dashboard/api

---

## Hosted Streamable HTTP Endpoints

| Environment | Endpoint | Token | Rate Limit |
| --- | --- | --- | --- |
| **Sandbox (Free 24h)** | `POST https://api.rhinotenders.com/api/v1/sandbox/mcp` | `api-sandbox` (self-serve, no paid plan needed) | 10 req/min, 250/day |
| **Production** | `POST https://api.rhinotenders.com/api/v1/mcp` | `api-client` (`tenders:read` + optional `companies:kyb`) | 15 req/min, up to 2,500/day |

Supported MCP protocol versions: `2025-06-18`, `2025-03-26`, `2024-11-05`.

---

## Quick Start (1-Click Client Setup)

Generate a free 24-hour Sandbox token (or Production Data API token) at **https://rhinotenders.com/dashboard/api**, then add the server to your client:

### Claude Code
```bash
# Free 24h Sandbox
claude mcp add --transport http rhinotenders-sandbox \
  https://api.rhinotenders.com/api/v1/sandbox/mcp \
  --header "Authorization: Bearer <YOUR_SANDBOX_TOKEN>"

# Production
claude mcp add --transport http rhinotenders \
  https://api.rhinotenders.com/api/v1/mcp \
  --header "Authorization: Bearer <YOUR_API_TOKEN>"
```

### Cursor (`.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "rhinotenders": {
      "url": "https://api.rhinotenders.com/api/v1/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_API_TOKEN>"
      }
    }
  }
}
```

### VS Code Copilot (`.vscode/mcp.json`)
```json
{
  "servers": {
    "rhinotenders": {
      "type": "http",
      "url": "https://api.rhinotenders.com/api/v1/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_API_TOKEN>"
      }
    }
  }
}
```

### OpenAI Codex (`~/.codex/config.toml`)
```toml
[mcp_servers.rhinotenders]
url = "https://api.rhinotenders.com/api/v1/mcp"
bearer_token_env_var = "RHINOTENDERS_API_TOKEN"
```

### Antigravity (`mcp_config.json`)
```json
{
  "mcpServers": {
    "rhinotenders": {
      "serverUrl": "https://api.rhinotenders.com/api/v1/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_API_TOKEN>"
      }
    }
  }
}
```

### Claude Desktop (`claude_desktop_config.json`)
```json
{
  "mcpServers": {
    "rhinotenders": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://api.rhinotenders.com/api/v1/mcp",
        "--header",
        "Authorization: Bearer <YOUR_API_TOKEN>"
      ]
    }
  }
}
```

### Optional Local `stdio` Bridge (Zero Dependencies, Node 20+)
For stdio-only MCP clients, run the official npm package directly with `npx` (zero installation required):
```bash
RHINOTENDERS_ENV=sandbox RHINOTENDERS_API_TOKEN="<YOUR_SANDBOX_TOKEN>" npx -y rhinotenders-mcp
```

Or run directly from a local clone:
```bash
git clone https://github.com/Meridtechnology/rhinotenders-mcp.git
cd rhinotenders-mcp
RHINOTENDERS_ENV=sandbox RHINOTENDERS_API_TOKEN="<YOUR_SANDBOX_TOKEN>" node bin/rhinotenders-mcp.mjs
```

---

## Available MCP Tools (12 Read-Only Tools)

| Tool | Scope | Detail Quota | Description |
| --- | --- | --- | --- |
| `search_tenders` | `tenders:read` | 0 credits | Search Algerian and international tenders and consultations by keyword, activity sector, wilaya, contracting authority, status, and dates. |
| `get_tender_detail` | `tenders:read` | 1 credit / distinct tender (prod) | Retrieve clean plain-text description (bounded at 16 KB), lots, awards, bidding document pickup details, and remaining quota. |
| `get_catalog_filters` | `tenders:read` | 0 credits | Fetch official activity sectors, wilayas, countries, notice statuses, and tender types. |
| `search_organizations` | `tenders:read` | 0 credits | Search public and private contracting authorities (excluding protected anonymous consultations). |
| `get_account_status` | `tenders:read` | 0 credits | Check active environment (`production` or `sandbox`), granted scopes, and remaining daily views. |
| `search_companies` | `companies:kyb` | 0 credits | Search verified Algerian companies by name, NRC, NIF, wilaya code, NAE code, minimum SCF health grade (`A+` to `D`), agreements, and risk alerts. |
| `get_company_kyb` | `companies:kyb` | 0 credits | Fetch CNRC legal identity, NAE activities, sector benchmarks, and corporate-only contacts (redacted in Sandbox). |
| `get_company_financial_health` | `companies:kyb` | 0 credits | Compute SCF financial solidity grade (`A+` to `D`), key ratios, recommended contract capacity in DZD, and risk alerts. |
| `get_market_intelligence_overview` | `tenders:read` | 0 credits | Macro public procurement award intelligence (awarded lots volume, active competitors, median budgets, execution delays, fruitless rate). |
| `search_market_competitors` | `tenders:read` | 0 credits | Discover top winning suppliers and competitive positioning across public procurement awards. |
| `search_public_buyers` | `tenders:read` | 0 credits | Analyze public contracting authorities by award volume, budget medians, and competitive openness. |
| `get_market_benchmarks` | `tenders:read` | 0 credits | Price and execution-delay benchmarks by sector, country, and wilaya across public contract awards. |

### Resources & Prompts
- **Resources:** `rhinotenders://catalog/filters` (`application/json`), `rhinotenders://docs/agent-guide` (`text/markdown`)
- **Prompts:** `find_opportunities`, `analyze_tender_go_nogo`, `audit_supplier_kyb` (`companies:kyb`)

---

## Security, Privacy & Law 18-07 Compliance

- **100% Read-Only:** No destructive tools, no automated submissions, no account mutations.
- **Strict Token Confinement:** Data API and Sandbox tokens are confined exclusively to `/api/v1/data/*`, `/api/v1/sandbox/*`, and `/api/v1/mcp` endpoints.
- **Algerian Law 18-07:** KYB tools expose corporate legal identity only (zero personal emails or personal mobile numbers), and all contacts are redacted in Sandbox.
- **Anonymous Consultations:** Buyer identity on anonymous consultations is strictly masked and excluded from organization search.
- **DNS Rebinding & Payload Controls:** Strict `Origin` allowlist validation (`403` on untrusted origins), `256 KB` payload cap, `Cache-Control: private, no-store`, and `X-Robots-Tag: noindex, nofollow`.

---

## License

MIT License. See [LICENSE](./LICENSE).
