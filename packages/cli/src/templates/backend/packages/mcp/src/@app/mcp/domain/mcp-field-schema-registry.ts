import type { FieldSchema } from '@aurorajs.dev/core-back';

/** Field schemas by aggregate name: the registry the composition point binds. */
export type McpFieldSchemaRegistry = Record<string, FieldSchema[]>;
