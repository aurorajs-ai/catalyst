import type { FieldSchema } from '@aurorajs.dev/core-back';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { McpFieldSchemaRegistry, McpGraphqlClient, McpModuleEntry } from '../domain/index.js';

export const MCP_DEFAULT_LIMIT = 25;
export const MCP_MAX_LIMIT = 100;

type FieldSchemaRelation = Extract<FieldSchema, { type: 'relation' }>;

// `FieldSchemaScalar.type` is a plain string, so `type === 'relation'` alone does not narrow.
const isFieldSchemaRelation = (field: FieldSchema): field is FieldSchemaRelation =>
  field.type === 'relation';

/** Property types that never leave the server through the MCP tools. */
const OMITTED_TYPES = new Set(['password', 'encrypted']);

export interface McpServerDeps {
  entries: McpModuleEntry[];
  registry: McpFieldSchemaRegistry;
  graphql: McpGraphqlClient;
  /** `dPermissions.all` of the authenticated account. */
  permissions: string[];
  /** The caller's `Authorization` header, forwarded to this backend's GraphQL endpoint only. */
  authorization: string;
}

type ToolResult = { content: Array<{ type: 'text'; text: string }>; isError?: boolean };

const ok = (value: unknown): ToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
});
const fail = (message: string): ToolResult => ({
  content: [{ type: 'text', text: message }],
  isError: true,
});

/**
 * One server per request (stateless transport): the tools close over the caller's permissions and
 * token, so nothing identifies the caller after the request ends.
 */
export function createMcpServer(deps: McpServerDeps): McpServer {
  const server = new McpServer({ name: 'aurora', version: '1.0.0' });
  const readOnly = { readOnlyHint: true };

  // An unreadable module and an unknown one are the same case, with the same answer.
  const readableEntry = (id: string): McpModuleEntry | undefined =>
    deps.entries.find((entry) => entry.id === id && deps.permissions.includes(entry.permission));
  const unknownModule = (id: string): ToolResult =>
    fail(`Unknown module "${id}". Call list_resources to see the modules you can read.`);

  server.registerTool(
    'list_resources',
    {
      title: 'List readable resources',
      description: 'Lists the modules you can read, with their identifier and description.',
      annotations: readOnly,
    },
    () =>
      ok(
        deps.entries
          .filter((entry) => deps.permissions.includes(entry.permission))
          .map((entry) => ({ id: entry.id, description: entry.description.trim() })),
      ),
  );

  server.registerTool(
    'describe_resource',
    {
      title: 'Describe a resource',
      description:
        'Describes a module: its properties (type, nullability, enum options, description) and its relations.',
      inputSchema: { module: z.string().describe('Module identifier, `<bc>/<module>`.') },
      annotations: readOnly,
    },
    ({ module }) => {
      const entry = readableEntry(module);
      if (!entry) return unknownModule(module);

      const fields = deps.registry[entry.aggregateName];
      if (!fields) throw new Error(`No field schema is registered for ${entry.aggregateName}.`);

      const properties = fields.flatMap((field) =>
        isFieldSchemaRelation(field) || OMITTED_TYPES.has(field.type)
          ? []
          : [
              {
                name: field.name,
                type: field.type,
                nullable: field.nullable ?? false,
                ...(field.enumOptions ? { enumOptions: field.enumOptions } : {}),
                ...(field.description ? { description: field.description.trim() } : {}),
              },
            ],
      );

      const relations = fields.filter(isFieldSchemaRelation).map((relation) => {
        // The registry holds the target's array under its aggregate name: resolve by reference.
        const target = relation.target();
        const targetAggregate = Object.keys(deps.registry).find(
          (aggregate) => deps.registry[aggregate] === target,
        );
        return {
          name: relation.name,
          cardinality: relation.cardinality,
          targetAggregate: targetAggregate ?? null,
          // Same readability rule as `readableEntry`: an unreadable module must look undeclared.
          targetModule:
            deps.entries.find(
              (candidate) =>
                candidate.aggregateName === targetAggregate &&
                deps.permissions.includes(candidate.permission),
            )?.id ?? null,
        };
      });

      return ok({ id: entry.id, description: entry.description.trim(), properties, relations });
    },
  );

  server.registerTool(
    'query_resource',
    {
      title: 'Query a resource',
      description:
        'Reads rows of a module with the Aurora Query DSL. `where` filters (for example {"type": {"eq": "USER"}}), `order` sorts ([{"field": "email", "dir": "asc"}]). Returns total, count and rows.',
      inputSchema: {
        module: z.string().describe('Module identifier, `<bc>/<module>`.'),
        where: z.record(z.string(), z.unknown()).optional().describe('Query DSL `where` block.'),
        order: z
          .array(z.object({ field: z.string(), dir: z.enum(['asc', 'desc']) }))
          .optional()
          .describe('Query DSL `order` clauses.'),
        limit: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe(`Max rows, default ${MCP_DEFAULT_LIMIT}, at most ${MCP_MAX_LIMIT}.`),
      },
      annotations: readOnly,
    },
    async ({ module, where, order, limit }) => {
      const entry = readableEntry(module);
      if (!entry) return unknownModule(module);

      const effectiveLimit = limit ?? MCP_DEFAULT_LIMIT;
      if (effectiveLimit > MCP_MAX_LIMIT) {
        return fail(`limit ${effectiveLimit} exceeds the maximum of ${MCP_MAX_LIMIT}.`);
      }

      const query = {
        ...(where ? { where } : {}),
        ...(order ? { order } : {}),
        limit: effectiveLimit,
      };

      let result;
      try {
        result = await deps.graphql.execute({
          query: `query McpQueryResource($query: QueryStatementInput) { ${entry.paginateOperation}(query: $query) { total count rows } }`,
          variables: { query },
          authorization: deps.authorization,
        });
      } catch {
        return fail('The query could not be executed.');
      }

      if (result.errors?.length)
        return fail(result.errors.map((error) => error.message).join('\n'));
      const page = result.data?.[entry.paginateOperation];
      if (!page) return fail('The query returned no result.');
      return ok(page);
    },
  );

  return server;
}
