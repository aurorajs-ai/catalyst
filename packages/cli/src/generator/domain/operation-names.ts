/**
 * The ten standard GraphQL operation names a module emits, derived from
 * `boundedContextName`/`moduleName`/`moduleNames` with the SAME `<Bc><Op><Mod(s)>`
 * PascalCase formula `__module_name__.graphql.ts.eta` spells out literally in its
 * `gql` bodies. Extracted so the front-end operation-name collision guard
 * (`validateOperationNameCollision`, `front.handler.ts`) and the template consume
 * ONE derivation and cannot silently diverge (harden-generator-emission-contract,
 * section 3).
 */
import { toPascalCase } from '../utils/string-utils.ts';

export interface StandardOperationNames {
  opCreate: string;
  opDelete: string;
  opDeleteById: string;
  opFind: string;
  opFindById: string;
  opGet: string;
  opInsert: string;
  opPaginate: string;
  opUpdate: string;
  opUpdateById: string;
}

export function getStandardOperationNames(schema: {
  boundedContextName: string;
  moduleName: string;
  moduleNames: string;
}): StandardOperationNames {
  const bcPascal = toPascalCase(schema.boundedContextName);
  const modPascal = toPascalCase(schema.moduleName);
  const modsPascal = toPascalCase(schema.moduleNames);

  return {
    opCreate: `${bcPascal}Create${modPascal}`,
    opDelete: `${bcPascal}Delete${modsPascal}`,
    opDeleteById: `${bcPascal}Delete${modPascal}ById`,
    opFind: `${bcPascal}Find${modPascal}`,
    opFindById: `${bcPascal}Find${modPascal}ById`,
    opGet: `${bcPascal}Get${modsPascal}`,
    opInsert: `${bcPascal}Create${modsPascal}`,
    opPaginate: `${bcPascal}Paginate${modsPascal}`,
    opUpdate: `${bcPascal}Update${modsPascal}`,
    opUpdateById: `${bcPascal}Update${modPascal}ById`,
  };
}
