import { DataTableViewsStore, NoDataTableViewsStore } from '@aurora/components';
/**
 * T-4.3: `businessPartnerListResolver` builds its `query` with no `relations` node, so the list's
 * `tenant.name` column (declared in `business-partner.columns.ts` with
 * `relation: { association: 'tenant' }`) never eager-loads `tenant` on the initial page load — the
 * backend now serves this relation (measured since T-4.2), the frontend request just never asks
 * for it. This spec pins the fix: the resolver must derive `relations` from
 * `getBusinessPartnerStandaloneColumns()`, the same pattern `partner-contact.resolvers.ts` and
 * `supplier-document.resolvers.ts` already follow in this bounded context.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  convertToParamMap,
  type ActivatedRouteSnapshot,
  type RouterStateSnapshot,
} from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, isObservable, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  businessPartnerDetailResolver,
  businessPartnerListResolver,
} from './business-partner.resolvers';

describe('businessPartnerListResolver', () => {
  const query = vi.fn();

  beforeEach(() => {
    query.mockReset();
    query.mockReturnValue(of({ data: {} }));

    TestBed.configureTestingModule({
      providers: [
        { provide: Apollo, useValue: { query } },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
      ],
    });
  });

  async function runResolver() {
    const result = TestBed.runInInjectionContext(() =>
      businessPartnerListResolver(
        { queryParamMap: convertToParamMap({}) } as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
      ),
    );
    return isObservable(result) ? await firstValueFrom(result) : result;
  }

  it('sends query.relations so the backend eager-loads tenant', async () => {
    await runResolver();

    // The list is opened as a view (no dialog), so its resolver sends the pagination query only: the
    // `legalEntities` and purchases fiscal position options belong to the detail/new resolvers.
    expect(query).toHaveBeenCalledTimes(1);
    const variables = query.mock.calls[0][0]?.variables as {
      query?: { relations?: Record<string, unknown> };
    };

    // T-131: `legalEntities.name` (the business-partner<->legal-entity m2m column)
    // joined the same `getRelationsNode` derivation, so it must eager-load too.
    // The `purchasesFiscalPosition.name` column joins the same derivation.
    expect(variables?.query?.relations).toEqual({
      tenant: true,
      purchasesFiscalPosition: true,
      legalEntities: true,
    });
  });
});

describe('businessPartnerDetailResolver', () => {
  const query = vi.fn();

  beforeEach(() => {
    query.mockReset();
    query.mockReturnValue(of({ data: {} }));

    TestBed.configureTestingModule({
      providers: [
        { provide: Apollo, useValue: { query } },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
      ],
    });
  });

  async function runResolver() {
    const route = { paramMap: new Map([['id', 'bp-1']]) } as unknown as ActivatedRouteSnapshot;
    const result = TestBed.runInInjectionContext(() =>
      businessPartnerDetailResolver(route, {} as RouterStateSnapshot),
    );
    return isObservable(result) ? await firstValueFrom(result) : result;
  }

  // The form's name field is `tenant.name`: the business partner has no name column, the
  // company name lives on its child IamTenant, which the backend only joins when asked.
  it('eager-loads tenant so the form shows the partner name', async () => {
    await runResolver();

    const variables = query.mock.calls[0][0]?.variables as {
      constraint?: { relations?: Record<string, unknown> };
    };

    expect(variables?.constraint?.relations).toEqual({ legalEntities: true, tenant: true });
  });
});
