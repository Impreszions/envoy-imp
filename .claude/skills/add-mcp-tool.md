# Skill: add-mcp-tool

Scaffolds a new MCP tool adapter in the Ambassadors module infrastructure layer.

## Usage

```
add an MCP tool for [tool-name]
```

Example: "add an MCP tool for google-calendar"

## What this skill generates

```
src/modules/ambassadors/infrastructure/mcp/tenant/{tool-name}/
├── {tool-name}.mcp-adapter.ts      ← The MCP client adapter
├── {tool-name}.mcp-adapter.spec.ts ← Tests
└── {tool-name}.config.ts           ← Connection config schema
```

## Template

### mcp-adapter.ts
```typescript
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { MCPToolAdapter } from '../mcp-tool-adapter.interface';
import { {ToolName}Config } from './{tool-name}.config';

/**
 * MCP adapter for {ToolName}.
 * Registered by tenant admins in the configure-ambassador slice.
 * OAuth refresh token stored in Secret Management — never in DB.
 */
export class {ToolName}MCPAdapter implements MCPToolAdapter {
  readonly toolName = '{tool-name}';

  constructor(private readonly config: {ToolName}Config) {}

  async connect(): Promise<Client> {
    // establish MCP client connection
    // refresh OAuth token from Secret Management if expired
    throw new Error('Not implemented');
  }

  async listTools() {
    const client = await this.connect();
    return client.listTools();
  }

  async callTool(name: string, args: Record<string, unknown>) {
    const client = await this.connect();
    return client.callTool({ name, arguments: args });
  }

  async disconnect(): Promise<void> {
    // clean up connection
  }
}
```

### config.ts
```typescript
import { z } from 'zod';

export const {ToolName}ConfigSchema = z.object({
  tenantId: z.string().uuid(),
  deploymentId: z.string().uuid(),
  // add tool-specific OAuth or connection fields:
  // oauthClientId: z.string(),
  // refreshTokenSecretKey: z.string(),  // key in Secret Management, not the token itself
});

export type {ToolName}Config = z.infer<typeof {ToolName}ConfigSchema>;
```

## Rules

1. OAuth tokens are **never** stored in the database or passed as constructor args. Store only the Secret Management key name. Fetch the token from Secret Management at connection time.
2. The adapter implements `MCPToolAdapter` — never bypass the interface.
3. Every new MCP tool must be registered in the `MCPToolRegistry` in the ambassadors module config.
4. Write at least one test: that `listTools()` returns a non-empty array when connected.
5. After generating, add the new adapter to the tool registry in `configure-ambassador` slice.
