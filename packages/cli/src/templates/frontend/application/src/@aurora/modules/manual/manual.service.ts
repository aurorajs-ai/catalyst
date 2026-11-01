import { inject, Injector, Service, signal, type Signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { TranslocoService } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import {
  catchError,
  combineLatest,
  EMPTY,
  map,
  of,
  switchMap,
  type Observable,
  type Subscription,
} from 'rxjs';
import type { Tour } from './manual-tour';
import {
  manualChapterQuery,
  manualIndexQuery,
  type ManualChapter,
  type ManualIndexChapter,
} from './manual.graphql';

/**
 * Data access for the in-app manual. The backend filters both operations by the caller's
 * permissions, so whatever this service holds is already readable by the current user.
 */
@Service()
export class ManualService {
  private readonly apollo = inject(Apollo);
  private readonly transloco = inject(TranslocoService);
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly injector = inject(Injector);
  private readonly _index = signal<ManualIndexChapter[]>([]);
  private readonly _indexLoaded = signal(false);
  private subscription: Subscription | null = null;

  /** Chapters of the manual in the active language, in reading order (general ones first). */
  readonly index: Signal<ManualIndexChapter[]> = this._index.asReadonly();

  /** Whether the index response has arrived at least once (an empty or failed one counts); false while no account is present. */
  readonly indexLoaded: Signal<boolean> = this._indexLoaded.asReadonly();

  /**
   * Keeps the index in sync with the session: loads it for the current account and language, and
   * reloads it whenever the account id changes (sign-in, impersonation start or end) or the
   * language changes. While no account is present the index is cleared, `indexLoaded` goes back
   * to false and no query is sent. A failed request leaves the previous index in place (the
   * global GraphQL error link already told the user) and the service keeps listening. Registered
   * with `provideAuthenticatedInitializer`, never called from a constructor. Calling it again
   * replaces the previous subscription.
   */
  start(): void {
    this.subscription?.unsubscribe();
    let lastAccountId: string | null = null;
    this.subscription = combineLatest([
      toObservable(this.currentAccount.accountId, { injector: this.injector }),
      this.transloco.langChanges$,
    ])
      .pipe(
        switchMap(([accountId, lang]) => {
          if (accountId === null) {
            lastAccountId = null;
            this._index.set([]);
            this._indexLoaded.set(false);
            return EMPTY;
          }
          // Another principal's chapters must never outlive a failed reload for this one.
          if (accountId !== lastAccountId) this._index.set([]);
          lastAccountId = accountId;

          return this.apollo.query({ query: manualIndexQuery, variables: { lang } }).pipe(
            map((result) => (result.error ? null : (result.data?.manualIndex ?? null))),
            // The error link already reported the failure; completing the inner stream here only
            // keeps the outer one alive for the next account or language change.
            catchError(() => of(null)),
          );
        }),
      )
      .subscribe((index) => {
        if (index) this._index.set(index);
        this._indexLoaded.set(true);
      });
  }

  /**
   * Id of the chapter that documents the screen at `route`, or `null` when none does (or the
   * index has not loaded, or the user may not read it). Reads the `index` signal, so it is
   * reactive inside `computed()` and templates: a screen shows its help action only when this
   * returns an id.
   *
   * @param route Screen route exactly as the navigation declares it, e.g. `/iam/users`.
   */
  chapterForRoute(route: string): string | null {
    return this._index().find((chapter) => chapter.route === route)?.id ?? null;
  }

  /**
   * Guided tour of the screen at `route`: the tour of the chapter that documents it, `null` when
   * there is no such chapter, it has no tour, or the index has not loaded. Reactive like
   * `chapterForRoute`. The GraphQL `__typename`s are dropped, so the runner gets a plain `Tour`.
   */
  tourForRoute(route: string): Tour | null {
    return toTour(this._index().find((chapter) => chapter.route === route)?.tour);
  }

  /**
   * Tour with that id from any chapter of the index (the assistant's guided action declares a tour
   * by id, not by route); `null` when none has it or the index has not loaded. Reactive.
   */
  tourById(id: string): Tour | null {
    return toTour(this._index().find((chapter) => chapter.tour?.id === id)?.tour);
  }

  /**
   * One chapter in the active language. Emits `null` when the backend refuses it or does not
   * know it (both look the same by design), or when the request fails.
   */
  chapter(id: string): Observable<ManualChapter | null> {
    return this.apollo
      .query({
        query: manualChapterQuery,
        variables: { lang: this.transloco.getActiveLang(), id },
      })
      .pipe(
        map((result) => (result.error ? null : (result.data?.manualChapter ?? null))),
        catchError(() => of(null)),
      );
  }
}

type IndexTour = NonNullable<ManualIndexChapter['tour']>;

/** Drops the GraphQL `__typename`s, so the runner gets a plain `Tour`. */
const toTour = (tour: IndexTour | null | undefined): Tour | null =>
  tour
    ? {
        id: tour.id,
        steps: tour.steps.map(({ target, title, text }) => ({ target, title, text })),
      }
    : null;
