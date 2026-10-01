/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-rule.aurora.yaml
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
import {
  type AutomationRulesEngineEntity,
  type AutomationRulesEngineRule,
} from '@src/src/app/aurora.types';
import { RulesEngineActionListComponent } from '../../rules-engine-action/features';
import { RulesEngineConditionListComponent } from '../../rules-engine-condition/features';
import { RULES_ENGINE_RULE_DETAIL_CONFIG } from '../data-access/rules-engine-rule.detail-config';
import { RULES_ENGINE_RULE_LIST_CONFIG } from '../data-access/rules-engine-rule.list-config';
import { RulesEngineRuleFormComponent } from './rules-engine-rule-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    RulesEngineRuleFormComponent,
    RulesEngineConditionListComponent,
    RulesEngineActionListComponent,
  ],
  providers: [provideIcons({ lucideScale }), provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideScale"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('automation.rules-engine-rule.RulesEngineRule') }}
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
            hlmBtn
            size="sm"
            form="rules-engine-rule-form"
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
            <h3 hlmCardTitle>{{ t('automation.rules-engine-rule.RulesEngineRuleDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('automation.rules-engine-rule.RulesEngineRuleDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-rules-engine-rule-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [entityOptions]="entityOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('automation.rules-engine-condition.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <au-rules-engine-condition-list
                [parentFilter]="{ field: 'ruleId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
              />
            </div>
          </section>
        }

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('automation.rules-engine-action.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <au-rules-engine-action-list
                [parentFilter]="{ field: 'ruleId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class RulesEngineRuleDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<AutomationRulesEngineRule>({
    listConfig: RULES_ENGINE_RULE_LIST_CONFIG,
    detailConfig: RULES_ENGINE_RULE_DETAIL_CONFIG,
  });

  readonly entityOptions = signal<AutomationRulesEngineEntity[]>([]);

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.RulesEngineRules', link: '/automation/rules-engine-rule' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: AutomationRulesEngineRule | null;
          entityOptions?: AutomationRulesEngineEntity[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.entityOptions.set(data?.entityOptions ?? []);
  }

  async onSave(value: AutomationRulesEngineRule): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/automation/rules-engine-rule']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/automation/rules-engine-rule']);
  }
}
