import { inject, Service } from '@angular/core';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  Router,
} from '@angular/router';
import { ManualService, TourRunnerService } from '@aurora/modules/manual';
import type { ToolsAssistantAction } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { filter } from 'rxjs';
import { reportAssistantActionAssistantConversationMutation } from '../assistant-conversation/data-access';

/** An action the backend already validated against the screen declarations (D8). */
export type ToolsGuidedAction = Pick<
  ToolsAssistantAction,
  'actionId' | 'label' | 'route' | 'kind' | 'tourId'
>;

/** How long to wait for the list's create control before giving up on opening the form. */
const CREATE_CONTROL_TIMEOUT_MS = 5000;

/**
 * Runs a validated guided action of the assistant: navigates to its screen, opens the creation
 * form for `create`, and starts the tour the declaration names when the user chose the guide. It
 * never saves anything: the only
 * mutation it sends is the turn's report (D14), which is the reporting channel, not a business write.
 *
 * @rule BR-TOOLS-ASSISTANT-USAGE-002 — it only navigates, opens the creation form and starts the
 *   tour; it never submits or saves a form.
 */
@Service()
export class ToolsGuidedActionRunner {
  private readonly router = inject(Router);
  private readonly tours = inject(TourRunnerService);
  private readonly manual = inject(ManualService);
  private readonly apollo = inject(Apollo);

  /**
   * Resolves once the screen is open (and the form, for `create`); the tour, only when `withTour`,
   * runs on its own.
   */
  async run(action: ToolsGuidedAction, turnId: string, withTour: boolean): Promise<void> {
    // `navigate` resolves `false` both for a refused navigation and for a same-URL one (ignored by
    // default), so being already on the screen is as good as having arrived.
    if (!(await this.router.navigate([action.route])) && !this.isOnRoute(action.route)) return;

    if (action.kind === 'create') await this.openCreation();

    this.report({ id: turnId, openedActionId: action.actionId });
    if (withTour) this.startTour(action, turnId);
  }

  /**
   * The generated list carries its create control as `data-tour="<bc>.<module>.main-action"`:
   * a link to `new` in view mode, a button that opens the dialog in dialog mode. Activating it is
   * what the user would do, so one path serves both modes.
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

  private startTour(action: ToolsGuidedAction, turnId: string): void {
    const tour = action.tourId ? this.manual.tourById(action.tourId) : null;
    if (!tour) return;
    this.tours.replayWhenRendered(tour, (completed) => {
      if (completed) {
        this.report({ id: turnId, openedActionId: action.actionId, isTourCompleted: true });
      }
    });
  }

  private report(payload: { id: string; openedActionId: string; isTourCompleted?: boolean }): void {
    // Fire and forget: the global error link reports a failure; this is only telemetry.
    this.apollo
      .mutate({
        mutation: reportAssistantActionAssistantConversationMutation,
        variables: { payload },
      })
      .subscribe({ error: () => undefined });
  }
}

const CREATE_CONTROL_SELECTOR = '[data-tour$=".main-action"]';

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
