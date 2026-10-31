import {
  afterNextRender,
  inject,
  InjectionToken,
  Injector,
  Service,
  signal,
  type AfterRenderRef,
  type Signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { TranslocoService } from '@jsverse/transloco';
import { driver, type Config, type Driver } from 'driver.js';
import { take, type Subscription } from 'rxjs';
import type { Tour } from './manual-tour';

/** Builds the driver.js instance; a token so specs can inspect the config it receives. */
export const TOUR_DRIVER_FACTORY = new InjectionToken<
  (config: Config) => Pick<Driver, 'drive' | 'destroy'>
>('TOUR_DRIVER_FACTORY', { factory: () => driver });

/**
 * Runs an already-loaded `Tour` with driver.js. Source-agnostic: whoever loads a screen's tour
 * hands it over (`startIfUnseen` on the first visit, `register` so the help action can replay it).
 * What the user has seen lives in the account (`CurrentAccountService.metaList('tours')`), so it follows
 * the user across devices.
 */
@Service()
export class TourRunnerService {
  private readonly account = inject(CurrentAccountService);
  private readonly createDriver = inject(TOUR_DRIVER_FACTORY);
  private readonly _currentTour = signal<Tour | null>(null);
  private readonly seenTours = this.account.metaList(TOURS_META_KEY);
  private readonly injector = inject(Injector);
  private readonly transloco = inject(TranslocoService);
  private readonly router = inject(Router);
  private pendingScreen: MutationObserver | null = null;
  private pendingScope: Subscription | null = null;
  private pendingRender: AfterRenderRef | null = null;
  /** URL the pending wait was requested on (`replayWhenRendered`); `null` for a first-visit wait. */
  private requestedOn: string | null = null;
  private readonly _isTourRunning = signal(false);
  private activeDriver: Pick<Driver, 'destroy'> | null = null;

  /** Whether a tour is on screen: set at start, cleared when driver.js destroys it. */
  readonly isTourRunning: Signal<boolean> = this._isTourRunning.asReadonly();

  /** Tour of the screen on display, `null` when it has none. Offered by the help action. */
  readonly currentTour: Signal<Tour | null> = this._currentTour.asReadonly();

  /** A screen's loader declares its tour on enter and clears it (`null`) on leave. */
  register(tour: Tour | null): void {
    // The screen's own register runs after the navigation a requested tour waited for, so only
    // leaving that screen cancels the request.
    if (this.requestedOn !== this.router.url) this.stopWaiting();
    // Leaving the screen ends its tour: otherwise the overlay stays over the new screen and
    // `isTourRunning` blocks that screen's own tour. Counts as closed (recorded once, like a close).
    this.activeDriver?.destroy();
    this._currentTour.set(tour);
  }

  /**
   * First-visit trigger for the tour of the screen on display: starts it (`startIfUnseen`) once
   * the screen has its targets in the DOM. A screen's content can arrive after the render that
   * followed the navigation (e.g. behind `*transloco`, which waits for the scope file), so when no
   * target is there yet this observes the DOM until one appears. `register` cancels the wait; a
   * pending `replayWhenRendered` request wins over it.
   */
  startWhenRendered(tour: Tour): void {
    if (this.requestedOn !== null) return;
    this.stopWaiting();
    if (!this.isUnseen(tour)) return;
    this.whenRendered(tour, () => this.startIfUnseen(tour));
  }

  /**
   * Like `startWhenRendered` but for a tour somebody asked for (the assistant's guided action):
   * replays it whatever the user has seen once a target is on screen, and tells `onEnded`
   * whether the user finished it (`true`) or closed it. `register` cancels it only once the
   * user leaves the screen it was requested on.
   */
  replayWhenRendered(tour: Tour, onEnded?: (completed: boolean) => void): void {
    this.stopWaiting();
    this.requestedOn = this.router.url;
    this.whenRendered(tour, () => {
      this.requestedOn = null;
      // An explicit request wins over a first-visit tour on screen; closing it records it as seen.
      this.activeDriver?.destroy();
      this.replay(tour, onEnded);
    });
  }

  private whenRendered(tour: Tour, start: () => void): void {
    // The popover buttons are translated, so the `manual` scope must be loaded before the driver is.
    this.pendingScope = this.transloco
      .selectTranslation('manual')
      .pipe(take(1))
      .subscribe(() => {
        // Kept so `stopWaiting` can cancel a render callback that has not run yet.
        this.pendingRender = afterNextRender(
          () => {
            this.pendingRender = null;
            if (hasAnyTarget(tour)) {
              start();
              return;
            }
            const observer = new MutationObserver(() => {
              if (!hasAnyTarget(tour)) return;
              observer.disconnect();
              if (this.pendingScreen === observer) this.pendingScreen = null;
              start();
            });
            this.pendingScreen?.disconnect();
            this.pendingScreen = observer;
            observer.observe(document.body, { childList: true, subtree: true });
          },
          { injector: this.injector },
        );
      });
  }

  /** Starts the tour on the user's first visit; `false` when it did not start. */
  startIfUnseen(tour: Tour): boolean {
    return this.isUnseen(tour) && this.run(tour, true);
  }

  /** Starts the tour from its first step whatever the user has seen; records nothing. */
  replay(tour: Tour, onEnded?: (completed: boolean) => void): boolean {
    return this.run(tour, false, onEnded);
  }

  /** Replays the tour of the current screen; `false` when it has none. */
  replayCurrent(): boolean {
    const tour = this._currentTour();
    return tour ? this.replay(tour) : false;
  }

  private isUnseen(tour: Tour): boolean {
    // No account (not loaded yet, or anonymous): the seen list is unknown, so never guess.
    return this.account.accountId() !== null && !this.seen().includes(tour.id);
  }

  private stopWaiting(): void {
    this.requestedOn = null;
    this.pendingScope?.unsubscribe();
    this.pendingScope = null;
    this.pendingRender?.destroy();
    this.pendingRender = null;
    this.pendingScreen?.disconnect();
    this.pendingScreen = null;
  }

  private seen(): readonly string[] {
    return this.seenTours().filter((id): id is string => typeof id === 'string');
  }

  private run(tour: Tour, record: boolean, onEnded?: (completed: boolean) => void): boolean {
    if (this._isTourRunning()) return false;
    // A step whose target is not on screen (e.g. hidden by a permission) is skipped.
    const steps = tour.steps
      .filter((step) => document.querySelector(selectorOf(step.target)) !== null)
      .map((step) => ({
        element: selectorOf(step.target),
        popover: { title: step.title, description: step.text },
      }));
    if (steps.length === 0) return false;

    this._isTourRunning.set(true);
    let recorded = false;
    const activeDriver = this.createDriver({
      steps,
      prevBtnText: this.transloco.translate('manual.tour.Previous'),
      nextBtnText: this.transloco.translate('manual.tour.Next'),
      doneBtnText: this.transloco.translate('manual.tour.Done'),
      popoverClass: 'au-tour-popover',
      // driver.js calls this on finish AND on close.
      onDestroyed: (_element, _step, { reason }) => {
        this._isTourRunning.set(false);
        this.activeDriver = null;
        onEnded?.(reason === 'done');
        if (!record || recorded) return;
        recorded = true;
        this.account.addMetaItems(TOURS_META_KEY, tour.id);
      },
    });
    this.activeDriver = activeDriver;
    activeDriver.drive();
    return true;
  }
}

/** Owner-writable `meta` list that holds the ids of the tours the user already saw. */
const TOURS_META_KEY = 'tours';

const hasAnyTarget = (tour: Tour): boolean =>
  tour.steps.some((step) => document.querySelector(selectorOf(step.target)) !== null);

const selectorOf = (target: string): string => `[data-tour="${target}"]`;
