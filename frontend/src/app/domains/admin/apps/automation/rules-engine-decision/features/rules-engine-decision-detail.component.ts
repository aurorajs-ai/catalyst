/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-decision.module.yaml
 */
// #region AI customizations
// The module excludes every write operation, so the generated edit shell is replaced in place by
// this read-only view of one recorded decision (HR-CODEGEN-001). The generated form component
// stays unrouted, as in `state-machine-history`.
import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { formatIsoDateTime, listContainerClass, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideScale } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { type AutomationRulesEngineDecision } from '@src/src/app/aurora.types';
import { projectFacts, projectRules } from '../data-access/rules-engine-decision.derive';

const KNOWN_OUTCOMES: readonly string[] = ['held', 'not-held', 'error'];
const KNOWN_STATUSES: readonly string[] = ['succeeded', 'failed', 'excluded'];
const KEY = 'automation.rules-engine-decision';

@Component({
  imports: [
    TranslocoDirective,
    RouterLink,
    NgIcon,
    HlmBadgeImports,
    HlmButtonImports,
    HlmCardImports,
    HlmTableImports,
  ],
  providers: [provideIcons({ lucideScale, lucideArrowLeft }), provideTranslocoScope('automation')],
  template: `
    <ng-container *transloco="let t; scope: 'automation'">
      <div [class]="containerClass">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="automation.rules-engine-decision.header"
        >
          <div>
            <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <ng-icon
                name="lucideScale"
                class="text-[1em]"
              />
              {{ t('automation.rules-engine-decision.RulesEngineDecision') }}
            </h1>
            <p class="text-muted-foreground mt-1 text-sm">
              {{ t('automation.rules-engine-decision.Subtitle') }}
            </p>
          </div>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <a
            hlmBtn
            variant="outline"
            size="sm"
            routerLink="/automation/rules-engine-decision"
          >
            <ng-icon name="lucideArrowLeft" />
            {{ t('Back') }}
          </a>
        </div>

        <div class="space-y-6">
          <!-- Summary -->
          <section
            data-section="summary"
            hlmCard
          >
            <div hlmCardContent>
              <dl class="grid grid-cols-1 gap-6 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt class="text-muted-foreground mb-1 font-medium">
                    {{ t('automation.rules-engine-decision.CreatedAt') }}
                  </dt>
                  <dd class="tabular-nums">{{ createdAt }}</dd>
                </div>
                <div>
                  <dt class="text-muted-foreground mb-1 font-medium">
                    {{ t('automation.rules-engine-decision.EntityId') }}
                  </dt>
                  <dd>{{ item?.entity?.label }}</dd>
                </div>
                <div>
                  <dt class="text-muted-foreground mb-1 font-medium">
                    {{ t('automation.rules-engine-decision.ItemId') }}
                  </dt>
                  <dd class="break-all">{{ item?.itemId }}</dd>
                </div>
                <div>
                  <dt class="text-muted-foreground mb-1 font-medium">
                    {{ t('automation.rules-engine-decision.AccountId') }}
                  </dt>
                  <dd>{{ item?.account?.email }}</dd>
                </div>
              </dl>
            </div>
          </section>

          <!-- Facts -->
          <section
            data-section="facts"
            hlmCard
          >
            <div hlmCardHeader>
              <h2 hlmCardTitle>{{ t('automation.rules-engine-decision.Facts') }}</h2>
              <p hlmCardDescription>{{ t('automation.rules-engine-decision.FactsDescription') }}</p>
            </div>
            <div hlmCardContent>
              @if (facts.length === 0) {
                <p class="text-muted-foreground text-sm">
                  {{ t('automation.rules-engine-decision.NoFacts') }}
                </p>
              } @else {
                <div hlmTableContainer>
                  <table hlmTable>
                    <caption
                      class="sr-only"
                      hlmCaption
                    >
                      {{ t('automation.rules-engine-decision.Facts') }}
                    </caption>
                    <thead hlmTHead>
                      <tr hlmTr>
                        <th
                          scope="col"
                          hlmTh
                        >
                          {{ t('automation.rules-engine-decision.FieldCode') }}
                        </th>
                        <th
                          scope="col"
                          hlmTh
                        >
                          {{ t('automation.rules-engine-decision.Value') }}
                        </th>
                      </tr>
                    </thead>
                    <tbody hlmTBody>
                      @for (fact of facts; track fact.fieldCode) {
                        <tr hlmTr>
                          <td hlmTd>{{ fact.fieldCode }}</td>
                          <td hlmTd>
                            @if (fact.hasValue) {
                              {{ fact.value }}
                            } @else {
                              <span class="text-muted-foreground">
                                {{ t('automation.rules-engine-decision.NoValue') }}
                              </span>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </div>
          </section>

          <!-- Rules -->
          <section
            class="space-y-3"
            data-section="rules"
          >
            <div>
              <h2 class="text-lg font-semibold tracking-tight">
                {{ t('automation.rules-engine-decision.Rules') }}
              </h2>
              <p class="text-muted-foreground mt-1 text-sm">
                {{ t('automation.rules-engine-decision.RulesDescription') }}
              </p>
            </div>
            @if (rules.length === 0) {
              <p class="text-muted-foreground text-sm">
                {{ t('automation.rules-engine-decision.NoRules') }}
              </p>
            }
            @for (rule of rules; track $index) {
              <article
                [attr.data-rule]="rule.ruleId"
                hlmCard
              >
                <div hlmCardHeader>
                  <h3 hlmCardTitle>{{ rule.ruleName }}</h3>
                  <div class="flex flex-wrap items-center gap-2 text-sm">
                    <span
                      [variant]="rule.isMatched ? 'default' : 'outline'"
                      hlmBadge
                    >
                      {{
                        rule.isMatched
                          ? t('automation.rules-engine-decision.Matched')
                          : t('automation.rules-engine-decision.NotMatched')
                      }}
                    </span>
                    @if (rule.isStoppedAt) {
                      <span
                        data-testid="stop-marker"
                        variant="secondary"
                        hlmBadge
                      >
                        {{ t('automation.rules-engine-decision.StoppedHere') }}
                      </span>
                    }
                    @if (rule.priority !== null) {
                      <span class="text-muted-foreground">
                        {{ t('automation.rules-engine-decision.Priority') }}: {{ rule.priority }}
                      </span>
                    }
                  </div>
                </div>
                <div
                  class="space-y-6"
                  hlmCardContent
                >
                  <!-- Conditions -->
                  <div data-section="conditions">
                    <h4 class="mb-2 text-sm font-medium">
                      {{ t('automation.rules-engine-decision.Conditions') }}
                    </h4>
                    @if (rule.conditions.length === 0) {
                      <p class="text-muted-foreground text-sm">
                        {{ t('automation.rules-engine-decision.NoConditions') }}
                      </p>
                    } @else {
                      <div hlmTableContainer>
                        <table hlmTable>
                          <caption
                            class="sr-only"
                            hlmCaption
                          >
                            {{ t('automation.rules-engine-decision.Conditions') }}:
                            {{ rule.ruleName }}
                          </caption>
                          <thead hlmTHead>
                            <tr hlmTr>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.FieldCode') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Operator') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Operand') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Fact') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Outcome') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Error') }}
                              </th>
                            </tr>
                          </thead>
                          <tbody hlmTBody>
                            @for (condition of rule.conditions; track $index) {
                              @let outcomeKey = labelKey('outcome', condition.outcome);
                              <tr hlmTr>
                                <td hlmTd>{{ condition.fieldCode }}</td>
                                <td hlmTd>{{ condition.operatorCode }}</td>
                                <td hlmTd>{{ condition.operand }}</td>
                                <td hlmTd>
                                  @if (!condition.hasFact) {
                                    <span class="text-muted-foreground">
                                      {{ t('automation.rules-engine-decision.NotResolved') }}
                                    </span>
                                  } @else if (condition.fact === null) {
                                    <span class="text-muted-foreground">
                                      {{ t('automation.rules-engine-decision.NoValue') }}
                                    </span>
                                  } @else {
                                    {{ condition.fact }}
                                  }
                                </td>
                                <td hlmTd>
                                  <span
                                    [variant]="
                                      condition.outcome === 'error'
                                        ? 'destructive'
                                        : condition.outcome === 'held'
                                          ? 'secondary'
                                          : 'outline'
                                    "
                                    hlmBadge
                                  >
                                    {{ outcomeKey ? t(outcomeKey) : condition.outcome }}
                                  </span>
                                </td>
                                <td hlmTd>{{ condition.errorMessage }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>

                  <!-- Actions -->
                  <div data-section="actions">
                    <h4 class="mb-2 text-sm font-medium">
                      {{ t('automation.rules-engine-decision.Actions') }}
                    </h4>
                    @if (rule.actions.length === 0) {
                      <p class="text-muted-foreground text-sm">
                        {{ t('automation.rules-engine-decision.NoActions') }}
                      </p>
                    } @else {
                      <div hlmTableContainer>
                        <table hlmTable>
                          <caption
                            class="sr-only"
                            hlmCaption
                          >
                            {{ t('automation.rules-engine-decision.Actions') }}: {{ rule.ruleName }}
                          </caption>
                          <thead hlmTHead>
                            <tr hlmTr>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.ActionType') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Parameters') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Status') }}
                              </th>
                              <th
                                scope="col"
                                hlmTh
                              >
                                {{ t('automation.rules-engine-decision.Error') }}
                              </th>
                            </tr>
                          </thead>
                          <tbody hlmTBody>
                            @for (action of rule.actions; track $index) {
                              @let statusKey = labelKey('status', action.status);
                              <tr hlmTr>
                                <td hlmTd>{{ action.actionTypeCode }}</td>
                                <td hlmTd>
                                  @for (parameter of action.parameters; track parameter.name) {
                                    <div>
                                      <span class="text-muted-foreground">
                                        {{ parameter.name }}:
                                      </span>
                                      {{ parameter.value }}
                                    </div>
                                  }
                                </td>
                                <td hlmTd>
                                  <span
                                    [variant]="
                                      action.status === 'failed'
                                        ? 'destructive'
                                        : action.status === 'succeeded'
                                          ? 'secondary'
                                          : 'outline'
                                    "
                                    hlmBadge
                                  >
                                    {{ statusKey ? t(statusKey) : action.status }}
                                  </span>
                                </td>
                                <td hlmTd>{{ action.errorMessage }}</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    }
                  </div>
                </div>
              </article>
            }
          </section>
        </div>
      </div>
    </ng-container>
  `,
})
export default class RulesEngineDecisionDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  // state: the decision is a frozen copy, so it is read once from the resolver
  protected readonly item = this.route.snapshot.data['item'] as
    AutomationRulesEngineDecision | null | undefined;
  protected readonly createdAt = formatIsoDateTime(this.item?.createdAt);
  protected readonly facts = projectFacts(this.item?.facts);
  protected readonly rules = projectRules({
    facts: this.item?.facts,
    rules: this.item?.rules,
    stoppedAtRuleId: this.item?.stoppedAtRuleId,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.RulesEngineDecisions', link: '/automation/rules-engine-decision' },
    { translation: 'navigation.RulesEngineDecision' },
  ]);

  /** The translation key of a recorded code, or null for one this screen does not know. */
  protected labelKey(group: 'outcome' | 'status', value: string): string | null {
    const known = group === 'outcome' ? KNOWN_OUTCOMES : KNOWN_STATUSES;
    return known.includes(value) ? `${KEY}.${group}.${value}` : null;
  }
}
// #endregion
