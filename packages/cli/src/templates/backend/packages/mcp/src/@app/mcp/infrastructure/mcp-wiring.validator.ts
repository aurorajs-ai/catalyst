import { Inject, Injectable } from '@nestjs/common';
import {
  MCP_CONFIGURATION,
  MCP_FIELD_SCHEMA_REGISTRY,
  MCP_MODULE_ENTRIES,
  type McpConfiguration,
  type McpFieldSchemaRegistry,
  type McpModuleEntry,
} from '../domain/index.js';

/**
 * Fails the boot when a declared module entry has no field schema in the registry: the two come
 * from the same generation, so a gap is a broken composition, not something to answer around at
 * the first `describe_resource`.
 */
@Injectable()
export class McpWiringValidator {
  constructor(
    @Inject(MCP_CONFIGURATION) configuration: McpConfiguration | undefined,
    @Inject(MCP_MODULE_ENTRIES) entries: McpModuleEntry[],
    @Inject(MCP_FIELD_SCHEMA_REGISTRY) registry: McpFieldSchemaRegistry,
  ) {
    if (!configuration) return;
    for (const entry of entries) {
      if (!registry[entry.aggregateName]) {
        throw new Error(
          `MCP module entry "${entry.id}" names the aggregate ${entry.aggregateName}, which has no field schema in the registry.`,
        );
      }
    }
  }
}
