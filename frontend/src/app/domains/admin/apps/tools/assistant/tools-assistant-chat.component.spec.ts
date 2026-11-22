import { Dialog } from '@angular/cdk/dialog';
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { AssistedFormService } from '@aurora/modules/assisted-form';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { GuidedActionRunner } from '@aurora/modules/guided-action';
import { ManualHelpService, TourRunnerService } from '@aurora/modules/manual';
import { provideTransloco, TranslocoService, type TranslocoLoader } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { NEVER, of, type Observable } from 'rxjs';
import { vi } from 'vitest';
import { rateAssistantAnswerAssistantConversationMutation } from '../assistant-conversation/data-access';
import {
  askAssistantAssistantUsageMutation,
  getAssistantStatusAssistantUsageQuery,
} from '../assistant-usage/data-access';
import { ToolsAssistantChat } from './tools-assistant-chat.component';
import {
  ToolsAssistantVoiceService,
  type ToolsAssistantVoiceMode,
  type ToolsAssistantVoiceState,
} from './tools-assistant-voice.service';
import { ToolsAssistantService, type ToolsGuidedAction } from './tools-assistant.service';

@Component({ selector: 'au-test-dialog', template: '<p>dialog</p>' })
class TestDialog {}

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

const ACTION: ToolsGuidedAction = {
  actionId: 'iam.account.open',
  label: 'Open accounts',
  route: '/iam/account',
  kind: 'open',
  tourId: null,
  prefill: [],
};

const ANSWER = {
  turnId: 'turn-1',
  answer: 'Open the accounts screen.',
  coverage: 'ANSWERED',
  citations: [{ sectionId: 'iam.account.intro', chapterId: 'iam.account', title: 'Accounts' }],
  actions: [ACTION],
  formWrites: [] as { field: string; value: string }[],
  focusField: null,
};

function setup(
  options: {
    permitted?: boolean;
    available?: boolean;
    pushToTalk?: boolean;
    handsFree?: boolean;
    actions?: ToolsGuidedAction[];
    /** Writes the model proposed, and what the registry reports it really wrote. */
    formWrites?: { field: string; value: string }[];
    written?: string[];
  } = {},
) {
  const permitted = signal(options.permitted ?? true);
  const isTourRunning = signal(false);
  const query = vi.fn((request: { query: unknown }): Observable<unknown> =>
    request.query === getAssistantStatusAssistantUsageQuery
      ? of({
          data: {
            toolsGetAssistantStatusAssistantUsage: {
              isAvailable: options.available ?? true,
              isPushToTalkEnabled: options.pushToTalk ?? false,
              isHandsFreeEnabled: options.handsFree ?? false,
            },
          },
        })
      : of({ data: { manualSearch: [{ id: 'iam.account.intro' }] } }),
  );
  const mutate = vi.fn((request: { mutation: unknown }): Observable<unknown> =>
    request.mutation === askAssistantAssistantUsageMutation
      ? of({
          data: {
            toolsAskAssistantAssistantUsage: {
              ...ANSWER,
              actions: options.actions ?? ANSWER.actions,
              formWrites: options.formWrites ?? [],
            },
          },
        })
      : of({ data: { toolsRateAssistantAnswerAssistantConversation: true } }),
  );
  const run = vi.fn(
    (_action: unknown, _options?: { withTour?: boolean; onTourCompleted?: () => void }) =>
      Promise.resolve(true),
  );
  const openHelp = vi.fn();
  const helpOpen = signal(false);
  const written = options.written ?? [];
  const openForm = options.formWrites ? { formId: 'tools.job' } : null;
  const assistedForm = {
    currentRegistration: vi.fn(() => openForm),
    snapshot: vi.fn(() =>
      options.formWrites
        ? {
            formId: 'tools.job',
            mode: 'new' as const,
            fields: options.formWrites.map(({ field }) => ({
              name: field,
              label: field,
              kind: 'enum' as const,
              options: [],
              isMasked: false,
              isDisabled: false,
              isRequired: false,
              isEmpty: false,
              errors: [],
            })),
          }
        : null,
    ),
    patch: vi.fn(() => ({ written, dropped: [] })),
    focus: vi.fn(),
    clearHighlight: vi.fn(),
  };

  const voice = {
    state: signal<ToolsAssistantVoiceState>('idle'),
    mode: signal<ToolsAssistantVoiceMode>('hands-free'),
    isRecording: signal(false),
    errorKey: signal<string | null>(null),
    isActive: signal(false),
    start: vi.fn((_mode: ToolsAssistantVoiceMode) => Promise.resolve()),
    stop: vi.fn(),
    startRecording: vi.fn(),
    stopRecording: vi.fn(),
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: ToolsAssistantVoiceService, useValue: voice },
      { provide: Apollo, useValue: { query, mutate } },
      {
        provide: CurrentAccountService,
        useValue: {
          accountId: signal('a1'),
          hasPermission: (key: string) => permitted() && key === 'tools.assistant.ask',
          permissionsLoaded: signal(true),
        },
      },
      { provide: ManualHelpService, useValue: { openHelp, isOpen: helpOpen } },
      { provide: GuidedActionRunner, useValue: { run } },
      { provide: AssistedFormService, useValue: assistedForm },
      { provide: TourRunnerService, useValue: { isTourRunning } },
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: EmptyLoader,
      }),
    ],
  });
  TestBed.inject(TranslocoService).setActiveLang('en');
  return { permitted, isTourRunning, query, mutate, run, openHelp, helpOpen, assistedForm, voice };
}

async function mount(): Promise<ComponentFixture<ToolsAssistantChat>> {
  const fixture = TestBed.createComponent(ToolsAssistantChat);
  await fixture.whenStable();
  return fixture;
}

const $ = <T extends HTMLElement>(testId: string): T | null =>
  document.querySelector<T>(`[data-testid="${testId}"]`);
const $$ = (testId: string): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`));

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  await new Promise((resolve) => setTimeout(resolve));
  fixture.detectChanges();
}

describe('ToolsAssistantChat', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  it('shows the launcher when the account may ask and the switch is on', async () => {
    setup();
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    await settle(fixture);

    expect($('assistant-launcher')).not.toBeNull();
  });

  it('shows neither launcher nor chat without the permission', async () => {
    setup({ permitted: false });
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    TestBed.inject(ToolsAssistantService).open();
    await settle(fixture);

    expect($('assistant-launcher')).toBeNull();
    expect($('assistant-chat')).toBeNull();
  });

  it('shows neither launcher nor chat when the switch is off', async () => {
    setup({ available: false });
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    await settle(fixture);

    expect($('assistant-launcher')).toBeNull();
  });

  it('asks the status by itself once the permission is there', async () => {
    const { query } = setup();
    const fixture = await mount();
    await settle(fixture);

    expect(
      query.mock.calls.some(([request]) => request.query === getAssistantStatusAssistantUsageQuery),
    ).toBe(true);
    expect($('assistant-launcher')).not.toBeNull();
  });

  describe('with the assistant on', () => {
    async function open(options: Parameters<typeof setup>[0] = {}): Promise<
      {
        fixture: ComponentFixture<ToolsAssistantChat>;
        service: ToolsAssistantService;
      } & ReturnType<typeof setup>
    > {
      const mocks = setup(options);
      const fixture = await mount();
      const service = TestBed.inject(ToolsAssistantService);
      service.loadStatus();
      await settle(fixture);
      $('assistant-launcher')?.click();
      await settle(fixture);
      return { fixture, service, ...mocks };
    }

    it('opens from the launcher with an empty state and example questions', async () => {
      await open();

      expect($('assistant-chat')).not.toBeNull();
      expect($('assistant-empty')).not.toBeNull();
      expect($$('assistant-example').length).toBeGreaterThan(0);
    });

    it('asks the example question that the user chooses', async () => {
      const { fixture, mutate } = await open();

      $$('assistant-example')[0].click();
      await settle(fixture);

      expect(
        mutate.mock.calls.some(
          ([request]) => request.mutation === askAssistantAssistantUsageMutation,
        ),
      ).toBe(true);
      expect($('assistant-empty')).toBeNull();
      expect($$('assistant-message').length).toBe(2);
    });

    it('sends the typed question with Enter', async () => {
      const { fixture, service } = await open();
      const input = $<HTMLTextAreaElement>('assistant-input')!;

      input.value = 'How do I create an account?';
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await settle(fixture);

      expect(service.messages()[0].text).toBe('How do I create an account?');
    });

    it('renders no backdrop and lets a click on the page through without closing the chat', async () => {
      const { fixture, service } = await open();
      const pageButton = document.createElement('button');
      const clicked = vi.fn();
      pageButton.addEventListener('click', clicked);
      document.body.append(pageButton);

      expect(document.querySelector('.cdk-overlay-backdrop')).toBeNull();
      pageButton.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      pageButton.click();
      await settle(fixture);

      expect(clicked).toHaveBeenCalledTimes(1);
      expect(service.isOpen()).toBe(true);
      expect($('assistant-chat')).not.toBeNull();
    });

    it('collapses with Escape and with the minimize button, keeping the conversation', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await settle(fixture);
      expect(service.isOpen()).toBe(false);
      expect($('assistant-chat')).toBeNull();

      $('assistant-launcher')?.click();
      await settle(fixture);
      expect($$('assistant-message').length).toBe(2);

      $('assistant-minimize')?.click();
      await settle(fixture);
      expect(service.isOpen()).toBe(false);
    });

    it('survives destroying and recreating the component', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      fixture.destroy();
      expect($('assistant-chat')).toBeNull();
      const next = await mount();
      await settle(next);

      expect($('assistant-chat')).not.toBeNull();
      expect($$('assistant-message').length).toBe(2);
    });

    it('hides the launcher and the chat while a tour runs and restores them after', async () => {
      const { fixture, isTourRunning } = await open();

      isTourRunning.set(true);
      await settle(fixture);
      expect($('assistant-launcher')).toBeNull();
      expect($('assistant-chat')).toBeNull();

      isTourRunning.set(false);
      await settle(fixture);
      expect($('assistant-launcher')).not.toBeNull();
      expect($('assistant-chat')).not.toBeNull();
    });

    it('takes the focus when opened from the launcher but not when restored after a tour', async () => {
      const { fixture, isTourRunning } = await open();
      expect($('assistant-chat')?.contains(document.activeElement)).toBe(true);

      isTourRunning.set(true);
      await settle(fixture);
      $('assistant-launcher')?.focus();
      isTourRunning.set(false);
      await settle(fixture);

      expect($('assistant-chat')).not.toBeNull();
      expect($('assistant-chat')?.contains(document.activeElement)).toBe(false);
    });

    it('shows the steps of a pending request', async () => {
      const { fixture, mutate } = await open();
      mutate.mockReturnValue(NEVER);

      TestBed.inject(ToolsAssistantService).ask('q');
      await settle(fixture);

      expect($$('assistant-step').map((step) => step.getAttribute('data-step-status'))).toEqual([
        'done',
        'running',
      ]);
    });

    it('lists the citations and opens the help sheet on the cited chapter', async () => {
      const { fixture, service, openHelp } = await open();
      service.ask('q');
      await settle(fixture);

      $$('assistant-citation')[0].click();

      expect(openHelp).toHaveBeenCalledExactlyOnceWith('iam.account', 'iam.account.intro');
    });

    it('labels the citations as the manual, apart from the actions', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      const citations = $('assistant-citations');
      expect(citations?.textContent).toContain('tools.assistant.CitationsLabel');
      expect(citations?.contains($$('assistant-citation')[0])).toBe(true);
      expect(citations?.contains($$('assistant-action')[0])).toBe(false);
    });

    it('the main control of an action takes the user to the screen without a guide', async () => {
      const { fixture, service, run } = await open();
      service.ask('q');
      await settle(fixture);

      $$('assistant-action')[0].click();

      expect(run).toHaveBeenCalledTimes(1);
      expect(run.mock.calls[0][0]).toMatchObject({ id: ACTION.actionId, route: ACTION.route });
      expect(run.mock.calls[0][1]?.withTour).toBe(false);
    });

    it('offers no guide control for an action that declares no tour', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);

      expect($$('assistant-action')).toHaveLength(1);
      expect($$('assistant-action-guide')).toHaveLength(0);
    });

    it('the guide control of an action with a tour takes the user to the screen with the tour', async () => {
      const guided = { ...ACTION, tourId: 'iam.account.list' };
      const { fixture, service, run } = await open({ actions: [guided] });
      service.ask('q');
      await settle(fixture);

      $$('assistant-action-guide')[0].click();

      expect(run).toHaveBeenCalledTimes(1);
      expect(run.mock.calls[0][0]).toMatchObject({
        id: guided.actionId,
        tourId: 'iam.account.list',
      });
      expect(run.mock.calls[0][1]?.withTour).toBe(true);
    });

    it('marks every action control with a decorative icon that citations lack', async () => {
      const guided = { ...ACTION, tourId: 'iam.account.list' };
      const { fixture, service } = await open({ actions: [guided] });
      service.ask('q');
      await settle(fixture);

      for (const control of [$$('assistant-action')[0], $$('assistant-action-guide')[0]]) {
        expect(control.querySelector('ng-icon')?.getAttribute('aria-hidden')).toBe('true');
      }
      expect($$('assistant-citation')[0].querySelector('ng-icon')).toBeNull();
    });

    it('titles each action with its label and gives its controls a fixed text', async () => {
      const guided = { ...ACTION, tourId: 'iam.account.list' };
      const other = {
        ...guided,
        actionId: 'iam.account.create',
        label: 'Create an account',
        kind: 'create' as const,
      };
      const { fixture, service } = await open({ actions: [guided, other] });
      service.ask('q');
      await settle(fixture);

      const groups = $$('assistant-action-group');
      expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual([
        'Open accounts',
        'Create an account',
      ]);
      expect(groups.map((group) => group.textContent)).toEqual([
        expect.stringContaining('Open accounts'),
        expect.stringContaining('Create an account'),
      ]);
      for (const control of $$('assistant-action')) {
        expect(control.textContent?.trim()).toBe('tools.assistant.ActionGo');
      }
      expect($$('assistant-action-guide')).toHaveLength(2);
    });

    it('shows one announcement line under the answer for each field the registry wrote', async () => {
      const { fixture, service } = await open({
        formWrites: [
          { field: 'priority', value: 'EXPRESS' },
          { field: 'tier', value: 'URGENT' },
        ],
        written: ['priority'],
      });
      service.ask('make it express');
      await settle(fixture);

      expect($$('assistant-announcement')).toHaveLength(1);
    });

    it('shows no announcement when the answer wrote nothing', async () => {
      const { fixture, service } = await open();
      service.ask('what does priority mean?');
      await settle(fixture);

      expect($('assistant-announcements')).toBeNull();
    });

    it('shows no action block when the answer offers no action', async () => {
      const { fixture, service } = await open({ actions: [] });
      service.ask('q');
      await settle(fixture);

      expect($('assistant-actions')).toBeNull();
      expect($$('assistant-citation')).toHaveLength(1);
    });

    it('rates useful once and replaces the controls with the rating', async () => {
      const { fixture, service, mutate } = await open();
      service.ask('q');
      await settle(fixture);

      $('assistant-useful')?.click();
      await settle(fixture);

      const rates = mutate.mock.calls.filter(
        ([request]) => request.mutation === rateAssistantAnswerAssistantConversationMutation,
      );
      expect(rates).toHaveLength(1);
      expect($('assistant-useful')).toBeNull();
      expect($('assistant-not-useful')).toBeNull();
      expect($('assistant-rated')).not.toBeNull();
    });

    it('asks for a reason before sending «not useful» and then sends it', async () => {
      const { fixture, service, mutate } = await open();
      service.ask('q');
      await settle(fixture);
      const rates = () =>
        mutate.mock.calls.filter(
          ([request]) => request.mutation === rateAssistantAnswerAssistantConversationMutation,
        );

      $('assistant-not-useful')?.click();
      await settle(fixture);
      expect(rates()).toHaveLength(0);
      expect($$('assistant-reason').length).toBe(3);

      $$('assistant-reason')
        .find((button) => button.dataset['reason'] === 'INCORRECT')
        ?.click();
      await settle(fixture);

      expect(rates()).toHaveLength(1);
      expect(rates()[0][0]).toMatchObject({
        variables: {
          payload: { id: 'turn-1', feedback: 'NOT_USEFUL', feedbackReason: 'INCORRECT' },
        },
      });
      expect($('assistant-rated')).not.toBeNull();
    });

    it('offers the rating only on assistant answers', async () => {
      const { fixture, service, mutate } = await open();
      mutate.mockReturnValue(NEVER);
      service.ask('q');
      await settle(fixture);

      expect($('assistant-useful')).toBeNull();
    });

    it('starts a new conversation from the header button', async () => {
      const { fixture, service } = await open();
      service.ask('q');
      await settle(fixture);
      expect($$('assistant-message').length).toBe(2);

      $('assistant-new-conversation')?.click();
      await settle(fixture);

      expect($$('assistant-message').length).toBe(0);
      expect($('assistant-empty')).not.toBeNull();
      expect($('assistant-chat')).not.toBeNull();
    });

    it('disables the new conversation button while a question is pending', async () => {
      const { fixture, service, mutate } = await open();
      expect($<HTMLButtonElement>('assistant-new-conversation')?.disabled).toBe(false);
      mutate.mockReturnValue(NEVER);
      service.ask('q');
      await settle(fixture);

      expect($<HTMLButtonElement>('assistant-new-conversation')?.disabled).toBe(true);
    });

    it('disables the new conversation button while an action is running', async () => {
      const { fixture, service, run } = await open();
      service.ask('q');
      await settle(fixture);
      run.mockReturnValue(new Promise(() => undefined));
      void service.runAction('turn-1', ACTION, false);
      await settle(fixture);

      expect($<HTMLButtonElement>('assistant-new-conversation')?.disabled).toBe(true);
    });

    describe('stacking above a dialog', () => {
      const container = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
      const chatHost = () =>
        $('assistant-chat')?.closest('.cdk-overlay-pane')?.parentElement as HTMLElement;

      it('moves the chat overlay host after the dialog backdrop when a dialog opens', async () => {
        const { fixture } = await open();
        expect(chatHost().parentElement).toBe(container());

        TestBed.inject(Dialog).open(TestDialog);
        await settle(fixture);

        const backdrop = container().querySelector('.cdk-overlay-backdrop') as HTMLElement;
        expect(backdrop).not.toBeNull();
        expect(container().lastElementChild).toBe(chatHost());
        expect(
          backdrop.compareDocumentPosition(chatHost()) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      });

      it('leaves the chat overlay host where it is while the manual help sheet is open', async () => {
        const { fixture, helpOpen } = await open();
        helpOpen.set(true);

        TestBed.inject(Dialog).open(TestDialog);
        await settle(fixture);

        const host = chatHost();
        expect(container().lastElementChild).not.toBe(host);
        expect(
          host.compareDocumentPosition(
            container().querySelector('.cdk-overlay-backdrop') as HTMLElement,
          ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      });
    });
  });
});

describe('ToolsAssistantChat voice controls', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.replaceChildren();
  });

  async function openChat(options: Parameters<typeof setup>[0] = {}) {
    const mocks = setup(options);
    const fixture = await mount();
    TestBed.inject(ToolsAssistantService).loadStatus();
    await settle(fixture);
    $('assistant-launcher')?.click();
    await settle(fixture);
    return { fixture, ...mocks };
  }

  /** The session is open: the fake reports what the real service would. */
  async function activate(
    fixture: ComponentFixture<unknown>,
    voice: ReturnType<typeof setup>['voice'],
    state: ToolsAssistantVoiceState,
    mode: ToolsAssistantVoiceMode,
  ): Promise<void> {
    voice.state.set(state);
    voice.mode.set(mode);
    voice.isActive.set(true);
    await settle(fixture);
  }

  describe('which controls the key-values decide', () => {
    it('offers no voice button when no mode is enabled', async () => {
      await openChat({ pushToTalk: false, handsFree: false });

      expect($('assistant-voice-start')).toBeNull();
      expect($('assistant-voice-mode')).toBeNull();
    });

    it('starts push-to-talk from the wave button when only that mode is enabled', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true });

      expect($('assistant-voice-mode')).toBeNull();
      $('assistant-voice-start')!.click();
      await settle(fixture);

      expect(voice.start).toHaveBeenCalledExactlyOnceWith('push-to-talk');
    });

    it('starts hands-free from the wave button when only that mode is enabled', async () => {
      const { fixture, voice } = await openChat({ handsFree: true });

      expect($('assistant-voice-mode')).toBeNull();
      $('assistant-voice-start')!.click();
      await settle(fixture);

      expect(voice.start).toHaveBeenCalledExactlyOnceWith('hands-free');
    });

    it('offers a mode selector when both are enabled and starts the chosen mode', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true, handsFree: true });

      expect($$('assistant-voice-mode-option').map((option) => option.dataset['mode'])).toEqual([
        'push-to-talk',
        'hands-free',
      ]);
      $$('assistant-voice-mode-option')[1].click();
      await settle(fixture);
      $('assistant-voice-start')!.click();
      await settle(fixture);

      expect(voice.start).toHaveBeenCalledExactlyOnceWith('hands-free');
    });
  });

  describe('during a session', () => {
    it.each(['requesting-mic', 'listening', 'processing', 'speaking'] as const)(
      'shows the %s indicator and Stop, and hides the wave button',
      async (state) => {
        const { fixture, voice } = await openChat({ handsFree: true });
        await activate(fixture, voice, state, 'hands-free');

        expect($('assistant-voice-state')?.dataset['state']).toBe(state);
        expect($('assistant-voice-state')?.textContent).toContain(
          `tools.assistant.Voice.State.${state}`,
        );
        expect($('assistant-voice-stop')).not.toBeNull();
        expect($('assistant-voice-start')).toBeNull();
      },
    );

    it('stops the session with Stop', async () => {
      const { fixture, voice } = await openChat({ handsFree: true });
      await activate(fixture, voice, 'speaking', 'hands-free');

      $('assistant-voice-stop')!.click();

      expect(voice.stop).toHaveBeenCalledOnce();
    });

    it('offers the speak button only in push-to-talk', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true, handsFree: true });
      await activate(fixture, voice, 'listening', 'hands-free');
      expect($('assistant-voice-speak')).toBeNull();

      await activate(fixture, voice, 'listening', 'push-to-talk');

      expect($('assistant-voice-speak')).not.toBeNull();
    });

    it('records while the pointer holds the speak button and sends on release', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true });
      await activate(fixture, voice, 'listening', 'push-to-talk');
      const speak = $('assistant-voice-speak')!;

      speak.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      expect(voice.startRecording).toHaveBeenCalledOnce();
      expect(voice.stopRecording).not.toHaveBeenCalled();

      speak.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      expect(voice.stopRecording).toHaveBeenCalledOnce();
    });

    it('does not send twice when the pointer leaves after releasing', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true });
      await activate(fixture, voice, 'listening', 'push-to-talk');
      const speak = $('assistant-voice-speak')!;

      speak.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      speak.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      speak.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true }));

      expect(voice.stopRecording).toHaveBeenCalledOnce();
    });

    it.each([' ', 'Enter'])('records while %j is held and sends on release', async (key) => {
      const { fixture, voice } = await openChat({ pushToTalk: true });
      await activate(fixture, voice, 'listening', 'push-to-talk');
      const speak = $('assistant-voice-speak')!;

      speak.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      speak.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, repeat: true }));
      expect(voice.startRecording).toHaveBeenCalledOnce();

      speak.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }));
      expect(voice.stopRecording).toHaveBeenCalledOnce();
    });

    it('reflects the recording in aria-pressed', async () => {
      const { fixture, voice } = await openChat({ pushToTalk: true });
      await activate(fixture, voice, 'listening', 'push-to-talk');
      expect($('assistant-voice-speak')?.getAttribute('aria-pressed')).toBe('false');

      voice.isRecording.set(true);
      await settle(fixture);

      expect($('assistant-voice-speak')?.getAttribute('aria-pressed')).toBe('true');
    });
  });

  it('renders the failure of the session translated', async () => {
    const { fixture, voice } = await openChat({ handsFree: true });
    expect($('assistant-voice-error')).toBeNull();

    voice.errorKey.set('tools.assistant.Voice.Error.MIC_DENIED');
    await settle(fixture);

    expect($('assistant-voice-error')?.textContent).toContain(
      'tools.assistant.Voice.Error.MIC_DENIED',
    );
    expect($('assistant-voice-error')?.getAttribute('role')).toBe('alert');
  });
});
