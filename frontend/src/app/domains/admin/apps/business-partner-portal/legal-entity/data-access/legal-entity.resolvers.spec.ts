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
import { FILE_STORAGE_LIST_CONFIG } from '../../../tools/file-storage';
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

describe('legal-entity resolvers — archive file storage options', () => {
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

  const fileStorageQueries = () =>
    apolloQuery.mock.calls
      .map(([arg]) => arg)
      .filter((arg) => arg.query === FILE_STORAGE_LIST_CONFIG.queryPagination);

  it('the new resolver preloads one page of file storages, with no restriction', async () => {
    await run(() => legalEntityNewResolver({} as ActivatedRouteSnapshot, {} as never));

    expect(fileStorageQueries()).toHaveLength(1);
    expect(fileStorageQueries()[0].variables.query.where).toBeUndefined();
  });

  it('the detail resolver preloads the file storages and reads the linked one with the record', async () => {
    const route = {
      paramMap: { get: () => 'legal-entity-1' },
    } as unknown as ActivatedRouteSnapshot;
    await run(() => legalEntityDetailResolver(route, {} as never));

    expect(fileStorageQueries()).toHaveLength(1);
    const recordRead = apolloQuery.mock.calls
      .map(([arg]) => arg)
      .find((arg) => arg.variables?.id === 'legal-entity-1');
    expect(recordRead?.variables.constraint.relations).toMatchObject({
      archiveFileStorage: true,
    });
  });
});
