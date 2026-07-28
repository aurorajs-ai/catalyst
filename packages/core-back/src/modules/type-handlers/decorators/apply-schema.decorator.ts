import { applyDecorators } from '@nestjs/common';
import { FieldSchema } from '../shared/type-handler.types';
import { Format } from './format.decorator';
import { Sanitize } from './sanitize.decorator';

export interface ApplySchemaOptions {
  schema: FieldSchema[];
  payloadIndex?: number;
}

/**
 * Applies schema rules on input (sanitize) and output (format).
 * Use for write operations (create, update) that both receive and return data.
 *
 * @example
 * @ApplySchema(IamTagFieldSchema)
 * async main(payload, constraint?, meta?) { }
 *
 * @ApplySchema({ schema: IamTagFieldSchema, payloadIndex: 1 })
 * async main(otherArg, payload, meta?) { }
 */
export function ApplySchema(schemaOrOptions: FieldSchema[] | ApplySchemaOptions): MethodDecorator {
  const { schema, payloadIndex } = Array.isArray(schemaOrOptions)
    ? { schema: schemaOrOptions, payloadIndex: 0 }
    : { schema: schemaOrOptions.schema, payloadIndex: schemaOrOptions.payloadIndex ?? 0 };

  return applyDecorators(Format(schema), Sanitize({ schema, payloadIndex }));
}
