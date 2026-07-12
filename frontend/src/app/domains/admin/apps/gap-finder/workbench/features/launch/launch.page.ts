/**
 * V2 "Lanzar estudio" launch view (add-gap-finder-study-pipeline, design D8): left form card
 * (live ticker validation, recent-study warning, editable peers, note) + right pipeline card
 * (real progress by polling `study_run`). A FORM view, not a list/detail data-state view — uses
 * `WorkbenchPageHeader` + `listContainerClass('standalone')` but deliberately SKIPS
 * `WorkbenchPageShell` (that shell models loading/empty/error/degraded/normal for pre-loaded DATA;
 * this view has no route-resolved data to be in any of those states).
 *
 * Data-access wiring lives HERE (catalyst-data-layer: "component -> composable/fetcher"), NOT in
 * the dumb `LaunchForm`/`PipelineStepper`: debounced `validateTicker`, one-shot `peersPreview` once
 * the ticker is valid, `launchStudy`, and `pollStudyRun` (stopped on unmount via
 * `takeUntilDestroyed`). All four fetchers call `inject(Apollo)` internally and so MUST run inside
 * an Angular injection context — `runInInjectionContext(this.injector, ...)` wraps every call site
 * that fires from an RxJS operator or an event handler (outside the constructor's own context).
 */
import {
  Component,
  computed,
  DestroyRef,
  inject,
  Injector,
  runInInjectionContext,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { listContainerClass, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideRocket } from '@ng-icons/lucide';
import {
  GapFinderLaunchStudyStatusEnum,
  GapFinderStudyRunOriginEnum,
} from '@src/src/app/aurora.types';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  of,
  Subject,
  switchMap,
  tap,
  type Observable,
} from 'rxjs';
import { deriveStepperState } from '../../data-access/launch-stepper.derive';
import { STUDY_RUN_POLL_TIMED_OUT, pollStudyRun } from '../../data-access/launch-polling';
import {
  fetchStudyRunSnapshot,
  launchStudy,
  peersPreview,
  validateTicker,
} from '../../data-access/launch.graphql';
import type { StepperState } from '../../data-access/launch.types';
import { LaunchForm, type LaunchSubmitEvent, type TickerValidity } from '../../ui/launch-form/launch-form.component';
import type { LaunchRecentStudy } from '../../ui/launch-form/launch-form.component';
import { PipelineStepper } from '../../ui/pipeline-stepper/pipeline-stepper.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';

const TICKER_DEBOUNCE_MS = 400;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Sentinel for a THROWN poll fetch error (vs the timeout sentinel) — mapped to the honest
 *  `failed` terminal state with its own copy, without erroring the outer trigger subscription. */
const POLL_FETCH_ERRORED = 'POLL_FETCH_ERRORED' as const;

function daysAgoFromIsoDate(isoDate: string): number {
  const studyDateMs = Date.parse(`${isoDate.slice(0, 10)}T00:00:00.000Z`);
  const todayMs = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  return Math.round((todayMs - studyDateMs) / DAY_MS);
}

@Component({
  selector: 'au-launch-page',
  imports: [TranslocoDirective, WorkbenchPageHeader, LaunchForm, PipelineStepper],
  providers: [provideIcons({ lucideRocket }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.launch.Title')"
        [subtitle]="t('gap-finder.launch.Subtitle')"
        icon="lucideRocket"
      />

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(380px,520px)_1fr]">
        <au-launch-form
          [validity]="validity()"
          [initialTicker]="initialTicker()"
          [recentStudy]="recentStudy()"
          [proposedPeers]="proposedPeers()"
          [launching]="launching()"
          [tickerLabel]="t('gap-finder.launch.Ticker')"
          [checkingLabel]="t('gap-finder.launch.Checking')"
          [validLabel]="t('gap-finder.launch.Valid')"
          [invalidLabel]="t('gap-finder.launch.Invalid')"
          [unavailableLabel]="t('gap-finder.launch.Unavailable')"
          [peersLabel]="t('gap-finder.launch.Peers')"
          [noteLabel]="t('gap-finder.launch.Note')"
          [launchLabel]="t('gap-finder.launch.LaunchAction')"
          [cancelLabel]="t('gap-finder.launch.Cancel')"
          [viewReportLabel]="t('gap-finder.launch.ViewReport')"
          [forceRelaunchLabel]="t('gap-finder.launch.ForceRelaunch')"
          [addPeerLabel]="t('gap-finder.launch.AddPeer')"
          [discardLabel]="t('gap-finder.launch.DiscardPeer')"
          [restoreLabel]="t('gap-finder.launch.RestorePeer')"
          [discardedTooltip]="t('gap-finder.launch.DiscardedTooltip')"
          [addedTooltipLabel]="t('gap-finder.launch.AddedTooltip')"
          [proposedTooltipLabel]="t('gap-finder.launch.ProposedTooltip')"
          [recentStudyMessageTemplate]="t('gap-finder.launch.RecentStudyMessage')"
          (tickerInput)="onTickerInput($event)"
          (launch)="onLaunch($event)"
          (cancel)="onCancel()"
        />

        @if (stepperState(); as state) {
          <au-pipeline-stepper
            [state]="state"
            [stepLabels]="{
              fundamentals: t('gap-finder.launch.StepFundamentals'),
              peers: t('gap-finder.launch.StepPeers'),
              valuation: t('gap-finder.launch.StepValuation'),
              sentiment: t('gap-finder.launch.StepSentiment'),
              report: t('gap-finder.launch.StepReport'),
              quality: t('gap-finder.launch.StepQuality'),
            }"
            [futureCapabilityLabel]="t('gap-finder.launch.FutureCapability')"
            [completedLabel]="t('gap-finder.launch.Completed')"
            [viewReportLabel]="t('gap-finder.launch.ViewReport')"
          />
        }
      </div>
    </div>
  `,
})
export default class LaunchPage {
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly transloco = inject(TranslocoService);
  private readonly route = inject(ActivatedRoute);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Launch' },
  ]);

  protected readonly validity = signal<TickerValidity>({ status: 'idle' });
  /**
   * Prefill seed for `LaunchForm`'s visible ticker text box (fix: the `?ticker=` cross-link from
   * the triage inbox seeded `tickerInput$` — driving validation/peers — but the input box itself
   * stayed blank, since `LaunchForm.tickerValue` was written ONLY by hand-typed keystrokes). Set
   * once in the constructor from the query param; `LaunchForm` reads it via its own `linkedSignal`.
   */
  protected readonly initialTicker = signal<string | null>(null);
  protected readonly proposedPeers = signal<string[]>([]);
  protected readonly recentStudy = signal<LaunchRecentStudy | null>(null);
  protected readonly stepperState = signal<StepperState | null>(null);

  /**
   * True while a launched run is polling (non-terminal) — gates the form's "Lanzar"/"Relanzar"
   * so a second click can't fire a second run while one is already in flight (fix: double-launch
   * race). Re-enabled once the run reaches DONE/FAILED (terminal `StepperState.status`) or if no
   * run has been launched yet (`stepperState` still `null`).
   */
  protected readonly launching = computed(() => {
    const state = this.stepperState();
    return state !== null && state.status !== 'done' && state.status !== 'failed';
  });

  private readonly tickerInput$ = new Subject<string>();
  /** One poll subscription alive at a time — `switchMap` cancels the previous run's poll the
   *  instant a new run is launched, so two in-flight polls never fight over `stepperState`. */
  private readonly launchTrigger$ = new Subject<string>();
  private currentTicker = '';

  /**
   * Launch origin (add-gap-finder-triage-view, design D5): `MANUAL` unless the view was opened
   * from the triage inbox's «Estudiar» cross-link (`?origin=IDEA`). ONLY the literal `IDEA` is
   * honored — any other query-param value falls back to `MANUAL` (never trust the URL blindly).
   */
  protected readonly launchOrigin = signal<GapFinderStudyRunOriginEnum>(
    GapFinderStudyRunOriginEnum.MANUAL,
  );

  constructor() {
    this.tickerInput$
      .pipe(
        debounceTime(TICKER_DEBOUNCE_MS),
        map((value) => value.trim().toUpperCase()),
        distinctUntilChanged(),
        tap((ticker) => {
          this.currentTicker = ticker;
          this.recentStudy.set(null);
          this.validity.set(ticker ? { status: 'checking' } : { status: 'idle' });
          if (!ticker) this.proposedPeers.set([]);
        }),
        filter((ticker) => ticker.length > 0),
        switchMap((ticker) =>
          this.runFetcher(() => validateTicker(ticker)).pipe(
            map((result) => ({ ticker, outcome: 'resolved' as const, result })),
            // Only a THROWN error (source down / rate-limited / network) lands here — the backend
            // maps "ticker not recognized" (SourceNotFoundError) to a normal `{valid:false}`
            // response, which flows through `map` above, not `catchError`. Collapsing both into
            // the same "invalid" state would be dishonest (fix: validate honesty — FMP down must
            // NOT read as "ticker no reconocido").
            catchError(() => of({ ticker, outcome: 'errored' as const, result: null })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ ticker, outcome, result }) => {
        if (ticker !== this.currentTicker) return; // extra safety on top of switchMap's own cancellation
        if (outcome === 'errored') {
          this.validity.set({ status: 'unavailable' });
          this.proposedPeers.set([]);
          return;
        }
        if (result.valid) {
          this.validity.set({
            status: 'valid',
            name: result.name,
            exchange: result.exchange,
            currency: result.currency,
          });
          this.loadPeersPreview(ticker);
        } else {
          this.validity.set({ status: 'invalid' });
          this.proposedPeers.set([]);
        }
      });

    this.launchTrigger$
      .pipe(
        switchMap((runId) =>
          this.runFetcher(() =>
            pollStudyRun(() => this.runFetcher(() => fetchStudyRunSnapshot(runId))),
          ).pipe(
            // catchError INSIDE switchMap: a transient poll fetch error must kill only the
            // CURRENT run's poll — erroring the outer trigger subscription would end polling
            // for the page's lifetime and deadlock the launch buttons on `launching`.
            catchError(() => of(POLL_FETCH_ERRORED)),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((polled) => {
        if (polled === STUDY_RUN_POLL_TIMED_OUT || polled === POLL_FETCH_ERRORED) {
          const previous = this.stepperState();
          this.stepperState.set({
            steps: previous?.steps ?? [],
            status: 'failed',
            progressPct: previous?.progressPct ?? 0,
            studyId: null,
            error: this.transloco.translate(
              polled === POLL_FETCH_ERRORED
                ? 'gap-finder.launch.PollError'
                : 'gap-finder.launch.PollTimeout',
            ),
          });
          return;
        }
        this.stepperState.set(deriveStepperState(polled));
      });

    // Query-param prefill (design D5, «Estudiar» cross-link from the triage inbox). Read AFTER
    // the pipes above are wired: the seeded ticker goes through the SAME debounce -> validate ->
    // peers-preview pipe as a hand-typed one, so live validation fires identically.
    const params = this.route.snapshot.queryParamMap;
    const seededTicker = params.get('ticker');
    if (params.get('origin') === GapFinderStudyRunOriginEnum.IDEA) {
      this.launchOrigin.set(GapFinderStudyRunOriginEnum.IDEA);
    }
    if (seededTicker) {
      this.initialTicker.set(seededTicker);
      this.tickerInput$.next(seededTicker);
    }
  }

  onTickerInput(value: string): void {
    this.tickerInput$.next(value);
  }

  onLaunch(event: LaunchSubmitEvent): void {
    const ticker = this.currentTicker;
    if (!ticker || this.validity().status !== 'valid') return;

    this.runFetcher(() =>
      launchStudy({
        ticker,
        origin: this.launchOrigin(),
        note: event.note,
        force: event.force,
        peerOverrides: event.peerOverrides,
      }),
    ).subscribe({
      next: (response) => {
        if (
          response.status === GapFinderLaunchStudyStatusEnum.SKIPPED &&
          response.existingRecentStudy
        ) {
          this.recentStudy.set({
            studyId: response.existingRecentStudy.studyId,
            studyDate: response.existingRecentStudy.studyDate,
            daysAgo: daysAgoFromIsoDate(response.existingRecentStudy.studyDate),
          });
          return;
        }

        this.recentStudy.set(null);
        if (response.runId) this.startPolling(response.runId);
      },
      // A launch-gate error (422 unknown ticker, 503 source down, 400 malformed) surfaces as an
      // invalid ticker — honest, not a silent failure. The exact reason is left to the toast the
      // global GraphQL error handler already renders (reference `aurora_graphql_error_pipeline`).
      error: () => this.validity.set({ status: 'invalid' }),
    });
  }

  onCancel(): void {
    this.tickerInput$.next('');
    this.stepperState.set(null);
  }

  private loadPeersPreview(ticker: string): void {
    this.runFetcher(() => peersPreview(ticker))
      .pipe(
        catchError(() => of({ peers: [] })),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((result) => this.proposedPeers.set(result.peers.map((peer) => peer.ticker)));
  }

  /** Feeds `launchTrigger$` (wired in the constructor) — `switchMap` there cancels whatever poll
   *  was previously in flight before starting this run's. */
  private startPolling(runId: string): void {
    this.launchTrigger$.next(runId);
  }

  private runFetcher<T>(fn: () => Observable<T>): Observable<T> {
    return runInInjectionContext(this.injector, fn);
  }
}
