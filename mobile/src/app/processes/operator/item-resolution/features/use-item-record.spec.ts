import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ItemResolutionApi } from '../data-access/item-resolution.api';
import { InMemoryItemResolutionApi } from '../data-access/testing/in-memory-item-resolution.api';
import { useItemRecord } from './use-item-record';

describe('useItemRecord', () => {
  function setup(initialId: string | null) {
    const api = new InMemoryItemResolutionApi([
      { id: 'a', code: 'ITEM-A' },
      { id: 'b', code: 'ITEM-B' },
    ]);
    TestBed.configureTestingModule({ providers: [{ provide: ItemResolutionApi, useValue: api }] });
    const id = signal<string | null>(initialId);
    const record = TestBed.runInInjectionContext(() => useItemRecord(id));
    return { api, id, record };
  }

  it('loads the record of the route', async () => {
    const { record } = setup('a');

    await record.reload();

    expect(record.view()).toMatchObject({ status: 'ready', record: { id: 'a', code: 'ITEM-A' } });
  });

  it('is loading, never showing the previous record, when the route points to another one', async () => {
    const { record, id } = setup('a');
    await record.reload();

    id.set('b');

    expect(record.view()).toEqual({ status: 'loading' });
    await record.reload();
    expect(record.view()).toMatchObject({ status: 'ready', record: { id: 'b', code: 'ITEM-B' } });
  });

  it('drops an answer that arrives after the route moved on', async () => {
    const { api, record, id } = setup('a');
    let release: () => void = () => undefined;
    api.gate = new Promise<void>((resolve) => (release = resolve));
    const slowForA = record.reload();

    id.set('b');
    api.gate = null;
    await record.reload();
    release();
    await slowForA;

    expect(record.view()).toMatchObject({ status: 'ready', record: { id: 'b' } });
  });

  it('says so when the record does not exist', async () => {
    const { record } = setup('gone');

    await record.reload();

    expect(record.view()).toEqual({ status: 'missing' });
  });

  it('is in error when the server cannot be read, and recovers on a new attempt', async () => {
    const { api, record } = setup('a');
    api.readFailure = new Error('offline');

    await record.reload();
    expect(record.view()).toEqual({ status: 'error' });

    api.readFailure = null;
    await record.reload();
    expect(record.view()).toMatchObject({ status: 'ready' });
  });

  it('keeps showing the record while it refreshes', async () => {
    const { api, record } = setup('a');
    await record.reload();
    let release: () => void = () => undefined;
    api.gate = new Promise<void>((resolve) => (release = resolve));

    const refreshing = record.reload();

    expect(record.view()).toMatchObject({ status: 'ready' });
    release();
    await refreshing;
  });

  it('reflects a change made elsewhere when it refreshes', async () => {
    const { api, record } = setup('a');
    await record.reload();
    api.records.set('a', { ...api.records.get('a')!, inError: false });

    await record.reload();

    expect(record.view()).toMatchObject({ status: 'ready', record: { inError: false } });
  });

  it('keeps the record it has when a quiet refresh fails', async () => {
    const { api, record } = setup('a');
    await record.reload();
    api.readFailure = new Error('offline');

    await record.reload({ quiet: true });

    expect(record.view()).toMatchObject({ status: 'ready', record: { id: 'a' } });
  });

  it('loads nothing without an identifier', async () => {
    const { api, record } = setup(null);

    await record.reload();

    expect(api.findCalls).toEqual([]);
    expect(record.view()).toEqual({ status: 'loading' });
  });
});
