import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, type Observable, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { productionDashboardResolver } from './production-dashboard.resolvers';

describe('productionDashboardResolver', () => {
  it('asks the server for the rooms ordered by name ascending', async () => {
    const query = vi.fn(() => of({ data: { objects: [{ id: 'room-1', name: 'A' }] } }));
    TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: { query } }] });

    const result = TestBed.runInInjectionContext(() =>
      productionDashboardResolver({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    await firstValueFrom(result as Observable<unknown>);

    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { query: { order: [{ field: 'name', dir: 'asc' }] } },
      }),
    );
  });
});
