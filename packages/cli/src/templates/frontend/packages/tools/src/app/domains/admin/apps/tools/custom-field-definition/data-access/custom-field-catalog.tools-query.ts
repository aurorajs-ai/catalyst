// #region customizations — the CustomFieldCatalogService tools query, behind a dynamic-import
// boundary (complete-custom-fields-capability, task 3.5 follow-up: perf fix). Reached ONLY via
// `custom-field-catalog.adapter.ts`'s `fetch()` (`import(...)`), never via a static `import`
// specifier — HR-BARRELS-004's own case 10 exempts a dynamic-import target from the barrel-FORM
// rule for exactly this reason: a static import here would make this module (and everything it
// pulls in — the tools GraphQL configs, `resolveI18nValue`, `TranslocoService`) part of whatever
// chunk reaches `aurora.provider.ts`, which is the application's EAGER entry (loaded at
// bootstrap, before any route). Keeping this behind `import()` is what lets `custom-field-catalog
// .adapter.ts` — the class actually bound with `useClass` — stay a few bytes.
//
// This alone was NOT enough, though: even with this module behind `import()`, statically
// importing `CustomFieldCatalogService` in `aurora.provider.ts`/`custom-field-catalog.adapter.ts`
// through the `custom-field-capture-form` folder's `index.ts` barrel STILL pulled in the
// ~150 KB `CustomFieldCaptureForm` Angular component it co-exports (esbuild cannot tree-shake a
// co-exported component out of a barrel — its `ɵcmp` definition is a non-pure call). The second,
// equally necessary fix is importing the service through the file-level tsconfig alias
// `@aurora/components/custom-field-capture-form/custom-field-catalog.service` in both of those
// files, bypassing that barrel entirely. Measured: with only the dynamic-import fix, ~150 KB
// still leaked in; with both fixes, the initial bundle delta vs. no binding at all is ~0.5 KB.
import { inject, type Injector, runInInjectionContext } from '@angular/core';
import type {
  CustomFieldCatalog,
  CustomFieldCatalogDefinition,
  CustomFieldCatalogGroup,
  CustomFieldValueType,
} from '@aurora/components/custom-field-capture-form';
import { resolveI18nValue } from '@aurora/lib';
import { queryGet } from '@aurora/modules/graphql';
import { TranslocoService } from '@jsverse/transloco';
import {
  type ToolsCustomFieldDefinition,
  ToolsCustomFieldDefinitionTypeEnum,
  type ToolsCustomFieldGroup,
  type ToolsGetCustomFieldOptionsQuery,
} from '@src/src/app/aurora.types';
import { map, type Observable, of, switchMap } from 'rxjs';
// Sibling barrels (HR-BARRELS-001/004): verified neither custom-field-group's nor
// custom-field-option's data-access barrel imports back from custom-field-definition (no
// cycle), so this crosses through their public index rather than reaching into the leaf
// list-config file.
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from '../../custom-field-group/data-access';
import { CUSTOM_FIELD_OPTION_LIST_CONFIG } from '../../custom-field-option/data-access';
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from './custom-field-definition.list-config';

// The row the options query returns: it carries only the fields that query selects.
type CustomFieldOptionRow = NonNullable<ToolsGetCustomFieldOptionsQuery['objects'][number]>;

const OPTION_ELIGIBLE_TYPES: ReadonlySet<ToolsCustomFieldDefinitionTypeEnum> = new Set([
  ToolsCustomFieldDefinitionTypeEnum.SELECT,
  ToolsCustomFieldDefinitionTypeEnum.MULTISELECT,
]);

const VALUE_TYPE_BY_ENUM: Record<ToolsCustomFieldDefinitionTypeEnum, CustomFieldValueType> = {
  [ToolsCustomFieldDefinitionTypeEnum.TEXT]: 'text',
  [ToolsCustomFieldDefinitionTypeEnum.NUMBER]: 'number',
  [ToolsCustomFieldDefinitionTypeEnum.DATE]: 'date',
  [ToolsCustomFieldDefinitionTypeEnum.BOOLEAN]: 'boolean',
  [ToolsCustomFieldDefinitionTypeEnum.SELECT]: 'select',
  [ToolsCustomFieldDefinitionTypeEnum.MULTISELECT]: 'multiselect',
  [ToolsCustomFieldDefinitionTypeEnum.ENCRYPTED]: 'encrypted',
};

/**
 * Resolves the full custom-field catalog (groups → definitions → options) for one consuming
 * entity type — the tools-domain query + mapping logic `CustomFieldCatalogToolsAdapter.fetch()`
 * loads via dynamic `import()`. Runs the three GraphQL queries inside `injector`'s context (the
 * adapter's own injector, threaded through by the caller) via `runInInjectionContext`, since this
 * module executes asynchronously, outside whatever injection context was active when `fetch()`
 * was first called.
 *
 * Every label (`group.label`, `definition.label`, `option.label`) is resolved from its
 * `labelI18n` map via the shared `resolveI18nValue` helper (active locale → panel base language
 * → first translated locale → empty string) — the same fallback chain every other embedded-i18n
 * display value in this codebase uses.
 *
 * Does NOT request `constraint: { relations: { group: true } }` on the definitions query (unlike
 * the retired `fetchCustomFieldCatalog` free function this replaces): that constraint only
 * mattered for a caller reading `definition.group` off the raw response, and this function never
 * does — it already holds the full group objects from the FIRST query and groups definitions by
 * `groupId` itself.
 */
export function fetchCustomFieldCatalogFromTools(
  entityType: string,
  injector: Injector,
): Observable<CustomFieldCatalog> {
  const run = <T>(factory: () => Observable<T>): Observable<T> =>
    runInInjectionContext(injector, factory);

  return run(() => queryGetGroups(entityType)).pipe(
    switchMap((rawGroups) => {
      const groups = rawGroups.filter((group) => group != null);
      if (groups.length === 0) return of<CustomFieldCatalog>({ groups: [] });

      const groupIds = groups.map((group) => group.id);
      return run(() => queryGetDefinitions(groupIds)).pipe(
        switchMap((rawDefinitions) => {
          const definitions = rawDefinitions.filter((definition) => definition != null);
          const optionEligibleIds = definitions
            .filter((definition) => OPTION_ELIGIBLE_TYPES.has(definition.type))
            .map((definition) => definition.id);

          if (optionEligibleIds.length === 0) {
            return of(buildCatalog(groups, definitions, [], injector));
          }

          return run(() => queryGetOptions(optionEligibleIds)).pipe(
            map((rawOptions) => {
              const options = rawOptions.filter((option) => option != null);
              return buildCatalog(groups, definitions, options, injector);
            }),
          );
        }),
      );
    }),
  );
}

function queryGetGroups(entityType: string) {
  return queryGet(CUSTOM_FIELD_GROUP_LIST_CONFIG.queryGet, CUSTOM_FIELD_GROUP_LIST_CONFIG.getKey, {
    query: { where: { entityTypes: { contains: entityType } } },
  });
}

function queryGetDefinitions(groupIds: string[]) {
  return queryGet(
    CUSTOM_FIELD_DEFINITION_LIST_CONFIG.queryGet,
    CUSTOM_FIELD_DEFINITION_LIST_CONFIG.getKey,
    { query: { where: { groupId: { in: groupIds } } } },
  );
}

function queryGetOptions(definitionIds: string[]) {
  return queryGet(
    CUSTOM_FIELD_OPTION_LIST_CONFIG.queryGet,
    CUSTOM_FIELD_OPTION_LIST_CONFIG.getKey,
    {
      query: { where: { definitionId: { in: definitionIds } } },
    },
  );
}

function buildCatalog(
  rawGroups: ReadonlyArray<ToolsCustomFieldGroup>,
  rawDefinitions: ReadonlyArray<ToolsCustomFieldDefinition>,
  rawOptions: ReadonlyArray<CustomFieldOptionRow>,
  injector: Injector,
): CustomFieldCatalog {
  const activeLang = runInInjectionContext(injector, () =>
    inject(TranslocoService, { optional: true }),
  )?.getActiveLang();

  const optionsByDefinitionId = new Map<string, CustomFieldOptionRow[]>();
  for (const option of rawOptions) {
    const list = optionsByDefinitionId.get(option.definitionId) ?? [];
    list.push(option);
    optionsByDefinitionId.set(option.definitionId, list);
  }

  const definitionsByGroupId = new Map<string, ToolsCustomFieldDefinition[]>();
  for (const definition of rawDefinitions) {
    const list = definitionsByGroupId.get(definition.groupId) ?? [];
    list.push(definition);
    definitionsByGroupId.set(definition.groupId, list);
  }

  const groups: CustomFieldCatalogGroup[] = rawGroups.map((group) => ({
    groupId: group.id,
    rowId: group.rowId,
    label: resolveI18nValue(
      group.labelI18n as Record<string, string> | undefined,
      activeLang,
      group.translatedLocales,
    ),
    icon: group.icon,
    sort: group.sort,
    isTab: group.isTab,
    headerClasses: group.headerClasses,
    definitions: (definitionsByGroupId.get(group.id) ?? []).map((definition) =>
      mapDefinition(definition, optionsByDefinitionId, activeLang),
    ),
  }));

  return { groups };
}

function mapDefinition(
  definition: ToolsCustomFieldDefinition,
  optionsByDefinitionId: ReadonlyMap<string, CustomFieldOptionRow[]>,
  activeLang: string | undefined,
): CustomFieldCatalogDefinition {
  const isOptionEligible = OPTION_ELIGIBLE_TYPES.has(definition.type);
  const options = isOptionEligible
    ? (optionsByDefinitionId.get(definition.id) ?? []).map((option) => ({
        id: option.id,
        label: resolveI18nValue(
          option.labelI18n as Record<string, string> | undefined,
          activeLang,
          option.translatedLocales,
        ),
      }))
    : undefined;

  return {
    definitionId: definition.id,
    rowId: definition.rowId,
    key: definition.key,
    type: VALUE_TYPE_BY_ENUM[definition.type],
    label: resolveI18nValue(
      definition.labelI18n as Record<string, string> | undefined,
      activeLang,
      definition.translatedLocales,
    ),
    required: definition.required,
    searchable: definition.searchable,
    filterable: definition.filterable,
    scale: definition.scale,
    sort: definition.sort,
    classes: definition.classes,
    options,
  };
}
// #endregion
