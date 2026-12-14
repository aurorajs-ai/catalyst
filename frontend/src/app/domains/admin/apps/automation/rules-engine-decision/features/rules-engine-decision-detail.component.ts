/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideScale } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';
import { RULES_ENGINE_DECISION_DETAIL_CONFIG } from '../data-access/rules-engine-decision.detail-config';
import { RULES_ENGINE_DECISION_LIST_CONFIG } from '../data-access/rules-engine-decision.list-config';
import { RulesEngineDecisionFormComponent } from './rules-engine-decision-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    RulesEngineDecisionFormComponent,
  ],
  providers: [provideIcons({ lucideScale }), provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="automation.rules-engine-decision.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideScale"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('automation.rules-engine-decision.RulesEngineDecision') }}
          </h1>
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
            data-tour="automation.rules-engine-decision.save"
            hlmBtn
            size="sm"
            form="rules-engine-decision-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>
              {{ t('automation.rules-engine-decision.RulesEngineDecisionDetails') }}
            </h3>
            <p hlmCardDescription>
              {{ t('automation.rules-engine-decision.RulesEngineDecisionDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-rules-engine-decision-form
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
export default class RulesEngineDecisionDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<AutomationRulesEngineDecision>({
    listConfig: RULES_ENGINE_DECISION_LIST_CONFIG,
    detailConfig: RULES_ENGINE_DECISION_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.RulesEngineDecisions', link: '/automation/rules-engine-decision' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as
      AutomationRulesEngineDecision | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: AutomationRulesEngineDecision): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/automation/rules-engine-decision']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/automation/rules-engine-decision']);
  }
}
