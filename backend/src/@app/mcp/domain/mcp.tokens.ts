/** Field-schema registry, bound in `@config/mcp/`. */
export const MCP_FIELD_SCHEMA_REGISTRY = Symbol('MCP_FIELD_SCHEMA_REGISTRY');
/** `McpModuleEntry[]`, bound in `@config/mcp/`. */
export const MCP_MODULE_ENTRIES = Symbol('MCP_MODULE_ENTRIES');
/** `McpConfiguration | undefined`, resolved from the environment at boot. */
export const MCP_CONFIGURATION = Symbol('MCP_CONFIGURATION');
export const MCP_GRAPHQL_CLIENT = Symbol('MCP_GRAPHQL_CLIENT');
