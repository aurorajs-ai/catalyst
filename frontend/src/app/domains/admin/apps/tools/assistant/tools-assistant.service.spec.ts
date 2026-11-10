import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { CurrentAccountService } from '@aurora/modules/authentication';
import {
  GuidedActionRunner,
  ManualHelpService,
  manualSearchQuery,
  TourRunnerService,
} from '@aurora/modules/manual';
import { TranslocoService } from '@jsverse/transloco';
import {
  ToolsAssistantConversationFeedbackEnum as Feedback,
  ToolsAssistantConversationFeedbackReasonEnum as Reason,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { NEVER, of, Subject, throwError, type Observable } from 'rxjs';
import { vi } from 'vitest';
import {
  rateAssistantAnswerAssistantConversationMutation,
  reportAssistantActionAssistantConversationMutation,
} from '../assistant-conversation/data-access';
import {
  askAssistantAssistantUsageMutation,
  getAssistantStatusAssistantUsageQuery,
} from '../assistant-usage/data-access';
import { ToolsAssistantService, type ToolsGuidedAction } from './tools-assistant.service';

const ACTION: ToolsGuidedAction = {
  actionId: 'iam.account.open',
  label: 'Open accounts',
  route: '/iam/account',
  kind: 'open',
  tourId: 'iam.account.list',
};

const ANSWER = {
  turnId: 'turn-1',
  answer: 'Open the accounts screen.',
  coverage: 'ANSWERED',
  citations: [{ sectionId: 'iam.account.intro', chapterId: 'iam.account', title: 'Accounts' }],
  actions: [ACTION],
};

interface Options {
  /** Current router url, query string and fragment included. */
  url?: string;
  permitted?: boolean;
  available?: boolean;
  accountId?: string | null;
}

function setup(options: Options = {}) {
  const accountId = signal<string | null>(
    options.accountId === undefined ? 'a1' : options.accountId,
  );
  const permitted = signal(options.permitted ?? true);
  const isTourRunning = signal(false);
  const query = vi.fn((request: { query: unknown }): Observable<unknown> =>
    request.query === getAssistantStatusAssistantUsageQuery
      ? of({
          data: {
            toolsGetAssistantStatusAssistantUsage: { isAvailable: options.available ?? true },
          },
        })
      : of({ data: { manualSearch: [{ id: 'iam.account.intro' }, { id: 'iam.role.intro' }] } }),
  );
  const mutate = vi.fn(
    (request: {
      mutation: unknown;
      variables: { payload: Record<string, unknown> };
    }): Observable<unknown> =>
      request.mutation === askAssistantAssistantUsageMutation
        ? of({ data: { toolsAskAssistantAssistantUsage: ANSWER } })
        : of({ data: { toolsRateAssistantAnswerAssistantConversation: true } }),
  );
  const run = vi.fn(
    (_action: unknown, _options?: { withTour?: boolean; onTourCompleted?: () => void }) =>
      Promise.resolve(true),
  );
  const openHelp = vi.fn();

  TestBed.configureTestingModule({
    providers: [
      { provide: Apollo, useValue: { query, mutate } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId,
          hasPermission: (key: string) => permitted() && key === 'tools.assistant.ask',
        },
      },
      { provide: TranslocoService, useValue: { getActiveLang: () => 'en' } },
      { provide: Router, useValue: { url: options.url ?? '/tools/key-value' } },
      { provide: ManualHelpService, useValue: { openHelp } },
      { provide: GuidedActionRunner, useValue: { run } },
      { provide: TourRunnerService, useValue: { isTourRunning } },
    ],
  });
  return {
    service: TestBed.inject(ToolsAssistantService),
    accountId,
    permitted,
    isTourRunning,
    query,
    mutate,
    run,
    openHelp,
  };
}

const mutationsOf = (mutate: ReturnType<typeof setup>['mutate'], mutation: unknown) =>
  mutate.mock.calls.filter(([request]) => request.mutation === mutation);

describe('ToolsAssistantService', () => {
  afterEach(() => TestBed.resetTestingModule());

  describe('availability', () => {
    it('is available only with the permission and the switch on', () => {
      const { service } = setup();
      expect(service.isAvailable()).toBe(false);

      service.loadStatus();

      expect(service.isAvailable()).toBe(true);
    });

    it('is unavailable when the status says the switch is off', () => {
      const { service } = setup({ available: false });

      service.loadStatus();

      expect(service.isAvailable()).toBe(false);
    });

    it('is unavailable without the permission, and does not even ask for the status', () => {
      const { service, query } = setup({ permitted: false });

      service.loadStatus();

      expect(service.isAvailable()).toBe(false);
      expect(query).not.toHaveBeenCalled();
    });

    it('is unavailable when the permission is revoked even after the status said yes', () => {
      const { service, permitted } = setup();
      service.loadStatus();

      permitted.set(false);

      expect(service.isAvailable()).toBe(false);
    });

    it('is unavailable when the status request fails', () => {
      const { service, query } = setup();
      query.mockReturnValueOnce(throwError(() => new Error('forbidden')));

      service.loadStatus();

      expect(service.isAvailable()).toBe(false);
    });

    it('drops the conversation when the account changes', () => {
      const { service, accountId } = setup();
      service.loadStatus();
      service.ask('How do I create an account?');
      expect(service.messages()).toHaveLength(2);

      accountId.set('a2');
      service.loadStatus();

      expect(service.messages()).toEqual([]);
      expect(service.isOpen()).toBe(false);
    });
  });

  describe('new conversation', () => {
    const conversationIds = (mutate: ReturnType<typeof setup>['mutate']) =>
      mutationsOf(mutate, askAssistantAssistantUsageMutation).map(
        ([request]) => request.variables.payload['conversationId'],
      );

    it('empties the messages and sends the next question under another conversation id', () => {
      const { service, mutate } = setup();
      service.loadStatus();
      service.ask('How do I create an account?');
      expect(service.messages()).toHaveLength(2);

      service.newConversation();
      expect(service.messages()).toEqual([]);
      service.ask('And a role?');

      const [first, second] = conversationIds(mutate);
      expect(second).toEqual(expect.any(String));
      expect(second).not.toBe(first);
    });

    it('keeps the assistant on and the chat open, and does not ask the status again', () => {
      const { service, query } = setup();
      service.loadStatus();
      service.open();
      const statusCalls = () =>
        query.mock.calls.filter(
          ([request]) => request.query === getAssistantStatusAssistantUsageQuery,
        ).length;
      const before = statusCalls();

      service.newConversation();

      expect(service.isAvailable()).toBe(true);
      expect(service.isOpen()).toBe(true);
      expect(statusCalls()).toBe(before);
    });
  });

  describe('visibility', () => {
    it('hides while a tour runs and comes back with the same open state', () => {
      const { service, isTourRunning } = setup();
      service.loadStatus();
      service.open();
      expect(service.isVisible()).toBe(true);

      isTourRunning.set(true);
      expect(service.isVisible()).toBe(false);
      expect(service.isOpen()).toBe(true);

      isTourRunning.set(false);
      expect(service.isVisible()).toBe(true);
      expect(service.isOpen()).toBe(true);
    });

    it('comes back collapsed when it was collapsed before the tour', () => {
      const { service, isTourRunning } = setup();
      service.loadStatus();

      isTourRunning.set(true);
      isTourRunning.set(false);

      expect(service.isVisible()).toBe(true);
      expect(service.isOpen()).toBe(false);
    });

    it('toggle and collapse change only the open state', () => {
      const { service } = setup();
      service.toggle();
      expect(service.isOpen()).toBe(true);
      service.collapse();
      expect(service.isOpen()).toBe(false);
    });
  });

  describe('ask', () => {
    it('sends the path of the open screen as route, without query string or fragment', () => {
      const { service, query } = setup({ url: '/iam/role/edit/1?tab=permissions#top' });

      service.ask('How do I give a role permissions?');

      expect(query.mock.calls[0][0]).toMatchObject({
        variables: { route: '/iam/role/edit/1' },
      });
    });

    it('searches the manual and sends the found section ids with the language and conversation', () => {
      const { service, query, mutate } = setup();

      service.ask('  How do I create an account? ');

      expect(query.mock.calls[0][0]).toMatchObject({
        query: manualSearchQuery,
        variables: {
          lang: 'en',
          query: 'How do I create an account?',
          isFailureLogged: false,
          route: '/tools/key-value',
        },
      });
      const [request] = mutationsOf(mutate, askAssistantAssistantUsageMutation)[0];
      expect(request.variables.payload).toMatchObject({
        lang: 'en',
        question: 'How do I create an account?',
        sectionIds: ['iam.account.intro', 'iam.role.intro'],
      });
      expect(request.variables.payload['conversationId']).toEqual(expect.any(String));
    });

    it('keeps the same conversation id across questions', () => {
      const { service, mutate } = setup();

      service.ask('first');
      service.ask('second');

      const ids = mutationsOf(mutate, askAssistantAssistantUsageMutation).map(
        ([request]) => request.variables.payload['conversationId'],
      );
      expect(ids[0]).toBe(ids[1]);
    });

    it('stores the question and the answer with citations, actions and turn id', () => {
      const { service } = setup();

      service.ask('How do I create an account?');

      const [question, answer] = service.messages();
      expect(question).toMatchObject({ role: 'user', text: 'How do I create an account?' });
      expect(answer).toMatchObject({
        role: 'assistant',
        text: ANSWER.answer,
        turnId: 'turn-1',
        citations: ANSWER.citations,
        actions: [ACTION],
        rating: null,
      });
    });

    it('ignores a blank question and a question asked while another is pending', () => {
      const { service, query } = setup();
      query.mockReturnValue(NEVER);

      service.ask('   ');
      expect(service.messages()).toEqual([]);

      service.ask('first');
      service.ask('second');
      expect(service.messages()).toHaveLength(1);
    });

    it('shows the reading step as running while pending, and clears it when done', () => {
      const { service, query } = setup();
      const search = new Subject<unknown>();
      query.mockReturnValue(search);

      service.ask('How do I create an account?');
      expect(service.isPending()).toBe(true);
      expect(service.steps()).toEqual([
        { key: 'ReadingManual', status: 'running' },
        { key: 'WritingAnswer', status: 'pending' },
      ]);

      search.next({ data: { manualSearch: [{ id: 's1' }] } });
      search.complete();
      expect(service.isPending()).toBe(false);
      expect(service.steps()).toEqual([]);
    });

    it('moves to the writing step once the manual was read', () => {
      const { service, mutate } = setup();
      mutate.mockReturnValue(NEVER);

      service.ask('How do I create an account?');

      expect(service.steps()).toEqual([
        { key: 'ReadingManual', status: 'done' },
        { key: 'WritingAnswer', status: 'running' },
      ]);
    });

    it('stops pending when the provider fails, keeping the question', () => {
      const { service, mutate } = setup();
      mutate.mockReturnValue(throwError(() => new Error('quota')));

      service.ask('How do I create an account?');

      expect(service.isPending()).toBe(false);
      expect(service.steps()).toEqual([]);
      expect(service.messages().map((message) => message.role)).toEqual(['user']);
    });

    it('stops pending when the manual search fails and never asks the provider', () => {
      const { service, query, mutate } = setup();
      query.mockReturnValue(throwError(() => new Error('down')));

      service.ask('How do I create an account?');

      expect(service.isPending()).toBe(false);
      expect(mutate).not.toHaveBeenCalled();
    });
  });

  describe('rating', () => {
    it('sends USEFUL without a reason and records the rating', () => {
      const { service, mutate } = setup();
      service.ask('q');

      service.rateUseful('turn-1');

      expect(mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)).toEqual([
        [
          {
            mutation: rateAssistantAnswerAssistantConversationMutation,
            variables: { payload: { id: 'turn-1', feedback: Feedback.USEFUL } },
          },
        ],
      ]);
      expect(service.messages()[1].rating).toEqual({ feedback: Feedback.USEFUL });
    });

    it('sends NOT_USEFUL with its reason', () => {
      const { service, mutate } = setup();
      service.ask('q');

      service.rateNotUseful('turn-1', Reason.INCORRECT);

      expect(
        mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)[0][0],
      ).toMatchObject({
        variables: {
          payload: {
            id: 'turn-1',
            feedback: Feedback.NOT_USEFUL,
            feedbackReason: Reason.INCORRECT,
          },
        },
      });
      expect(service.messages()[1].rating).toEqual({
        feedback: Feedback.NOT_USEFUL,
        reason: Reason.INCORRECT,
      });
    });

    it('sends the rating of an answer only once', () => {
      const { service, mutate } = setup();
      service.ask('q');

      service.rateUseful('turn-1');
      service.rateUseful('turn-1');
      service.rateNotUseful('turn-1', Reason.UNCLEAR);

      expect(mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)).toHaveLength(1);
    });

    it('does not send a second rating while the first is in flight', () => {
      const { service, mutate } = setup();
      service.ask('q');
      mutate.mockReturnValue(NEVER);

      service.rateUseful('turn-1');
      service.rateUseful('turn-1');

      expect(mutationsOf(mutate, rateAssistantAnswerAssistantConversationMutation)).toHaveLength(1);
    });

    it('leaves the answer unrated when the request fails, so the user can try again', () => {
      const { service, mutate } = setup();
      service.ask('q');
      mutate.mockReturnValueOnce(throwError(() => new Error('down')));

      service.rateUseful('turn-1');
      expect(service.messages()[1].rating).toBeNull();

      service.rateUseful('turn-1');
      expect(service.messages()[1].rating).toEqual({ feedback: Feedback.USEFUL });
    });

    it('ignores a rating for an unknown turn', () => {
      const { service, mutate } = setup();

      service.rateUseful('nope');

      expect(mutate).not.toHaveBeenCalled();
    });
  });

  describe('actions and citations', () => {
    it('runs the framework runner with the action mapped to its declaration and the tour choice', async () => {
      const { service, run } = setup();
      service.ask('q');

      await service.runAction('turn-1', ACTION, true);
      await service.runAction('turn-1', ACTION, false);

      const declared = {
        id: ACTION.actionId,
        route: ACTION.route,
        kind: ACTION.kind,
        tourId: ACTION.tourId,
      };
      expect(run.mock.calls.map(([action, options]) => [action, options?.withTour])).toEqual([
        [declared, true],
        [declared, false],
      ]);
    });

    it('reports the opened action on the turn only when the runner resolves true', async () => {
      const { service, run, mutate } = setup();
      service.ask('q');
      mutate.mockClear();

      run.mockResolvedValueOnce(false);
      await service.runAction('turn-1', ACTION, false);
      expect(mutationsOf(mutate, reportAssistantActionAssistantConversationMutation)).toEqual([]);

      await service.runAction('turn-1', ACTION, false);
      expect(mutationsOf(mutate, reportAssistantActionAssistantConversationMutation)).toEqual([
        [
          {
            mutation: reportAssistantActionAssistantConversationMutation,
            variables: { payload: { id: 'turn-1', openedActionId: ACTION.actionId } },
          },
        ],
      ]);
    });

    it('reports the completed tour through onTourCompleted, and only then', async () => {
      const { service, run, mutate } = setup();
      service.ask('q');
      await service.runAction('turn-1', ACTION, true);
      const reportedByRunAction = mutationsOf(
        mutate,
        reportAssistantActionAssistantConversationMutation,
      ).map(([request]) => request.variables.payload);
      expect(reportedByRunAction.some((payload) => payload['isTourCompleted'])).toBe(false);
      mutate.mockClear();

      run.mock.calls[0][1]?.onTourCompleted?.();

      expect(mutationsOf(mutate, reportAssistantActionAssistantConversationMutation)).toEqual([
        [
          {
            mutation: reportAssistantActionAssistantConversationMutation,
            variables: {
              payload: { id: 'turn-1', openedActionId: ACTION.actionId, isTourCompleted: true },
            },
          },
        ],
      ]);
    });

    it('sends no mutation other than the two reports when running an action', async () => {
      const { service, run, mutate } = setup();
      service.ask('q');
      mutate.mockClear();

      await service.runAction('turn-1', ACTION, true);
      run.mock.calls[0][1]?.onTourCompleted?.();

      expect(mutate).toHaveBeenCalledTimes(2);
      for (const [request] of mutate.mock.calls) {
        expect(request.mutation).toBe(reportAssistantActionAssistantConversationMutation);
      }
    });

    it('shows the preparing step while the runner works, then clears it', async () => {
      const { service, run } = setup();
      let finish: () => void = () => undefined;
      run.mockReturnValue(new Promise<boolean>((resolve) => (finish = () => resolve(true))));

      const done = service.runAction('turn-1', ACTION, true);
      expect(service.steps()).toEqual([
        { key: 'PreparingAction', status: 'running' },
        { key: 'StartingTour', status: 'pending' },
      ]);

      finish();
      await done;
      expect(service.steps()).toEqual([]);
    });

    it('omits the tour step for an action with no tour', async () => {
      const { service, run } = setup();
      run.mockReturnValue(new Promise<boolean>(() => undefined));

      void service.runAction('turn-1', { ...ACTION, tourId: null }, true);

      expect(service.steps().map((step) => step.key)).toEqual(['PreparingAction']);
    });

    it('omits the tour step when the user chose no guide, even if the action has a tour', async () => {
      const { service, run } = setup();
      run.mockReturnValue(new Promise<boolean>(() => undefined));

      void service.runAction('turn-1', ACTION, false);

      expect(service.steps().map((step) => step.key)).toEqual(['PreparingAction']);
    });

    it('opens the help sheet on the chapter and the section of a citation', () => {
      const { service, openHelp } = setup();

      service.openCitation(ANSWER.citations[0]);

      expect(openHelp).toHaveBeenCalledExactlyOnceWith('iam.account', 'iam.account.intro');
    });
  });
});
