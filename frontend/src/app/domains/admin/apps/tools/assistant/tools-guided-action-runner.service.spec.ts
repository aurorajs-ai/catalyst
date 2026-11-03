import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { ManualService, TourRunnerService, type Tour } from '@aurora/modules/manual';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import { vi } from 'vitest';
import { reportAssistantActionAssistantConversationMutation } from '../assistant-conversation/data-access';
import {
  ToolsGuidedActionRunner,
  type ToolsGuidedAction,
} from './tools-guided-action-runner.service';

const TOUR: Tour = {
  id: 'iam.account.list',
  title: 'Accounts',
  screen: null,
  steps: [{ target: 'iam.account.table', title: 'Table', text: 'The table' }],
};

const OPEN: ToolsGuidedAction = {
  actionId: 'iam.account.open',
  label: 'Open accounts',
  route: '/iam/account',
  kind: 'open',
  tourId: 'iam.account.list',
};

const CREATE: ToolsGuidedAction = {
  actionId: 'iam.account.create',
  label: 'Create an account',
  route: '/iam/account',
  kind: 'create',
  tourId: 'iam.account.list',
};

const TURN_ID = 'turn-1';

/** The generated list carries its create control as `data-tour="<bc>.<module>.main-action"`. */
function mountMainAction(tag: 'a' | 'button'): { clicked: ReturnType<typeof vi.fn> } {
  const element = document.createElement(tag);
  element.setAttribute('data-tour', 'iam.account.main-action');
  const clicked = vi.fn();
  element.addEventListener('click', clicked);
  document.body.append(element);
  return { clicked };
}

function setup(options: { navigated?: boolean; alreadyOnRoute?: boolean } = {}) {
  const order: string[] = [];
  const events = new Subject<unknown>();
  let navigating = false;
  let resolveNavigation: (value: boolean) => void = () => undefined;
  const navigate = vi.fn(() => {
    order.push('navigate');
    return options.navigated === undefined
      ? new Promise<boolean>((resolve) => (resolveNavigation = resolve))
      : Promise.resolve(options.navigated);
  });
  const replayWhenRendered = vi.fn((_tour: Tour, _onEnded?: (completed: boolean) => void) => {
    order.push('tour');
  });
  const mutate = vi.fn((_options: unknown) => of({}));
  const tourById = vi.fn((id: string) => (id === TOUR.id ? TOUR : null));

  TestBed.configureTestingModule({
    providers: [
      {
        provide: Router,
        useValue: {
          navigate,
          events,
          createUrlTree: (commands: string[]) => commands,
          isActive: () => options.alreadyOnRoute ?? false,
          getCurrentNavigation: () => (navigating ? {} : null),
        },
      },
      { provide: TourRunnerService, useValue: { replayWhenRendered } },
      { provide: ManualService, useValue: { tourById } },
      { provide: Apollo, useValue: { mutate } },
    ],
  });
  return {
    runner: TestBed.inject(ToolsGuidedActionRunner),
    navigate,
    replayWhenRendered,
    mutate,
    order,
    events,
    setNavigating: (value: boolean) => (navigating = value),
    resolveNavigation: (value = true) => resolveNavigation(value),
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve));

describe('ToolsGuidedActionRunner', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it('navigates to the declared route for an `open` action', async () => {
    const { runner, navigate } = setup({ navigated: true });

    await runner.run(OPEN, TURN_ID, true);

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account']);
  });

  it('starts the declared tour only after the navigation resolved', async () => {
    const { runner, replayWhenRendered, resolveNavigation } = setup();

    const done = runner.run(OPEN, TURN_ID, true);
    await flush();
    expect(replayWhenRendered).not.toHaveBeenCalled();

    resolveNavigation(true);
    await done;

    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered.mock.calls[0][0]).toBe(TOUR);
  });

  it('starts no tour when the action declares none', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run({ ...OPEN, tourId: null }, TURN_ID, true);

    expect(replayWhenRendered).not.toHaveBeenCalled();
  });

  it('starts no tour when the declared tour is not in the manual index', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run({ ...OPEN, tourId: 'unknown.tour' }, TURN_ID, true);

    expect(replayWhenRendered).not.toHaveBeenCalled();
  });

  it('does nothing else when the navigation is refused on another screen', async () => {
    const { runner, replayWhenRendered, mutate } = setup({
      navigated: false,
      alreadyOnRoute: false,
    });

    await runner.run(OPEN, TURN_ID, true);

    expect(replayWhenRendered).not.toHaveBeenCalled();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('for `create` in view mode activates the list control that links to the creation route', async () => {
    const { clicked } = mountMainAction('a');
    const { runner, navigate, order } = setup({ navigated: true });

    await runner.run(CREATE, TURN_ID, true);

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/iam/account']);
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['navigate', 'tour']);
  });

  it('for `create` in view mode starts the tour only after the creation navigation ended', async () => {
    const { clicked } = mountMainAction('a');
    const { runner, order, events, setNavigating, replayWhenRendered } = setup({
      navigated: true,
    });
    document.querySelector('a')?.addEventListener('click', () => {
      order.push('click');
      setNavigating(true);
    });

    const done = runner.run(CREATE, TURN_ID, true);
    await flush();
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).not.toHaveBeenCalled();

    order.push('navigationEnd');
    events.next(new NavigationEnd(1, '/iam/account/new', '/iam/account/new'));
    await done;

    expect(order).toEqual(['navigate', 'click', 'navigationEnd', 'tour']);
  });

  it('for `create` in dialog mode starts the tour without waiting for a navigation', async () => {
    mountMainAction('button');
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run(CREATE, TURN_ID, true);

    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('continues when the router refuses a navigation to the screen it is already on', async () => {
    const { runner, replayWhenRendered, mutate } = setup({
      navigated: false,
      alreadyOnRoute: true,
    });

    await runner.run(OPEN, TURN_ID, true);

    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledTimes(1);
  });

  it('creates from the screen it is already on', async () => {
    const { clicked } = mountMainAction('button');
    const { runner, replayWhenRendered } = setup({ navigated: false, alreadyOnRoute: true });

    await runner.run(CREATE, TURN_ID, true);

    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('for `create` in dialog mode activates the list control that opens the dialog', async () => {
    const { clicked } = mountMainAction('button');
    const { runner } = setup({ navigated: true });

    await runner.run(CREATE, TURN_ID, true);

    expect(clicked).toHaveBeenCalledTimes(1);
  });

  it('waits for the create control to render before activating it and starting the tour', async () => {
    const { runner, replayWhenRendered } = setup({ navigated: true });

    const done = runner.run(CREATE, TURN_ID, true);
    await flush();
    expect(replayWhenRendered).not.toHaveBeenCalled();

    const { clicked } = mountMainAction('button');
    await done;

    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('gives up on a create control that never renders, still starting the tour', async () => {
    vi.useFakeTimers();
    const { runner, replayWhenRendered } = setup({ navigated: true });

    const done = runner.run(CREATE, TURN_ID, true);
    await vi.advanceTimersByTimeAsync(10_000);
    await done;

    expect(replayWhenRendered).toHaveBeenCalledTimes(1);
  });

  it('reports the opened action on the turn', async () => {
    const { runner, mutate } = setup({ navigated: true });

    await runner.run(OPEN, TURN_ID, true);

    expect(mutate).toHaveBeenCalledExactlyOnceWith({
      mutation: reportAssistantActionAssistantConversationMutation,
      variables: { payload: { id: TURN_ID, openedActionId: OPEN.actionId } },
    });
  });

  it('reports the completed tour afterwards, and nothing when the user closed it', async () => {
    const { runner, mutate, replayWhenRendered } = setup({ navigated: true });
    await runner.run(OPEN, TURN_ID, true);
    mutate.mockClear();

    replayWhenRendered.mock.calls[0][1]?.(false);
    expect(mutate).not.toHaveBeenCalled();

    replayWhenRendered.mock.calls[0][1]?.(true);
    expect(mutate).toHaveBeenCalledExactlyOnceWith({
      mutation: reportAssistantActionAssistantConversationMutation,
      variables: {
        payload: { id: TURN_ID, openedActionId: OPEN.actionId, isTourCompleted: true },
      },
    });
  });

  it('without the guide opens the screen and reports it, but starts no declared tour', async () => {
    const { runner, replayWhenRendered, mutate } = setup({ navigated: true });

    await runner.run(OPEN, TURN_ID, false);

    expect(replayWhenRendered).not.toHaveBeenCalled();
    expect(mutate).toHaveBeenCalledExactlyOnceWith({
      mutation: reportAssistantActionAssistantConversationMutation,
      variables: { payload: { id: TURN_ID, openedActionId: OPEN.actionId } },
    });
  });

  it('without the guide still opens the creation form for `create`', async () => {
    const { clicked } = mountMainAction('button');
    const { runner, replayWhenRendered } = setup({ navigated: true });

    await runner.run(CREATE, TURN_ID, false);

    expect(clicked).toHaveBeenCalledTimes(1);
    expect(replayWhenRendered).not.toHaveBeenCalled();
  });

  it('never calls a mutation other than the turn report', async () => {
    mountMainAction('button');
    const { runner, mutate, replayWhenRendered } = setup({ navigated: true });

    await runner.run(CREATE, TURN_ID, true);
    replayWhenRendered.mock.calls[0][1]?.(true);

    expect(mutate).toHaveBeenCalledTimes(2);
    for (const [call] of mutate.mock.calls) {
      expect(call).toMatchObject({ mutation: reportAssistantActionAssistantConversationMutation });
    }
  });
});
