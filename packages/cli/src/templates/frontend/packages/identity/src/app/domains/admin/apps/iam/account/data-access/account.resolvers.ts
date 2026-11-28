/**
 * Resolvers para iam/account. Cargan en paralelo las relaciones necesarias
 * para el form combinado: tenants, roles, tags, clients y langs (estas
 * últimas vía el adapter upstream `coreGetLangs` que sirve un JSON estático).
 *
 * Overrides codegen scaffold — see excludedFiles en blueprint/iam/account.module.yaml.
 */
import { inject } from '@angular/core';
import { RedirectCommand, Router, type ResolveFn } from '@angular/router';
import {
  buildFilterWhere,
  buildSearchWhere,
  buildSortOrder,
  buildWorkingStateMetadata,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  getSearchableColumnIds,
  LangService,
  queryFindById,
  queryPaginate,
  resolveListWorkingState,
  toColumnFilters,
  type DataTableData,
  type ResolvedWorkingState,
} from '@aurora';
import {
  type CoreLang,
  type IamAccount,
  type IamRole,
  type IamTag,
  type IamTenant,
  type OAuthClient,
} from '@src/src/app/aurora.types';
import { forkJoin, from, map, of } from 'rxjs';
import { CLIENT_LIST_CONFIG } from '../../../o-auth/client';
import { ROLE_LIST_CONFIG } from '../../role';
import { TAG_LIST_CONFIG } from '../../tag';
import { TENANT_LIST_CONFIG } from '../../tenant';
import { getAccountStandaloneColumns } from '../account.columns';
import { ACCOUNT_DETAIL_CONFIG } from './account.detail-config';
import { ACCOUNT_LIST_CONFIG } from './account.list-config';

/**
 * Resolved data for the account detail page. `item` is present only in edit
 * mode (the `edit/:id` route resolves it); the `new` route omits it. Both
 * routes provide every option list because the combined form needs them in
 * both modes. Shared by the resolvers and `AccountDetailComponent`.
 */
export interface AccountResolverData {
  item?: IamAccount | null;
  tenantOptions: IamTenant[];
  roleOptions: IamRole[];
  tagOptions: IamTag[];
  clientOptions: OAuthClient[];
  langOptions: CoreLang[];
}

const optionList$ = <T>(
  config: { queryPagination: unknown; paginationKey: string },
  limit = 1000,
) =>
  queryPaginate<T>(config.queryPagination as never, config.paginationKey, {
    query: { offset: 0, limit, order: buildSortOrder([]) },
  }).pipe(map((data) => data.rows));

/**
 * Delegates to the shared `LangService` (singleton, providedIn: 'root') so
 * the resolver and the site-header language switcher consume the same
 * fetched list — single source of truth + zero duplicate requests. `panel`
 * (not `active`) is the single point of intersection with
 * `environment.lang.langs` (design D3 of `centralize-langs`): only
 * languages the panel actually serves can be a user's preference.
 */
const langOptions$ = () => {
  const langService = inject(LangService);
  return from(langService.load()).pipe(map(() => langService.panel()));
};

export const accountListResolver: ResolveFn<{
  pagination: DataTableData<IamAccount> | undefined;
  workingState: ResolvedWorkingState;
}> = (route) => {
  const { queryPagination, paginationKey } = ACCOUNT_LIST_CONFIG;
  const columns = getAccountStandaloneColumns();
  const relations = getRelationsNode(columns);
  const workingState = resolveListWorkingState(route, {
    tableId: 'iam.account.list',
    metadata: buildWorkingStateMetadata(columns, { defaultPageSize: DEFAULT_PAGE_SIZE }),
  });
  const { state } = workingState;
  const searchWhere = buildSearchWhere(state.search, getSearchableColumnIds(columns));
  const filterWhere = buildFilterWhere(state.filter ? toColumnFilters(state.filter, []) : []);
  const where =
    searchWhere && filterWhere ? { and: [searchWhere, filterWhere] } : (searchWhere ?? filterWhere);
  const query = {
    offset: state.page * state.size,
    limit: state.size,
    order: buildSortOrder(state.sort ? [{ id: state.sort.id, desc: state.sort.desc }] : []),
    where,
    relations,
  };
  /* A filter on a late column (custom field), or a search in a module that declares them, waits for the
     component: it fetches once the catalog loads. */
  const pagination$ = workingState.skipFetch
    ? of(undefined)
    : queryPaginate<IamAccount>(queryPagination, paginationKey, {
        query,
        constraint: where ? { where } : undefined,
      });
  return forkJoin({ pagination: pagination$, workingState: of(workingState) });
};

export const accountNewResolver: ResolveFn<AccountResolverData> = () =>
  forkJoin({
    tenantOptions: optionList$<IamTenant>(TENANT_LIST_CONFIG, DEFAULT_PAGE_SIZE),
    roleOptions: optionList$<IamRole>(ROLE_LIST_CONFIG),
    tagOptions: optionList$<IamTag>(TAG_LIST_CONFIG),
    clientOptions: optionList$<OAuthClient>(CLIENT_LIST_CONFIG),
    langOptions: langOptions$(),
  });

export const accountDetailResolver: ResolveFn<AccountResolverData | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ACCOUNT_DETAIL_CONFIG;
  const router = inject(Router);
  const item$ = queryFindById(queryObject, objectKey, id, {
    constraint: {
      relations: { user: true, tenants: true, roles: true, client: true },
    },
  }).pipe(map((item) => (item ?? null) as IamAccount | null));
  return forkJoin({
    item: item$,
    tenantOptions: optionList$<IamTenant>(TENANT_LIST_CONFIG, DEFAULT_PAGE_SIZE),
    roleOptions: optionList$<IamRole>(ROLE_LIST_CONFIG),
    tagOptions: optionList$<IamTag>(TAG_LIST_CONFIG),
    clientOptions: optionList$<OAuthClient>(CLIENT_LIST_CONFIG),
    langOptions: langOptions$(),
  }).pipe(
    // T-2: `item` legitimately comes back null both for "does not exist" and for a read that
    // failed (toasted upstream by the ErrorLink — see graphql.ts). Either way, redirect before
    // AccountDetailComponent ever instantiates instead of rendering it with a missing item.
    map((resolved) =>
      resolved.item ? resolved : new RedirectCommand(router.createUrlTree(['/iam/account'])),
    ),
  );
};
