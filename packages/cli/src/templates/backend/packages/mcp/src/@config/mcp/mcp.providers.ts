import { MCP_FIELD_SCHEMA_REGISTRY, MCP_MODULE_ENTRIES } from '@app/mcp/domain/index.js';
import { auroraFieldSchemas, auroraMcpModules } from '@config/drizzle/aurora-field-schemas.js';
import { Provider } from '@nestjs/common';

// Composition point of the `mcp` package: the ONLY file that tells it where its two inputs come
// from, so `@app/mcp` never imports another bounded context (HR-PORTS-001). Both are generated
// compositions: the field-schema registry of every aggregate, and the entries of the modules
// flagged `hasMcp: true`.
export const mcpProviderBindings: Provider[] = [
  { provide: MCP_FIELD_SCHEMA_REGISTRY, useValue: auroraFieldSchemas },
  { provide: MCP_MODULE_ENTRIES, useValue: auroraMcpModules },
];
