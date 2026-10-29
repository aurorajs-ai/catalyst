import {
  afterNextRender,
  inject,
  InjectionToken,
  Injector,
  Service,
  signal,
  type Signal,
} from '@angular/core';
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
  private pendingScreen: MutationObserver | null = null;
  private pendingScope: Subscription | null = null;
  private running = false;
  private activeDriver: Pick<Driver, 'destroy'> | null = null;

  /** Tour of the screen on display, `null` when it has none. Offered by the help action. */
  readonly currentTour: Signal<Tour | null> = this._currentTour.asReadonly();

  /** A screen's loader declares its tour on enter and clears it (`null`) on leave. */
  register(tour: Tour | null): void {
    this.stopWaiting();
    // Leaving the screen ends its tour: otherwise the overlay stays over the new screen and
    // `running` blocks that screen's own tour. Counts as closed (recorded once, like a close).
    this.activeDriver?.destroy();
    this._currentTour.set(tour);
  }

  /**
   * First-visit trigger for the tour of the screen on display: starts it (`startIfUnseen`) once
   * the screen has its targets in the DOM. A screen's content can arrive after the render that
   * followed the navigation (e.g. behind `*transloco`, which waits for the scope file), so when no
   * target is there yet this observes the DOM until one appears. `register` cancels the wait.
   */
  startWhenRendered(tour: Tour): void {
    this.stopWaiting();
    if (!this.isUnseen(tour)) return;
    // The popover buttons are translated, so the `manual` scope must be loaded before the driver is.
    this.pendingScope = this.transloco
      .selectTranslation('manual')
      .pipe(take(1))
      .subscribe(() =>
        afterNextRender(
          () => {
            if (hasAnyTarget(tour)) {
              this.startIfUnseen(tour);
              return;
            }
            this.pendingScreen = new MutationObserver(() => {
              if (!hasAnyTarget(tour)) return;
              this.stopWaiting();
              this.startIfUnseen(tour);
            });
            this.pendingScreen.observe(document.body, { childList: true, subtree: true });
          },
          { injector: this.injector },
        ),
      );
  }

  /** Starts the tour on the user's first visit; `false` when it did not start. */
  startIfUnseen(tour: Tour): boolean {
    return this.isUnseen(tour) && this.run(tour, true);
  }

  /** Starts the tour from its first step whatever the user has seen; records nothing. */
  replay(tour: Tour): boolean {
    return this.run(tour, false);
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
    this.pendingScope?.unsubscribe();
    this.pendingScope = null;
    this.pendingScreen?.disconnect();
    this.pendingScreen = null;
  }

  private seen(): readonly string[] {
    return this.seenTours().filter((id): id is string => typeof id === 'string');
  }

  private run(tour: Tour, record: boolean): boolean {
    if (this.running) return false;
    // A step whose target is not on screen (e.g. hidden by a permission) is skipped.
    const steps = tour.steps
      .filter((step) => document.querySelector(selectorOf(step.target)) !== null)
      .map((step) => ({
        element: selectorOf(step.target),
        popover: { title: step.title, description: step.text },
      }));
    if (steps.length === 0) return false;

    this.running = true;
    let recorded = false;
    const activeDriver = this.createDriver({
      steps,
      prevBtnText: this.transloco.translate('manual.tour.Previous'),
      nextBtnText: this.transloco.translate('manual.tour.Next'),
      doneBtnText: this.transloco.translate('manual.tour.Done'),
      popoverClass: 'au-tour-popover',
      // driver.js calls this on finish AND on close.
      onDestroyed: () => {
        this.running = false;
        this.activeDriver = null;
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
