/**
 * WatchlistCard (design D7): one active watch — mono ticker, days waiting, «En rango» (success)
 * / «Fuera de rango» (muted) / sin-dato badge, range mini-track with the live-price marker
 * (`--primary`) and mono label, range/distance row, kill-criteria dots and the «Archivar»
 * action. Dumb renderer: ALL labels and the row view-model come pre-derived from the page
 * (design D7 — the page owns strings and derives); the archive action only emits.
 */
import { Component, input, output } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import type { GapFinderKillCriterionEvaluation } from '@src/src/app/aurora.types';
import type { RangeBadgeKind } from './decisions.derive';
import { KillCriteriaCard } from './kill-criteria-card.component';

/** Pre-derived view model for one card — built by the page from the snapshot row. */
export interface WatchlistCardVm {
  readonly watchlistItemId: string;
  readonly ticker: string;
  readonly companyName: string | null;
  /** Pre-formatted "N días en espera" (or sin-dato) label. */
  readonly daysWaitingLabel: string;
  readonly badge: RangeBadgeKind;
  /** Pre-formatted range label ("60,00 – 70,00 USD") or null (sin-dato / TIMING wait). */
  readonly rangeLabel: string | null;
  /** Pre-formatted distance-to-range label or null. */
  readonly distanceLabel: string | null;
  /** Live-price marker position on the mini-track (0-100) or null (no track rendered). */
  readonly markerPct: number | null;
  /** Pre-formatted live quote (mono label above the marker) or null. */
  readonly quoteLabel: string | null;
  readonly killCriteria: readonly GapFinderKillCriterionEvaluation[];
  /** Earnings-near flag (badge rendered when true). */
  readonly earningsNear: boolean;
  readonly degraded: boolean;
}

@Component({
  selector: 'au-watchlist-card',
  imports: [HlmBadgeImports, HlmButtonImports, KillCriteriaCard],
  host: { class: 'block' },
  template: `
    @if (vm(); as row) {
      <div
        data-testid="watchlist-card"
        class="border-border bg-card flex h-full flex-col gap-3 rounded-lg border p-4"
      >
        <!-- Header: ticker + badge -->
        <div class="flex items-center gap-2">
          <span class="font-mono text-base font-bold">{{ row.ticker }}</span>
          <span class="text-muted-foreground truncate text-xs">{{ row.companyName ?? '' }}</span>
          <span class="ml-auto flex shrink-0 items-center gap-1">
            @if (row.earningsNear) {
              <span
                class="text-warning border-warning"
                hlmBadge
                variant="outline"
              >
                {{ labels().earningsNear }}
              </span>
            }
            @switch (row.badge) {
              @case ('in-range') {
                <span
                  class="bg-success text-success-foreground"
                  hlmBadge
                >
                  {{ labels().inRange }}
                </span>
              }
              @case ('out-of-range') {
                <span
                  hlmBadge
                  variant="secondary"
                >
                  {{ labels().outOfRange }}
                </span>
              }
              @default {
                <span
                  class="text-muted-foreground"
                  hlmBadge
                  variant="outline"
                >
                  {{ labels().noData }}
                </span>
              }
            }
          </span>
        </div>

        <p class="text-muted-foreground text-xs">{{ row.daysWaitingLabel }}</p>

        <!-- Range mini-track with live-price marker -->
        @if (row.markerPct !== null) {
          <div>
            @if (row.quoteLabel) {
              <p
                class="mb-1 font-mono text-xs"
                [style.margin-left.%]="row.markerPct > 90 ? null : row.markerPct"
              >
                {{ row.quoteLabel }}
              </p>
            }
            <div
              data-testid="range-track"
              class="bg-muted relative h-1.5 rounded-full"
            >
              <span
                aria-hidden="true"
                class="bg-primary absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
                [style.left.%]="row.markerPct"
              ></span>
            </div>
          </div>
        }

        <!-- Range / distance row -->
        <div class="text-muted-foreground flex flex-wrap gap-x-4 text-xs">
          <span>
            {{ labels().range }}:
            <span class="text-foreground font-mono">{{ row.rangeLabel ?? labels().noData }}</span>
          </span>
          @if (row.distanceLabel) {
            <span>
              {{ labels().distance }}:
              <span class="text-foreground font-mono">{{ row.distanceLabel }}</span>
            </span>
          }
        </div>

        <au-kill-criteria-card
          [evaluations]="row.killCriteria"
          [statusLabels]="killStatusLabels()"
          [emptyLabel]="labels().noKillCriteria"
        />

        <div class="mt-auto flex justify-end">
          <button
            type="button"
            hlmBtn
            variant="ghost"
            size="sm"
            (click)="archive.emit(row.watchlistItemId)"
          >
            {{ labels().archive }}
          </button>
        </div>
      </div>
    }
  `,
})
export class WatchlistCard {
  readonly vm = input.required<WatchlistCardVm>();
  /** Translated card labels — the page owns strings (design D7). */
  readonly labels = input.required<{
    inRange: string;
    outOfRange: string;
    noData: string;
    earningsNear: string;
    range: string;
    distance: string;
    noKillCriteria: string;
    archive: string;
  }>();
  readonly killStatusLabels = input<Record<string, string>>({});

  readonly archive = output<string>();
}
