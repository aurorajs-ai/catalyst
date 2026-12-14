/**
 * Permission an account must hold to use the MCP endpoint at all. It is independent of the
 * per-module `<bc>.<module>.get` permissions: an organization may let a user read data on screen
 * and still forbid exporting it to an AI client. Declared in `mcp.seed.ts`.
 */
export const MCP_ACCESS_PERMISSION = 'mcp.access';
