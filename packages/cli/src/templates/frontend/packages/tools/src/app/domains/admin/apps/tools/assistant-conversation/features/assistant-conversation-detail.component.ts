/**
 * @aurora-catalyst-generated
 * @source cliter/tools/assistant-conversation.aurora.yaml
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ManualHelpService, ManualService, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleHelp, lucideMessagesSquare } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { type ToolsAssistantConversation } from '@src/src/app/aurora.types';
import { ASSISTANT_CONVERSATION_DETAIL_CONFIG } from '../data-access/assistant-conversation.detail-config';
import { ASSISTANT_CONVERSATION_LIST_CONFIG } from '../data-access/assistant-conversation.list-config';
import { AssistantConversationFormComponent } from './assistant-conversation-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmTooltipImports,
    HlmCardImports,
    HlmSpinnerImports,
    AssistantConversationFormComponent,
  ],
  providers: [
    provideIcons({ lucideMessagesSquare, lucideCircleHelp }),
    provideTranslocoScope('tools'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="tools.assistant-conversation.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideMessagesSquare"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('tools.assistant-conversation.AssistantConversation') }}
          </h1>
          <div class="flex shrink-0 items-center gap-2">
            @if (helpChapterId(); as helpId) {
              <button
                type="button"
                [attr.aria-label]="t('Help')"
                [hlmTooltip]="t('Help')"
                hlmBtn
                data-tour="tools.assistant-conversation.help"
                variant="ghost"
                size="icon-sm"
                position="bottom"
                (click)="manualHelp.openHelp(helpId)"
              >
                <ng-icon name="lucideCircleHelp" />
              </button>
            }
          </div>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ t('Cancel') }}
          </button>
          <button
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            data-tour="tools.assistant-conversation.save"
            hlmBtn
            size="sm"
            form="assistant-conversation-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{ t('tools.assistant-conversation.AssistantConversationDetails') }}
            </h3>
            <p hlmCardDescription>
              {{ t('tools.assistant-conversation.AssistantConversationDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-assistant-conversation-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class AssistantConversationDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly manual = inject(ManualService);
  protected readonly manualHelp = inject(ManualHelpService);
  protected readonly helpChapterId = computed(() =>
    this.manual.chapterForRoute('/tools/assistant-conversation'),
  );

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ToolsAssistantConversation>({
    listConfig: ASSISTANT_CONVERSATION_LIST_CONFIG,
    detailConfig: ASSISTANT_CONVERSATION_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.AssistantConversations', link: '/tools/assistant-conversation' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsAssistantConversation | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ToolsAssistantConversation): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/tools/assistant-conversation']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/tools/assistant-conversation']);
  }
}
