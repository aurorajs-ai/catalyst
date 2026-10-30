/**
 * Both resolvers that preload the mailbox options must send the inbound-provider restriction, so an
 * outbound-only mailbox is never offered. The Apollo client is faked and the variables actually
 * sent for the mailbox list are asserted.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, type ActivatedRouteSnapshot } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { isObservable, lastValueFrom, of, type Observable } from 'rxjs';
import { MAILBOX_LIST_CONFIG } from '../../../tools/mailbox';
import { legalEntityDetailResolver, legalEntityNewResolver } from './legal-entity.resolvers';

describe('legal-entity resolvers — mailbox options', () => {
  const apolloQuery = vi.fn();

  beforeEach(() => {
    apolloQuery.mockReturnValue(of({ data: {} }));
    TestBed.configureTestingModule({
      providers: [
        { provide: Apollo, useValue: { query: apolloQuery } },
        { provide: ActivatedRoute, useValue: {} },
      ],
    });
  });

  afterEach(() => vi.clearAllMocks());

  async function run(resolve: () => unknown): Promise<void> {
    const result = TestBed.runInInjectionContext(resolve);
    if (isObservable(result)) await lastValueFrom(result as Observable<unknown>);
  }

  function mailboxQueryWhere(): unknown {
    const call = apolloQuery.mock.calls
      .map(([arg]) => arg)
      .find((arg) => arg.query === MAILBOX_LIST_CONFIG.queryPagination);
    expect(call).toBeDefined();
    return call.variables.query.where;
  }

  it('the new resolver asks only for mailboxes with an inbound provider', async () => {
    await run(() => legalEntityNewResolver({} as ActivatedRouteSnapshot, {} as never));

    expect(mailboxQueryWhere()).toEqual({ inboundProvider: { isNull: false } });
  });

  it('the detail resolver asks only for mailboxes with an inbound provider', async () => {
    const route = {
      paramMap: { get: () => 'legal-entity-1' },
    } as unknown as ActivatedRouteSnapshot;
    await run(() => legalEntityDetailResolver(route, {} as never));

    expect(mailboxQueryWhere()).toEqual({ inboundProvider: { isNull: false } });
  });
});
