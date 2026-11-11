import { Dialog } from '@angular/cdk/dialog';
import { Component, effect, ElementRef, inject, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CurrentAccountService } from '@aurora/modules/authentication';
import { ManualHelpService } from '@aurora/modules/manual';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideAppWindow,
  lucideBookOpen,
  lucideBot,
  lucideCheck,
  lucideCircle,
  lucideMessageSquarePlus,
  lucideMinus,
  lucideRoute,
  lucideSendHorizontal,
  lucideThumbsDown,
  lucideThumbsUp,
} from '@ng-icons/lucide';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmMessageScrollerImports } from '@spartan-ng/helm/message-scroller';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { HlmTraceImports } from '@spartan-ng/helm/trace';
import {
  ToolsAssistantConversationFeedbackEnum,
  ToolsAssistantConversationFeedbackReasonEnum,
} from '@src/src/app/aurora.types';
import {
  ToolsAssistantService,
  type ToolsAssistantMessage,
  type ToolsAssistantRating,
  type ToolsAssistantStep,
  type ToolsGuidedAction,
} from './tools-assistant.service';

/** Questions offered by the empty state; they ask when chosen. Translation keys, not texts. */
const EXAMPLE_QUESTIONS = ['WhatCanIDo', 'HowToCreate', 'WhichPermissions'] as const;

/**
 * Floating, non-modal chat of the manual assistant (design D7): a popover anchored to a launcher
 * button, with no backdrop and no focus trap, so the page behind stays usable. All its state lives
 * in `ToolsAssistantService`, so the conversation survives the component being destroyed (it is
 * hidden while a guided tour runs). Mount it once in the admin layout.
 */
@Component({
  selector: 'au-tools-assistant-chat',
  imports: [
    ReactiveFormsModule,
    TranslocoDirective,
    NgIcon,
    HlmBubbleImports,
    HlmButtonImports,
    HlmCardImports,
    HlmEmptyImports,
    HlmInputGroupImports,
    HlmMessageImports,
    HlmMessageScrollerImports,
    HlmPopoverImports,
    HlmSpinner,
    HlmTraceImports,
  ],
  providers: [
    provideTranslocoScope('tools'),
    provideIcons({
      lucideAppWindow,
      lucideBookOpen,
      lucideBot,
      lucideCheck,
      lucideCircle,
      lucideMessageSquarePlus,
      lucideMinus,
      lucideRoute,
      lucideSendHorizontal,
      lucideThumbsDown,
      lucideThumbsUp,
    }),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      @if (assistant.isVisible()) {
        <!-- No backdrop and outside clicks do not close it: the page stays interactive. The focus
             moves into the chat only when the user opened it from the launcher. -->
        <hlm-popover
          [state]="assistant.isOpen() ? 'open' : 'closed'"
          [attachTo]="launcher"
          [closeOnOutsidePointerEvents]="false"
          [autoFocus]="focusOnOpen()"
          align="end"
          sideOffset="8"
          (closed)="assistant.collapse()"
        >
          <button
            #launcher
            data-testid="assistant-launcher"
            type="button"
            class="fixed right-4 bottom-4 rounded-full shadow-lg"
            [attr.aria-label]="t('tools.assistant.Launcher')"
            [attr.aria-expanded]="assistant.isOpen()"
            hlmBtn
            size="icon-lg"
            (click)="toggleFromLauncher()"
          >
            <ng-icon name="lucideBot" />
          </button>

          <ng-template hlmPopoverPortal>
            <hlm-popover-content
              #chat
              data-testid="assistant-chat"
              class="h-[min(34rem,calc(100vh-7rem))] w-[min(92vw,24rem)] gap-0 overflow-hidden p-0"
            >
              <section
                class="h-full gap-0 rounded-none py-0 shadow-none ring-0"
                hlmCard
              >
                <header
                  class="border-b py-3"
                  hlmCardHeader
                >
                  <h2 hlmCardTitle>{{ t('tools.assistant.Title') }}</h2>
                  <div hlmCardAction>
                    <button
                      data-testid="assistant-new-conversation"
                      type="button"
                      [attr.aria-label]="t('tools.assistant.NewConversation')"
                      [disabled]="assistant.isPending() || assistant.steps().length > 0"
                      hlmBtn
                      size="icon-sm"
                      variant="ghost"
                      (click)="assistant.newConversation()"
                    >
                      <ng-icon name="lucideMessageSquarePlus" />
                    </button>
                    <button
                      data-testid="assistant-minimize"
                      type="button"
                      [attr.aria-label]="t('tools.assistant.Minimize')"
                      hlmBtn
                      size="icon-sm"
                      variant="ghost"
                      (click)="assistant.collapse()"
                    >
                      <ng-icon name="lucideMinus" />
                    </button>
                  </div>
                </header>

                <div
                  class="flex min-h-0 flex-1 flex-col p-0"
                  hlmCardContent
                >
                  @if (assistant.messages().length === 0) {
                    <hlm-empty data-testid="assistant-empty">
                      <hlm-empty-header>
                        <h3 hlmEmptyTitle>{{ t('tools.assistant.EmptyTitle') }}</h3>
                        <p hlmEmptyDescription>{{ t('tools.assistant.EmptyDescription') }}</p>
                      </hlm-empty-header>
                      <hlm-empty-content>
                        @for (example of examples; track example) {
                          <button
                            data-testid="assistant-example"
                            type="button"
                            hlmBtn
                            size="sm"
                            variant="outline"
                            (click)="assistant.ask(t('tools.assistant.Example.' + example))"
                          >
                            {{ t('tools.assistant.Example.' + example) }}
                          </button>
                        }
                      </hlm-empty-content>
                    </hlm-empty>
                  } @else {
                    <!-- autoScroll keeps the end in view while an answer's footer grows (citations,
                         actions, rating); scrolling up to read releases it. -->
                    <div
                      class="min-h-0 flex-1"
                      autoScroll
                      hlmMessageScrollerProvider
                    >
                      <hlm-message-scroller>
                        <div
                          [aria-label]="t('tools.assistant.ConversationLabel')"
                          hlmMessageScrollerViewport
                        >
                          <div
                            class="gap-4 p-4"
                            hlmMessageScrollerContent
                          >
                            @for (message of assistant.messages(); track message.id) {
                              <div
                                [messageId]="message.id"
                                hlmMessageScrollerItem
                              >
                                <hlm-message
                                  data-testid="assistant-message"
                                  [align]="message.role === 'user' ? 'end' : 'start'"
                                >
                                  <hlm-message-content>
                                    <hlm-bubble
                                      [variant]="message.role === 'user' ? 'default' : 'muted'"
                                      [align]="message.role === 'user' ? 'end' : 'start'"
                                    >
                                      <div hlmBubbleContent>{{ message.text }}</div>
                                    </hlm-bubble>
                                    @if (message.announcements.length > 0) {
                                      <!-- What the assistant really wrote into the open form, one line per field. -->
                                      <ul
                                        data-testid="assistant-announcements"
                                        class="text-muted-foreground list-none text-xs"
                                      >
                                        @for (line of message.announcements; track line) {
                                          <li data-testid="assistant-announcement">{{ line }}</li>
                                        }
                                      </ul>
                                    }
                                    @if (message.turnId) {
                                      <hlm-message-footer class="flex-wrap">
                                        @if (message.citations.length > 0) {
                                          <!-- Labelled as the manual, so a citation is not mistaken for the action
                                               that may share its title. -->
                                          <div
                                            data-testid="assistant-citations"
                                            class="text-muted-foreground flex basis-full flex-wrap items-center gap-x-1 text-xs"
                                          >
                                            <ng-icon
                                              name="lucideBookOpen"
                                              aria-hidden="true"
                                            />
                                            <span>{{ t('tools.assistant.CitationsLabel') }}</span>
                                            @for (
                                              citation of message.citations;
                                              track citation.sectionId
                                            ) {
                                              <button
                                                data-testid="assistant-citation"
                                                type="button"
                                                class="px-0"
                                                hlmBtn
                                                size="xs"
                                                variant="link"
                                                (click)="assistant.openCitation(citation)"
                                              >
                                                {{ citation.title }}
                                              </button>
                                            }
                                          </div>
                                        }
                                        @if (message.actions.length > 0) {
                                          <!-- Each action: its label as a title, then fixed-width controls. Nothing navigates on its
                                               own; the icon tells an action apart from a citation. -->
                                          <div
                                            data-testid="assistant-actions"
                                            class="mt-2 flex basis-full flex-col gap-2"
                                          >
                                            @for (
                                              action of message.actions;
                                              track action.actionId
                                            ) {
                                              <div
                                                data-testid="assistant-action-group"
                                                role="group"
                                                class="flex flex-col"
                                                [attr.aria-label]="action.label"
                                              >
                                                <span class="text-xs font-medium">
                                                  {{ action.label }}
                                                </span>
                                                <!-- The main control never starts a tour; the guide is the user's choice. -->
                                                <div class="flex flex-wrap items-center gap-3">
                                                  <button
                                                    data-testid="assistant-action"
                                                    type="button"
                                                    class="px-0"
                                                    [disabled]="assistant.steps().length > 0"
                                                    hlmBtn
                                                    size="xs"
                                                    variant="link"
                                                    (click)="runAction(message, action, false)"
                                                  >
                                                    <ng-icon
                                                      name="lucideAppWindow"
                                                      aria-hidden="true"
                                                    />
                                                    {{ t('tools.assistant.ActionGo') }}
                                                  </button>
                                                  @if (action.tourId) {
                                                    <button
                                                      data-testid="assistant-action-guide"
                                                      type="button"
                                                      class="px-0"
                                                      [disabled]="assistant.steps().length > 0"
                                                      hlmBtn
                                                      size="xs"
                                                      variant="link"
                                                      (click)="runAction(message, action, true)"
                                                    >
                                                      <ng-icon
                                                        name="lucideRoute"
                                                        aria-hidden="true"
                                                      />
                                                      {{ t('tools.assistant.ActionWithGuide') }}
                                                    </button>
                                                  }
                                                </div>
                                              </div>
                                            }
                                          </div>
                                        }
                                        <!-- The rating takes its own line, below the citations and the actions. -->
                                        <div class="flex basis-full flex-wrap items-center gap-1">
                                          @if (message.rating; as rating) {
                                            <span
                                              data-testid="assistant-rated"
                                              class="text-muted-foreground text-xs"
                                            >
                                              {{ t('tools.assistant.Rated.' + ratedKey(rating)) }}
                                            </span>
                                          } @else if (reasonFor() === message.turnId) {
                                            <!-- Full row: the prompt above, the reasons on their own line. -->
                                            <div class="flex basis-full flex-col gap-2">
                                              <span class="text-muted-foreground mt-0.5 text-xs">
                                                {{ t('tools.assistant.ReasonPrompt') }}
                                              </span>
                                              <div class="flex flex-wrap gap-2">
                                                @for (reason of reasons; track reason) {
                                                  <button
                                                    data-testid="assistant-reason"
                                                    type="button"
                                                    [attr.data-reason]="reason"
                                                    hlmBtn
                                                    size="xs"
                                                    variant="outline"
                                                    (click)="rateNotUseful(message.turnId, reason)"
                                                  >
                                                    {{ t('tools.assistant.Reason.' + reason) }}
                                                  </button>
                                                }
                                              </div>
                                            </div>
                                          } @else {
                                            <button
                                              data-testid="assistant-useful"
                                              type="button"
                                              class="-ms-1.5"
                                              [attr.aria-label]="t('tools.assistant.Useful')"
                                              [disabled]="message.isRating"
                                              hlmBtn
                                              size="icon-xs"
                                              variant="ghost"
                                              (click)="assistant.rateUseful(message.turnId)"
                                            >
                                              <ng-icon name="lucideThumbsUp" />
                                            </button>
                                            <button
                                              data-testid="assistant-not-useful"
                                              type="button"
                                              [attr.aria-label]="t('tools.assistant.NotUseful')"
                                              [disabled]="message.isRating"
                                              hlmBtn
                                              size="icon-xs"
                                              variant="ghost"
                                              (click)="reasonFor.set(message.turnId)"
                                            >
                                              <ng-icon name="lucideThumbsDown" />
                                            </button>
                                          }
                                        </div>
                                      </hlm-message-footer>
                                    }
                                  </hlm-message-content>
                                </hlm-message>
                              </div>
                            }
                            @if (assistant.steps().length > 0) {
                              <div
                                role="status"
                                hlmTrace
                              >
                                @for (step of assistant.steps(); track step.key) {
                                  <div
                                    data-testid="assistant-step"
                                    [attr.data-step-status]="step.status"
                                    [status]="traceStatus(step)"
                                    hlmTraceLine
                                  >
                                    <span hlmTraceIcon>
                                      @switch (step.status) {
                                        @case ('running') {
                                          <hlm-spinner />
                                        }
                                        @case ('done') {
                                          <ng-icon name="lucideCheck" />
                                        }
                                        @default {
                                          <ng-icon name="lucideCircle" />
                                        }
                                      }
                                    </span>
                                    <span hlmTraceTitle>
                                      {{ t('tools.assistant.Step.' + step.key) }}
                                    </span>
                                  </div>
                                }
                              </div>
                            }
                          </div>
                        </div>
                        <button
                          [aria-label]="t('tools.assistant.JumpToLatest')"
                          hlmMessageScrollerButton
                        ></button>
                      </hlm-message-scroller>
                    </div>
                  }
                </div>

                <footer
                  class="border-t p-3"
                  hlmCardFooter
                >
                  <hlm-input-group>
                    <textarea
                      data-testid="assistant-input"
                      class="max-h-32 min-h-10"
                      [attr.aria-label]="t('tools.assistant.InputPlaceholder')"
                      [formControl]="draft"
                      [placeholder]="t('tools.assistant.InputPlaceholder')"
                      hlmInputGroupTextarea
                      rows="1"
                      (keydown.enter)="onEnter($event)"
                    ></textarea>
                    <hlm-input-group-addon align="block-end">
                      <button
                        data-testid="assistant-send"
                        type="button"
                        class="ml-auto"
                        [attr.aria-label]="t('tools.assistant.Send')"
                        [disabled]="assistant.isPending() || !draft.value.trim()"
                        hlmInputGroupButton
                        size="icon-sm"
                        variant="default"
                        (click)="send()"
                      >
                        <ng-icon name="lucideSendHorizontal" />
                      </button>
                    </hlm-input-group-addon>
                  </hlm-input-group>
                </footer>
              </section>
            </hlm-popover-content>
          </ng-template>
        </hlm-popover>
      }
    </ng-container>
  `,
})
export class ToolsAssistantChat {
  protected readonly assistant = inject(ToolsAssistantService);
  private readonly account = inject(CurrentAccountService);
  private readonly manualHelp = inject(ManualHelpService);

  protected readonly examples = EXAMPLE_QUESTIONS;
  protected readonly reasons = Object.values(ToolsAssistantConversationFeedbackReasonEnum);
  protected readonly draft = new FormControl('', { nonNullable: true });
  /** Answer whose «not useful» is waiting for its reason. Local: it is a transient picker. */
  protected readonly reasonFor = signal<string | null>(null);
  protected readonly focusOnOpen = signal(false);
  private readonly chat = viewChild<ElementRef<HTMLElement>>('chat');

  constructor() {
    // Every overlay shares one container and stacks by DOM order, so a dialog opened after the
    // chat paints its backdrop over it. Re-appending the chat's host puts it last again.
    // The help sheet is where the chat's citations are read, so it stays on top of the chat.
    inject(Dialog)
      .afterOpened.pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (this.manualHelp.isOpen()) return;
        const host = this.chat()?.nativeElement.closest('.cdk-overlay-pane')?.parentElement;
        host?.parentElement?.appendChild(host);
      });
    // The launcher's focus request lasts for that opening only: once the chat is collapsed or
    // hidden (a tour), a re-creation of the open popover must not take the focus.
    effect(() => {
      if (!this.assistant.isVisible() || !this.assistant.isOpen()) this.focusOnOpen.set(false);
    });
    // The status query is forbidden without the permission, so it waits for the account's
    // permissions and re-reads when the account (or its permissions) change.
    effect(() => {
      this.account.accountId();
      this.assistant.isPermitted();
      if (this.account.permissionsLoaded()) untracked(() => this.assistant.loadStatus());
    });
  }

  protected toggleFromLauncher(): void {
    this.focusOnOpen.set(true);
    this.assistant.toggle();
  }

  protected onEnter(event: Event): void {
    if ((event as KeyboardEvent).shiftKey) return;
    event.preventDefault();
    this.send();
  }

  protected send(): void {
    const question = this.draft.value;
    if (!question.trim() || this.assistant.isPending()) return;
    this.draft.reset();
    this.assistant.ask(question);
  }

  protected runAction(
    message: ToolsAssistantMessage,
    action: ToolsGuidedAction,
    withTour: boolean,
  ): void {
    if (message.turnId) void this.assistant.runAction(message.turnId, action, withTour);
  }

  protected rateNotUseful(
    turnId: string,
    reason: ToolsAssistantConversationFeedbackReasonEnum,
  ): void {
    this.reasonFor.set(null);
    this.assistant.rateNotUseful(turnId, reason);
  }

  protected ratedKey(rating: ToolsAssistantRating): 'Useful' | 'NotUseful' {
    return rating.feedback === ToolsAssistantConversationFeedbackEnum.USEFUL
      ? 'Useful'
      : 'NotUseful';
  }

  protected traceStatus(step: ToolsAssistantStep): 'running' | 'pending' | undefined {
    return step.status === 'done' ? undefined : step.status;
  }
}
