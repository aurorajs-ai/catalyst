import { inject, Service, signal, type Signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { ManualHelpService } from './manual-help.service';
import {
  manualReportSearchNoClickMutation,
  manualSearchQuery,
  type ManualSearchResult,
} from './manual.graphql';

interface SearchedQuery {
  lang: string;
  query: string;
}

/**
 * Search state of the help panel and the "no click" signal. A search that returned results stays
 * `pending` until the user clicks a result; if the next search or the panel closing comes first,
 * the backend is told so it can log the failed search. Searches with no results are logged by the
 * backend itself and never reported from here.
 */
@Service()
export class ManualSearchService {
  private readonly apollo = inject(Apollo);
  private readonly transloco = inject(TranslocoService);
  private readonly help = inject(ManualHelpService);
  private readonly _results = signal<ManualSearchResult[] | null>(null);
  private readonly _searching = signal(false);
  private pending: SearchedQuery | null = null;
  private latestSearch = 0;

  /** Results of the last search; `null` when none is on screen (never searched, or one was opened). */
  readonly results: Signal<ManualSearchResult[] | null> = this._results.asReadonly();

  readonly searching: Signal<boolean> = this._searching.asReadonly();

  search(rawQuery: string): void {
    const query = rawQuery.trim();
    if (!query) return;

    this.reportPending();
    const lang = this.transloco.getActiveLang();
    const search = ++this.latestSearch;
    this._searching.set(true);
    this._results.set(null);

    // network-only: the backend logs a no-result search, so a cached answer would hide it.
    this.apollo
      .query({ query: manualSearchQuery, variables: { lang, query }, fetchPolicy: 'network-only' })
      .subscribe({
        next: (result) => {
          if (search !== this.latestSearch) return;
          const found = result.error ? [] : (result.data?.manualSearch ?? []);
          this._results.set(found);
          this._searching.set(false);
          if (found.length > 0) this.pending = { lang, query };
        },
        error: () => {
          if (search !== this.latestSearch) return;
          this._results.set([]);
          this._searching.set(false);
        },
      });
  }

  /** Opens the chapter of a result; a click is what makes the search count as answered. */
  open(result: ManualSearchResult): void {
    this.pending = null;
    this._results.set(null);
    this.help.openHelp(result.chapterId);
  }

  /** The panel closed: report a search left without click and forget the search. */
  reset(): void {
    this.reportPending();
    this.latestSearch++;
    this._searching.set(false);
    this._results.set(null);
  }

  private reportPending(): void {
    const searched = this.pending;
    if (!searched) return;
    this.pending = null;
    // Fire and forget: the global error link reports a failure and the signal is only telemetry.
    this.apollo
      .mutate({ mutation: manualReportSearchNoClickMutation, variables: searched })
      .subscribe({ error: () => undefined });
  }
}
