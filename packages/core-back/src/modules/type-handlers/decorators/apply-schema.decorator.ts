import { applyDecorators } from '@nestjs/common';
import { SanitizeOperation } from '../functions/sanitize-record.function.js';
import { FieldSchema } from '../shared/type-handler.types.js';
import { Format } from './format.decorator.js';
import { Sanitize } from './sanitize.decorator.js';

export interface ApplySchemaOptions {
  schema: FieldSchema[];
  payloadIndex?: number;
  /**
   * Which write operation the decorated handler performs
   * (add-create-only-property-semantics; mandatory since
   * mandatory-schema-decorator-operation). REQUIRED: the array form that
   * used to leave this undefined — and silently resolve to `'create'` — is
   * gone, because that silence is exactly what let a `createOnly` field
   * reach an update handler unrejected. `@Format` does not accept it: the
   * read direction knows no operations.
   */
  operation: SanitizeOperation;
}

/**
 * Applies schema rules on input (sanitize) and output (format).
 * Use for write operations (create, update) that both receive and return data.
 *
 * @example
 * @ApplySchema({ schema: IamTagFieldSchema, operation: 'create' })
 * async main(payload, constraint?, meta?) { }
 *
 * @ApplySchema({ schema: IamTagFieldSchema, payloadIndex: 1, operation: 'update' })
 * async main(otherArg, payload, meta?) { }
 */
export function ApplySchema(options: ApplySchemaOptions): MethodDecorator {
  const { schema, payloadIndex = 0, operation } = options;

  return applyDecorators(Format(schema), Sanitize({ schema, payloadIndex, operation }));
}
