import { inject, Service } from '@angular/core';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';
import { filter } from 'rxjs';
import { TourRunnerService } from './manual-tour-runner.service';
import type { ManualIndexAction } from './manual.graphql';
import { ManualService } from './manual.service';

/** A declared guided action, as the manual index carries it. */
export type GuidedAction = Pick<ManualIndexAction, 'id' | 'route' | 'kind' | 'tourId'>;

export interface GuidedActionRunOptions {
  /** Start the tour the declaration names once the screen is open. */
  withTour?: boolean;
  /** Called when the user finishes the tour (not when they close it early). */
  onTourCompleted?: () => void;
}

/** How long to wait for the list's create control before giving up on opening the form. */
const CREATE_CONTROL_TIMEOUT_MS = 5000;

const CREATE_CONTROL_SELECTOR = '[data-tour$=".main-action"]';

/**
 * Runs a declared guided action for any part of the application that shows actions: navigates to
 * its screen, opens the creation form for `create`, and starts the declared tour only when the
 * caller asks. It sends no request: reporting what happened is the caller's concern.
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-002 — it only navigates, opens the creation form and starts the
 *   tour; it never submits or saves a form.
 */
@Service()
export class GuidedActionRunner {
  private readonly router = inject(Router);
  private readonly tours = inject(TourRunnerService);
  private readonly manual = inject(ManualService);

  /**
   * Resolves `true` once the screen is open (and the form, for `create`), `false` when the
   * navigation was refused. The tour, only with `withTour`, runs on its own afterwards.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-002 — navigation and form opening only; nothing is saved.
   */
  async run(action: GuidedAction, options: GuidedActionRunOptions = {}): Promise<boolean> {
    // `navigate` resolves `false` both for a refused navigation and for a same-URL one (ignored by
    // default), so being already on the screen is as good as having arrived.
    if (!(await this.router.navigate([action.route])) && !this.isOnRoute(action.route)) {
      return false;
    }

    if (action.kind === 'create') await this.openCreation();

    if (options.withTour) this.startTour(action, options.onTourCompleted);
    return true;
  }

  /**
   * The generated list carries its create control as `data-tour="<bc>.<module>.main-action"`:
   * a link to `new` in view mode, a button that opens the dialog in dialog mode. Activating it is
   * what the user would do, so one path serves both modes.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-002 — it clicks the control that opens the form and stops there.
   */
  private async openCreation(): Promise<void> {
    const control = await waitForElement(CREATE_CONTROL_SELECTOR);
    if (!control) return;
    control.click();
    // A link starts its navigation synchronously: the tour must wait for it, because the help
    // panel re-registers the tour of the screen it lands on. A dialog button starts none.
    if (this.router.getCurrentNavigation()) await this.navigationEnded();
  }

  private isOnRoute(route: string): boolean {
    return this.router.isActive(this.router.createUrlTree([route]), {
      paths: 'exact',
      queryParams: 'ignored',
      fragment: 'ignored',
      matrixParams: 'ignored',
    });
  }

  private navigationEnded(): Promise<void> {
    return new Promise((resolve) => {
      const finish = () => {
        subscription.unsubscribe();
        clearTimeout(timer);
        resolve();
      };
      const subscription = this.router.events
        .pipe(
          filter(
            (event) =>
              event instanceof NavigationEnd ||
              event instanceof NavigationCancel ||
              event instanceof NavigationError ||
              event instanceof NavigationSkipped,
          ),
        )
        .subscribe(finish);
      const timer = setTimeout(finish, CREATE_CONTROL_TIMEOUT_MS);
    });
  }

  private startTour(action: GuidedAction, onTourCompleted?: () => void): void {
    const tour = action.tourId ? this.manual.tourById(action.tourId) : null;
    if (!tour) return;
    this.tours.replayWhenRendered(tour, (completed) => {
      if (completed) onTourCompleted?.();
    });
  }
}

function waitForElement(selector: string): Promise<HTMLElement | null> {
  const found = document.querySelector<HTMLElement>(selector);
  if (found) return Promise.resolve(found);
  return new Promise((resolve) => {
    const finish = (element: HTMLElement | null) => {
      observer.disconnect();
      clearTimeout(timer);
      resolve(element);
    };
    const observer = new MutationObserver(() => {
      const element = document.querySelector<HTMLElement>(selector);
      if (element) finish(element);
    });
    const timer = setTimeout(() => finish(null), CREATE_CONTROL_TIMEOUT_MS);
    observer.observe(document.body, { childList: true, subtree: true });
  });
}
