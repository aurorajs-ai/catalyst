import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, isObservable, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  purchaseInvoiceHeaderDetailResolver,
  purchaseInvoiceHeaderNewResolver,
} from './purchase-invoice-header.resolvers';

/**
 * Pins the eager-load contract of the DETAIL resolver, which is what actually
 * broke: a CLI regeneration (50e71d81) rewrote this resolver to the typed-document
 * pattern and dropped its `constraint.relations`, so `item.supplierDocument` came
 * back null and the "Documento origen" card rendered empty for every linked
 * invoice — silently, with no error.
 *
 * The pre-existing guard in `purchase-invoice-header-supplier-document.view.spec.ts`
 * asserts the COLUMNS still yield a `supplierDocument` relation, which stayed true
 * the whole time. It could not catch this: the columns were fine, the resolver had
 * stopped USING them. This spec asserts the variables that reach Apollo, so it
 * fails if the constraint is dropped again.
 */
describe('purchaseInvoiceHeaderDetailResolver', () => {
  const query = vi.fn();

  beforeEach(() => {
    query.mockReset();
    query.mockReturnValue(of({ data: {} }));

    TestBed.configureTestingModule({
      providers: [{ provide: Apollo, useValue: { query } }],
    });
  });

  function routeWithId(id: string | null): ActivatedRouteSnapshot {
    return { paramMap: { get: () => id } } as unknown as ActivatedRouteSnapshot;
  }

  async function runResolver(id: string | null) {
    const result = TestBed.runInInjectionContext(() =>
      purchaseInvoiceHeaderDetailResolver(routeWithId(id), {} as RouterStateSnapshot),
    );

    return isObservable(result) ? await firstValueFrom(result) : result;
  }

  it('sends constraint.relations so the backend eager-loads supplierDocument', async () => {
    await runResolver('inv-1');

    // The resolver also loads the option lists of the relation selects, so the
    // find-by-id call is the one that carries the id.
    const findByIdCall = query.mock.calls.find(
      ([options]) => (options?.variables as { id?: string } | undefined)?.id === 'inv-1',
    );
    const variables = findByIdCall?.[0]?.variables as {
      id?: string;
      constraint?: { relations?: Record<string, unknown> };
    };

    expect(variables?.id).toBe('inv-1');
    expect(variables?.constraint?.relations?.['supplierDocument']).toBe(true);
  });

  it('sends constraint.relations for the history and the trace, each with its author account and user', async () => {
    await runResolver('inv-1');

    const findByIdCall = query.mock.calls.find(
      ([options]) => (options?.variables as { id?: string } | undefined)?.id === 'inv-1',
    );
    const relations = (
      findByIdCall?.[0]?.variables as { constraint?: { relations?: Record<string, unknown> } }
    )?.constraint?.relations;

    // Selecting the fields in the GraphQL document does not eager-load a one-to-many.
    // The author needs the account and, through it, the user profile that holds the name.
    expect(relations?.['stateHistories']).toEqual({
      relations: { fromState: true, toState: true, account: { relations: { user: true } } },
    });
    expect(relations?.['traces']).toEqual({
      relations: { account: { relations: { user: true } } },
    });
  });

  it('sends constraint.relations for the lines (with taxes and custom-field values) and the breakdown', async () => {
    await runResolver('inv-1');

    const findByIdCall = query.mock.calls.find(
      ([options]) => (options?.variables as { id?: string } | undefined)?.id === 'inv-1',
    );
    const relations = (
      findByIdCall?.[0]?.variables as { constraint?: { relations?: Record<string, unknown> } }
    )?.constraint?.relations;

    // The review screen edits the lines: only these relations make the backend load them.
    expect(relations?.['positions']).toEqual({
      relations: { taxes: true, customFieldValues: true },
    });
    expect(relations?.['taxBreakdowns']).toBe(true);
    expect(relations?.['customFieldValues']).toBe(true);
  });

  it('does not query at all when the route carries no id', async () => {
    const result = await runResolver(null);

    expect(result).toBeNull();
    expect(query).not.toHaveBeenCalled();
  });

  /**
   * A purchase invoice may only reference an OUTGOING payment method. The option list is the
   * only place the selector can be restricted (the schema has no widget filter), so the
   * resolvers must send `where: { direction: { eq: 'OUTGOING' } }` — and only that query.
   */
  describe('payment method options', () => {
    function paymentMethodQueryVariables() {
      const calls = query.mock.calls.filter(([options]) =>
        JSON.stringify(options?.query).includes('PaymentMethods'),
      );
      expect(calls).toHaveLength(1);

      return calls[0][0]?.variables as { query?: { where?: Record<string, unknown> } };
    }

    it('requests only OUTGOING methods in the detail resolver', async () => {
      await runResolver('inv-1');

      expect(paymentMethodQueryVariables().query?.where).toEqual({
        direction: { eq: 'OUTGOING' },
      });
    });

    it('requests only OUTGOING methods in the new resolver', async () => {
      const result = TestBed.runInInjectionContext(() =>
        purchaseInvoiceHeaderNewResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
      );
      if (isObservable(result)) await firstValueFrom(result);

      expect(paymentMethodQueryVariables().query?.where).toEqual({
        direction: { eq: 'OUTGOING' },
      });
    });
  });
});
