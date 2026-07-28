import { TypeHandler } from './type-handler.types';
/**
 * Direct mapping: Aurora YAML type → TypeHandler.
 * To add a new type, just add a line here.
 *
 * `manyToMany` and `relationship` (aurora-2.0.json `type` enum) are
 * deliberately ABSENT: aurora-catalyst-cli never emits either as a literal
 * field-schema `type` string — both are resolved at generation time into a
 * `{ type: 'relation', cardinality, target }` entry (see
 * property-mappers.ts::makeScalarEntry and the relationship-handling
 * branches around it). `isFieldSchemaRelation` intercepts `type: 'relation'`
 * before this map is ever consulted, so no handler is needed — or possible —
 * for those two YAML-level type names.
 */
export declare const typeHandlers: Record<string, TypeHandler>;
//# sourceMappingURL=type-handler.mapper.d.ts.map