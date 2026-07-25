// #region customizations — shared custom-field catalog fetcher (custom-field capture form pilot)
// Cross-BC frontend read of the `tools` admin GraphQL API — no HR-BRIDGES-001
// equivalent on the frontend (that rule governs backend @app/@app imports
// only). remodel-custom-field-group-association (design.md D2): resolves
// groups via array-contains on `custom_field_group.entity_types` instead of
// a lookup on the retired `custom_field_group_entity` pivot, then their
// definitions/options, per catalyst-data-layer's fetcher pattern. Extracted
// from `IamTag`'s list component (task 6.11) so the list AND the
// custom-field capture form wiring share ONE fetch pipeline instead of
// duplicating it — each consumer maps the raw `CustomFieldCatalog` into its
// own shape (`CustomFieldDefinitionInput[]` for the list,
// `CustomFieldCaptureGroup[]` for the capture form).
import { inject, Injector, runInInjectionContext } from '@angular/core';
import { queryGet } from '@aurora';
import {
  type ToolsCustomFieldDefinition,
  ToolsCustomFieldDefinitionTypeEnum,
  type ToolsCustomFieldOption,
} from '@src/src/app/aurora.types';
import { map, type Observable, of, switchMap } from 'rxjs';
// Sibling barrels (HR-BARRELS-001): verified neither custom-field-group's nor
// custom-field-option's data-access barrel imports back from
// custom-field-definition (no cycle), so this crosses through their public
// index rather than reaching into the leaf list-config file.
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from '../../custom-field-group/data-access';
import { CUSTOM_FIELD_OPTION_LIST_CONFIG } from '../../custom-field-option/data-access';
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
  /** The `custom_field_group` ids whose `entityTypes` contains the queried `entityType` (array-contains, design.md D2). */
  readonly groupIds: ReadonlyArray<string>;
  readonly entries: ReadonlyArray<CustomFieldCatalogEntry>;
}

/**
 * Resolves the full custom-field catalog for a consuming entity: which
 * groups are associated to it (`custom_field_group.entityTypes` array-contains
 * `entityType` — design.md D2, remodel-custom-field-group-association), that
 * group set's definitions, and — for SELECT/MULTISELECT definitions only —
 * their option catalogs. Three sequential queries, skipping the later ones
 * when there is nothing to fetch (no groups → no definitions; no
 * option-eligible definitions → no options).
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
    queryGet(
      CUSTOM_FIELD_GROUP_LIST_CONFIG.queryGet,
      CUSTOM_FIELD_GROUP_LIST_CONFIG.getKey,
      { query: { where: { entityTypes: { contains: entityType } } } },
    ),
  ).pipe(
    switchMap((rawGroups) => {
      // static-graphql-documents follow-up: typescript-operations types nullable array
      // elements as `T | null` — filter narrows back to the non-null element type, same
      // real-world guarantee the old loosely-typed fetcher already assumed.
      const groups = rawGroups.filter(
        (group): group is NonNullable<typeof group> => group != null,
      );
      const groupIds = groups.map((group) => group.id);
      if (groupIds.length === 0) return of<CustomFieldCatalog>({ groupIds, entries: [] });

      return run(() =>
        queryGet(
          CUSTOM_FIELD_DEFINITION_LIST_CONFIG.queryGet,
          CUSTOM_FIELD_DEFINITION_LIST_CONFIG.getKey,
          // `constraint.relations.group` (fix for code-review finding #7) — the GraphQL
          // fragment's `group { ... }` sub-selection does NOT by itself trigger eager-loading
          // (project gotcha: GraphQL field selection ≠ Sequelize/Drizzle `include`); without this,
          // `definition.group` resolves to `null` and the capture form's section header falls
          // back to the raw `groupId` UUID instead of the group's translated label.
          {
            query: { where: { groupId: { in: groupIds } } },
            constraint: { relations: { group: true } },
          },
        ),
      ).pipe(
        switchMap((rawDefinitions) => {
          const definitions = rawDefinitions.filter(
            (definition): definition is ToolsCustomFieldDefinition => definition != null,
          );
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
            queryGet(
              CUSTOM_FIELD_OPTION_LIST_CONFIG.queryGet,
              CUSTOM_FIELD_OPTION_LIST_CONFIG.getKey,
              { query: { where: { definitionId: { in: optionEligibleIds } } } },
            ),
          ).pipe(
            map((rawOptions) => {
              const options = rawOptions.filter(
                (option): option is ToolsCustomFieldOption => option != null,
              );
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
