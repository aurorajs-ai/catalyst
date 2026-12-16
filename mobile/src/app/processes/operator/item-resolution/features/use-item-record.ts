import { computed, effect, inject, Signal, signal, untracked } from '@angular/core';
import { ItemRecord, ItemResolutionApi } from '../data-access/item-resolution.api';

export type RecordView =
  | { status: 'loading' }
  | { status: 'ready'; record: ItemRecord }
  | { status: 'missing' }
  | { status: 'error' };

interface Held {
  id: string;
  view: RecordView;
}

/**
 * The record a page works on, keyed by the identifier of its route. Ionic keeps pages alive, so the
 * same instance can be shown for another record: what was read for one identifier is never shown
 * for another, and an answer that arrives after the route moved on is dropped.
 */
export function useItemRecord(id: Signal<string | null>) {
  const api = inject(ItemResolutionApi);
  const held = signal<Held | null>(null);
  let latest = 0;

  const view = computed<RecordView>(() => {
    const current = held();
    return current !== null && current.id === id() ? current.view : { status: 'loading' };
  });

  /** `quiet`: a failure keeps what the page already shows instead of replacing it with an error. */
  async function reload(options: { quiet?: boolean } = {}): Promise<void> {
    const requested = id();
    if (requested === null) return;
    const request = ++latest;

    let next: RecordView;
    try {
      const record = await api.find(requested);
      next = record ? { status: 'ready', record } : { status: 'missing' };
    } catch {
      if (options.quiet && view().status === 'ready') return;
      next = { status: 'error' };
    }
    if (request !== latest || requested !== id()) return;
    held.set({ id: requested, view: next });
  }

  // The first read belongs to the page entering; a route that later points to another record has
  // no such event to wait for
  let first = true;
  effect(() => {
    const requested = id();
    if (first) {
      first = false;
      return;
    }
    if (requested !== null) untracked(() => void reload());
  });

  return { view, reload };
}
