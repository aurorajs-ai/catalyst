import { inject, InjectionToken, Service, signal, type Signal } from '@angular/core';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { driver, type Config, type Driver } from 'driver.js';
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
  private running = false;

  /** Tour of the screen on display, `null` when it has none. Offered by the help action. */
  readonly currentTour: Signal<Tour | null> = this._currentTour.asReadonly();

  /** A screen's loader declares its tour on enter and clears it (`null`) on leave. */
  register(tour: Tour | null): void {
    this._currentTour.set(tour);
  }

  /** Starts the tour on the user's first visit; `false` when it did not start. */
  startIfUnseen(tour: Tour): boolean {
    // No account (not loaded yet, or anonymous): the seen list is unknown, so never guess.
    if (this.account.accountId() === null) return false;
    if (this.seen().includes(tour.id)) return false;
    return this.run(tour, true);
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
    this.createDriver({
      steps,
      // driver.js calls this on finish AND on close.
      onDestroyed: () => {
        this.running = false;
        if (!record || recorded) return;
        recorded = true;
        this.account.addMetaItems(TOURS_META_KEY, tour.id);
      },
    }).drive();
    return true;
  }
}

/** Owner-writable `meta` list that holds the ids of the tours the user already saw. */
const TOURS_META_KEY = 'tours';

const selectorOf = (target: string): string => `[data-tour="${target}"]`;
