// #region customizations — shared custom-field catalog fetcher (custom-field capture form pilot)
// Cross-BC frontend read of the `tools` admin GraphQL API — no HR-BRIDGES-001
// equivalent on the frontend (that rule governs backend @app/@app imports
// only); reads the SCOPED group-entity/definition/option lists directly, per
// design.md D4 + catalyst-data-layer's fetcher pattern. Extracted from
// `IamTag`'s list component (task 6.11) so the list AND the custom-field
// capture form wiring share ONE fetch pipeline instead of duplicating it —
// each consumer maps the raw `CustomFieldCatalog` into its own shape
// (`CustomFieldDefinitionInput[]` for the list, `CustomFieldCaptureGroup[]`
// for the capture form).
import { inject, Injector, runInInjectionContext } from '@angular/core';
import { queryGet } from '@aurora';
import {
  type ToolsCustomFieldDefinition,
  ToolsCustomFieldDefinitionTypeEnum,
  type ToolsCustomFieldGroupEntity,
  type ToolsCustomFieldOption,
} from '@src/src/app/aurora.types';
import { map, type Observable, of, switchMap } from 'rxjs';
// Deep leaf imports (not the sibling barrels) — avoids a self-referential
// import back through THIS module's own `data-access/index.ts` barrel
// (see reference_barrel_cycle_metatype_crash — the frontend barrel graph
// carries the same class of hazard as the backend NestJS one).
import { CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG } from '../../custom-field-group-entity/data-access/custom-field-group-entity.list-config';
import { CUSTOM_FIELD_OPTION_LIST_CONFIG } from '../../custom-field-option/data-access/custom-field-option.list-config';
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from './custom-field-definition.list-config';

const OPTION_ELIGIBLE_TYPES: ReadonlySet<ToolsCustomFieldDefinitionTypeEnum> = new Set([
  ToolsCustomFieldDefinitionTypeEnum.SELECT,
  ToolsCustomFieldDefinitionTypeEnum.MULTISELECT,
]);

export interface CustomFieldCatalogEntry {
  readonly definition: ToolsCustomFieldDefinition;
  /** Full option catalog for SELECT/MULTISELECT definitions; empty for every other type. */
  readonly options: ReadonlyArray<ToolsCustomFieldOption>;
}

export interface CustomFieldCatalog {
  /** The `custom_field_group` ids associated to the queried `entityType` (`custom_field_group_entity`). */
  readonly groupIds: ReadonlyArray<string>;
  readonly entries: ReadonlyArray<CustomFieldCatalogEntry>;
}

/**
 * Resolves the full custom-field catalog for a consuming entity: which
 * groups are associated to it (`custom_field_group_entity` scoped by
 * `entityType`), that group set's definitions, and — for SELECT/MULTISELECT
 * definitions only — their option catalogs. Three sequential queries,
 * skipping the later ones when there is nothing to fetch (no groups → no
 * definitions; no option-eligible definitions → no options).
 *
 * Each `queryGet` call runs wrapped in `runInInjectionContext` against an
 * `Injector` captured at the call site (a valid injection context) — the
 * LATER calls happen inside `switchMap` projectors, which execute
 * asynchronously once the Apollo response for the FIRST query resolves,
 * detached from whatever injection context was active when this function
 * was originally invoked. `queryGet` calls `inject(Apollo)` internally on
 * every invocation, so skipping the wrapper would throw NG0203 the moment a
 * consuming entity actually has associated groups (the common case).
 */
export function fetchCustomFieldCatalog(entityType: string): Observable<CustomFieldCatalog> {
  const injector = inject(Injector);
  const run = <T>(factory: () => Observable<T>): Observable<T> =>
    runInInjectionContext(injector, factory);

  return run(() =>
    queryGet<ToolsCustomFieldGroupEntity>(
      CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG.queryGet,
      CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG.getKey,
      CUSTOM_FIELD_GROUP_ENTITY_LIST_CONFIG.fields,
      { query: { where: { entityType: { eq: entityType } } } },
    ),
  ).pipe(
    switchMap((groupEntities) => {
      const groupIds = [...new Set(groupEntities.map((entity) => entity.groupId))];
      if (groupIds.length === 0) return of<CustomFieldCatalog>({ groupIds, entries: [] });

      return run(() =>
        queryGet<ToolsCustomFieldDefinition>(
          CUSTOM_FIELD_DEFINITION_LIST_CONFIG.queryGet,
          CUSTOM_FIELD_DEFINITION_LIST_CONFIG.getKey,
          CUSTOM_FIELD_DEFINITION_LIST_CONFIG.fields,
          // `constraint.relations.group` (fix for code-review finding #7) — the GraphQL field
          // selection in `fields` (`group { ... }`) does NOT by itself trigger eager-loading
          // (project gotcha: GraphQL field selection ≠ Sequelize/Drizzle `include`); without this,
          // `definition.group` resolves to `null` and the capture form's section header falls
          // back to the raw `groupId` UUID instead of the group's translated label.
          {
            query: { where: { groupId: { in: groupIds } } },
            constraint: { relations: { group: true } },
          },
        ),
      ).pipe(
        switchMap((definitions) => {
          const optionEligibleIds = definitions
            .filter((definition) => OPTION_ELIGIBLE_TYPES.has(definition.type))
            .map((definition) => definition.id);

          if (optionEligibleIds.length === 0) {
            return of<CustomFieldCatalog>({
              groupIds,
              entries: definitions.map((definition) => ({ definition, options: [] })),
            });
          }

          return run(() =>
            queryGet<ToolsCustomFieldOption>(
              CUSTOM_FIELD_OPTION_LIST_CONFIG.queryGet,
              CUSTOM_FIELD_OPTION_LIST_CONFIG.getKey,
              CUSTOM_FIELD_OPTION_LIST_CONFIG.fields,
              { query: { where: { definitionId: { in: optionEligibleIds } } } },
            ),
          ).pipe(
            map((options) => {
              const optionsByDefinition = new Map<string, ToolsCustomFieldOption[]>();
              for (const option of options) {
                const list = optionsByDefinition.get(option.definitionId) ?? [];
                list.push(option);
                optionsByDefinition.set(option.definitionId, list);
              }
              return {
                groupIds,
                entries: definitions.map((definition) => ({
                  definition,
                  options: optionsByDefinition.get(definition.id) ?? [],
                })),
              };
            }),
          );
        }),
      );
    }),
  );
}
// #endregion
