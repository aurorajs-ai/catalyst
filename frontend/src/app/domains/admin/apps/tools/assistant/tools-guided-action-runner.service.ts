import { inject, Service } from '@angular/core';
import { Router } from '@angular/router';
import { ManualService, TourRunnerService } from '@aurora/modules/manual';
import type { ToolsAssistantAction } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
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
 * form for `create`, and starts the tour the declaration names. It never saves anything: the only
 * mutation it sends is the turn's report (D14), which is the reporting channel, not a business write.
 */
@Service()
export class ToolsGuidedActionRunner {
  private readonly router = inject(Router);
  private readonly tours = inject(TourRunnerService);
  private readonly manual = inject(ManualService);
  private readonly apollo = inject(Apollo);

  /** Resolves once the screen is open (and the form, for `create`); the tour runs on its own. */
  async run(action: ToolsGuidedAction, turnId: string): Promise<void> {
    if (!(await this.router.navigate([action.route]))) return;

    if (action.kind === 'create') await this.openCreation();

    this.report({ id: turnId, openedActionId: action.actionId });
    this.startTour(action, turnId);
  }

  /**
   * The generated list carries its create control as `data-tour="<bc>.<module>.main-action"`:
   * a link to `new` in view mode, a button that opens the dialog in dialog mode. Activating it is
   * what the user would do, so one path serves both modes.
   */
  private async openCreation(): Promise<void> {
    const control = await waitForElement(CREATE_CONTROL_SELECTOR);
    control?.click();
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
