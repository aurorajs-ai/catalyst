/**
 * Modules that exclude `create` (add-excluded-operation-layers). One per
 * frontend detail mode: the dialog list template reads the exclusion at
 * different sites than the view-mode one.
 */

import type { ModuleDefinitionSchema } from '../../src/generator/domain/model.js';

export type ExcludedOperationItem = NonNullable<ModuleDefinitionSchema['excludedOperations']>[number];

function makeSchema(
  moduleName: string,
  detailMode: 'dialog' | 'view',
  excludedOperations: ExcludedOperationItem[],
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamBaselineSample',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
      { maxLength: 36, name: 'code', nullable: true, type: 'varchar' },
      { name: 'isActive', nullable: false, type: 'boolean' },
    ],
    boundedContextName: 'iam',
    excludedOperations,
    front: { detailMode },
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames: `${moduleName}s`,
  };
}

/** The fixtures keyed by the name of their stored baseline directory. */
export function excludedCreateFixtures(
  excludedOperations: ExcludedOperationItem[],
): Record<string, ModuleDefinitionSchema> {
  return {
    'dialog-mode': makeSchema('baseline-dialog', 'dialog', excludedOperations),
    'view-mode': makeSchema('baseline-view', 'view', excludedOperations),
  };
}
