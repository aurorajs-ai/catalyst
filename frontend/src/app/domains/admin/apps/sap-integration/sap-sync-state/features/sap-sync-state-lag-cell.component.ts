// #region AI customizations
import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { type SapIntegrationSapSyncState } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import { formatSyncLag } from '../sap-sync-state-lag.utils';

/**
 * Reactive cell that displays the lag between `lastSyncAt` and the current
 * time. An interval-backed `nowMs` signal refreshes every 30 s so the
 * displayed lag ticks without a full data refetch. The interval is cleaned up
 * via `DestroyRef` when the component is destroyed.
 */
@Component({
  selector: 'au-sap-sync-state-lag-cell',
  template: `
    <span>{{ lag() }}</span>
  `,
})
export class SapSyncStateLagCell {
  private readonly context =
    injectFlexRenderContext<CellContext<SapIntegrationSapSyncState, number>>();

  private readonly nowMs = signal(Date.now());

  protected readonly lag = computed(() =>
    formatSyncLag(this.context.row.original.lastSyncAt, this.nowMs()),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    const id = setInterval(() => this.nowMs.set(Date.now()), 30_000);
    destroyRef.onDestroy(() => clearInterval(id));
  }
}
// #endregion
