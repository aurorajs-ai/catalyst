/**
 * The cycle master is read here only as a supporting list for a dropdown, never this screen's own
 * data (customer pagination / a single customer). An operator whose roles carry no
 * `biller.billingCycle.get` must still see the customer list and open the customer form — the
 * cycle read degrades to an empty list instead of taking the whole resolver down with it.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, isObservable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { customerListResolver, customerNewResolver } from './customer.resolvers';

describe('customer resolvers — cycle master degradation', () => {
  const query = vi.fn();

  beforeEach(() => {
    query.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: Apollo, useValue: { query } }],
    });
  });

  async function runResolver(resolver: typeof customerListResolver | typeof customerNewResolver) {
    const result = TestBed.runInInjectionContext(() =>
      resolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    return isObservable(result) ? await firstValueFrom(result) : result;
  }

  it('customerListResolver still resolves the customer pagination when the cycle read is refused', async () => {
    // Mutation this catches: letting the cycle read's error propagate through forkJoin — the
    // WHOLE resolver would then error and the customer list route would never load, even though
    // the customer data itself was never at fault.
    query
      .mockReturnValueOnce(of({ data: { pagination: { total: 0, rows: [], count: 0 } } }))
      .mockReturnValueOnce(throwError(() => new Error('Forbidden')));

    const result = await runResolver(customerListResolver);

    expect(query).toHaveBeenCalledTimes(2);
    expect((result as unknown as { billingCycleOptions: unknown[] }).billingCycleOptions).toEqual([]);
    expect((result as unknown as { pagination: unknown }).pagination).toBeDefined();
  });

  it('customerNewResolver resolves an empty cycle list instead of erroring when the cycle read is refused', async () => {
    query.mockReturnValueOnce(throwError(() => new Error('Forbidden')));

    const result = await runResolver(customerNewResolver);

    expect((result as unknown as { billingCycleOptions: unknown[] }).billingCycleOptions).toEqual([]);
  });
});
