// #region customizations — tools adapter for the CustomFieldCatalogService port
// (complete-custom-fields-capability, task 3.2). Replaces the retired
// `fetchCustomFieldCatalog` free function: same cross-BC frontend read of the `tools` admin
// GraphQL API (no HR-BRIDGES-001 equivalent on the frontend — that rule governs backend
// @app/@app imports only) and the same array-contains group resolution
// (remodel-custom-field-group-association D2), but this class IS the adapter half of
// HR-PORTS-001's port/adapter pair: it maps the raw `Tools*` GraphQL types into the port's local
// `CustomFieldCatalog` shape, instead of leaving that mapping to each consumer. Wired in
// `app/aurora.provider.ts` as `{ provide: CustomFieldCatalogService, useClass:
// CustomFieldCatalogToolsAdapter }`, mirroring `CurrentAccountIamAdapter`.
import { inject, Injectable, Injector, runInInjectionContext } from '@angular/core';
import {
  type CustomFieldCatalog,
  type CustomFieldCatalogDefinition,
  type CustomFieldCatalogGroup,
  CustomFieldCatalogService,
  type CustomFieldValueType,
  queryGet,
  resolveI18nValue,
} from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import {
  type ToolsCustomFieldDefinition,
  ToolsCustomFieldDefinitionTypeEnum,
  type ToolsCustomFieldGroup,
  type ToolsCustomFieldOption,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { map, type Observable, of, switchMap } from 'rxjs';
// Sibling barrels (HR-BARRELS-001): verified neither custom-field-group's nor
// custom-field-option's data-access barrel imports back from custom-field-definition (no
// cycle), so this crosses through their public index rather than reaching into the leaf
// list-config file.
import { CUSTOM_FIELD_GROUP_LIST_CONFIG } from '../../custom-field-group/data-access';
import { CUSTOM_FIELD_OPTION_LIST_CONFIG } from '../../custom-field-option/data-access';
import { CUSTOM_FIELD_DEFINITION_LIST_CONFIG } from './custom-field-definition.list-config';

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
};

/**
 * `tools`-domain adapter for `CustomFieldCatalogService`: resolves the full custom-field catalog
 * (groups → definitions → options) for one consuming entity type, three sequential GraphQL
 * queries (each skipped once the previous one resolves nothing to look up further), and maps the
 * `Tools*` GraphQL response into the port's local, tools-free `CustomFieldCatalog` shape.
 *
 * Every label (`group.label`, `definition.label`, `option.label`) is resolved from its
 * `labelI18n` map via the shared `resolveI18nValue` helper (active locale → panel base language
 * → first translated locale → empty string) — the same fallback chain every other embedded-i18n
 * display value in this codebase uses.
 *
 * Unlike the retired `fetchCustomFieldCatalog`, this adapter does NOT request
 * `constraint: { relations: { group: true } }` on the definitions query: that constraint only
 * mattered for a caller reading `definition.group` off the raw response, and this adapter never
 * does — it already holds the full group objects from the FIRST query and groups definitions by
 * `groupId` itself.
 */
@Injectable()
export class CustomFieldCatalogToolsAdapter extends CustomFieldCatalogService {
  private readonly apollo = inject(Apollo);
  private readonly injector = inject(Injector);
  private readonly translator = inject(TranslocoService, { optional: true });

  fetch(entityType: string): Observable<CustomFieldCatalog> {
    const run = <T>(factory: () => Observable<T>): Observable<T> =>
      runInInjectionContext(this.injector, factory);

    return run(() => queryGetGroups(entityType)).pipe(
      switchMap((rawGroups) => {
        const groups = rawGroups.filter((group): group is ToolsCustomFieldGroup => group != null);
        if (groups.length === 0) return of<CustomFieldCatalog>({ groups: [] });

        const groupIds = groups.map((group) => group.id);
        return run(() => queryGetDefinitions(groupIds)).pipe(
          switchMap((rawDefinitions) => {
            const definitions = rawDefinitions.filter(
              (definition): definition is ToolsCustomFieldDefinition => definition != null,
            );
            const optionEligibleIds = definitions
              .filter((definition) => OPTION_ELIGIBLE_TYPES.has(definition.type))
              .map((definition) => definition.id);

            if (optionEligibleIds.length === 0) {
              return of(this.buildCatalog(groups, definitions, []));
            }

            return run(() => queryGetOptions(optionEligibleIds)).pipe(
              map((rawOptions) => {
                const options = rawOptions.filter(
                  (option): option is ToolsCustomFieldOption => option != null,
                );
                return this.buildCatalog(groups, definitions, options);
              }),
            );
          }),
        );
      }),
    );

    // Local helpers close over `this.apollo` via the module-level `queryGet` — kept as plain
    // functions (not methods) since they only orchestrate a single fetcher call each.
    function queryGetGroups(type: string) {
      return queryGet(
        CUSTOM_FIELD_GROUP_LIST_CONFIG.queryGet,
        CUSTOM_FIELD_GROUP_LIST_CONFIG.getKey,
        { query: { where: { entityTypes: { contains: type } } } },
      );
    }

    function queryGetDefinitions(ids: string[]) {
      return queryGet(
        CUSTOM_FIELD_DEFINITION_LIST_CONFIG.queryGet,
        CUSTOM_FIELD_DEFINITION_LIST_CONFIG.getKey,
        { query: { where: { groupId: { in: ids } } } },
      );
    }

    function queryGetOptions(ids: string[]) {
      return queryGet(
        CUSTOM_FIELD_OPTION_LIST_CONFIG.queryGet,
        CUSTOM_FIELD_OPTION_LIST_CONFIG.getKey,
        { query: { where: { definitionId: { in: ids } } } },
      );
    }
  }

  private buildCatalog(
    rawGroups: ReadonlyArray<ToolsCustomFieldGroup>,
    rawDefinitions: ReadonlyArray<ToolsCustomFieldDefinition>,
    rawOptions: ReadonlyArray<ToolsCustomFieldOption>,
  ): CustomFieldCatalog {
    const activeLang = this.translator?.getActiveLang();

    const optionsByDefinitionId = new Map<string, ToolsCustomFieldOption[]>();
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
      label: resolveI18nValue(
        group.labelI18n as Record<string, string> | undefined,
        activeLang,
        group.translatedLocales,
      ),
      icon: group.icon,
      sort: group.sort,
      definitions: (definitionsByGroupId.get(group.id) ?? []).map((definition) =>
        this.mapDefinition(definition, optionsByDefinitionId, activeLang),
      ),
    }));

    return { groups };
  }

  private mapDefinition(
    definition: ToolsCustomFieldDefinition,
    optionsByDefinitionId: ReadonlyMap<string, ToolsCustomFieldOption[]>,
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
      options,
    };
  }
}
// #endregion
