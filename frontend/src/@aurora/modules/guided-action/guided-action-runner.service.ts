import { inject, Injector, Service } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';
import { filter, firstValueFrom, timeout } from 'rxjs';
import { AssistedFormService } from '../assisted-form';
import { TourRunnerService } from '../manual/manual-tour-runner.service';
import type { ManualIndexAction } from '../manual/manual.graphql';
import { ManualService } from '../manual/manual.service';

/** A declared guided action, as the manual index carries it. */
export type GuidedAction = Pick<
  ManualIndexAction,
  'id' | 'route' | 'kind' | 'tourId' | 'detailMode'
>;

export interface GuidedActionRunOptions {
  /** Start the tour the declaration names once the screen is open. */
  withTour?: boolean;
  /**
   * Values the assistant proposed for the creation form, written once the form registers with the
   * assisted-form registry. Only the assistant chat passes them; the palette never does.
   */
  prefill?: { field: string; value: string }[];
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
 * @rule BR-TOOLS-ASSISTANT-USAGE-004 — it navigates, opens the creation form, writes the prefill of
 *   the action into it and starts the tour; it never submits or saves a form.
 */
@Service()
export class GuidedActionRunner {
  private readonly router = inject(Router);
  private readonly tours = inject(TourRunnerService);
  private readonly manual = inject(ManualService);
  private readonly assistedForm = inject(AssistedFormService);
  /** Created once: each `toObservable` call leaves an effect in the root injector. */
  private readonly isFormOpen$ = toObservable(this.assistedForm.isOpen, {
    injector: inject(Injector),
  });

  /**
   * Resolves `true` once the screen is open (and the form, for `create`; an own-page module is
   * opened directly at `<route>/new`), `false` when the
   * navigation was refused. The tour, only with `withTour`, runs on its own afterwards.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-004 — navigation, form opening and prefill only; nothing is
   *   saved.
   */
  async run(action: GuidedAction, options: GuidedActionRunOptions = {}): Promise<boolean> {
    // The module declares (`front.detailMode`) whether its form is a page of its own: go straight to
    // it, so the list never renders for nothing. Any other value keeps the list-then-click path.
    const opensOwnPage = action.kind === 'create' && action.detailMode === 'view';
    const target = opensOwnPage ? `${action.route}/new` : action.route;

    // `navigate` resolves `false` both for a refused navigation and for a same-URL one (ignored by
    // default), so being already on the screen is as good as having arrived.
    if (!(await this.router.navigate([target])) && !this.isOnRoute(target)) {
      return false;
    }

    if (action.kind === 'create') {
      if (!opensOwnPage) await this.openCreation();
      if (options.prefill?.length) await this.prefillForm(action.id, options.prefill);
    }

    if (options.withTour) this.startTour(action, options.onTourCompleted);
    return true;
  }

  /**
   * The generated list carries its create control as `data-tour="<bc>.<module>.main-action"`:
   * a link to `new` in view mode, a button that opens the dialog in dialog mode. Activating it is
   * what the user would do, so one path serves both modes.
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-004 — it clicks the control that opens the form and stops there.
   */
  private async openCreation(): Promise<void> {
    const control = await waitForElement(CREATE_CONTROL_SELECTOR);
    if (!control) return;
    control.click();
    // A link starts its navigation synchronously: the tour must wait for it, because the help
    // panel re-registers the tour of the screen it lands on. A dialog button starts none.
    if (this.router.getCurrentNavigation()) await this.navigationEnded();
  }

  /**
   * The form registers after its route or dialog renders, so the slot is awaited, bounded by the
   * same timeout as the create control. When nothing registers nothing is written: one warning
   * names the action, with no retry (the cause is a form without its registration, fixed there).
   *
   * @rule BR-TOOLS-ASSISTANT-USAGE-004 — writes only through the registry's validated patch.
   */
  private async prefillForm(
    actionId: string,
    prefill: { field: string; value: string }[],
  ): Promise<void> {
    try {
      await firstValueFrom(
        this.isFormOpen$.pipe(filter(Boolean), timeout({ first: CREATE_CONTROL_TIMEOUT_MS })),
      );
    } catch {
      console.warn(`Guided action ${actionId}: no form registered, its prefill was not written.`);
      return;
    }
    this.assistedForm.patch(prefill);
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
