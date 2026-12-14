import { MCP_FIELD_SCHEMA_REGISTRY, MCP_MODULE_ENTRIES } from '@app/mcp/domain/index.js';
import { auroraFieldSchemas, auroraMcpModules } from '@config/drizzle/aurora-field-schemas.js';
import type { ValueProvider } from '@nestjs/common';
import { mcpProviderBindings } from './mcp.providers.js';

const valueOf = (token: symbol): unknown =>
  (
    mcpProviderBindings.find(
      (binding) => (binding as ValueProvider).provide === token,
    ) as ValueProvider
  )?.useValue;

describe('mcpProviderBindings', () => {
  it('binds the field-schema registry to the generated composition', () => {
    expect(valueOf(MCP_FIELD_SCHEMA_REGISTRY)).toBe(auroraFieldSchemas);
  });

  it('binds the module entries to the generated composition', () => {
    expect(valueOf(MCP_MODULE_ENTRIES)).toBe(auroraMcpModules);
  });
});
