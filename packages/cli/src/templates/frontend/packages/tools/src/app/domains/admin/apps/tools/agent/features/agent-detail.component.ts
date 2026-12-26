/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { Component, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CurrentAccountService,
  listContainerClass,
  useAggregateShell,
  useBreadcrumbs,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideBrainCircuit } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmNativeSelectImports } from '@spartan-ng/helm/native-select';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';
import { type ToolsAgent } from '@src/src/app/aurora.types';
import { newestMajor } from '../data-access/agent-manager.derive';
import {
  injectAgentManagerApi,
  type AgentMajor,
  type AgentVersion,
} from '../data-access/agent-manager.fetcher';
import { injectAgentNumberFormat } from '../data-access/agent-manager.format';
import { AGENT_DETAIL_CONFIG } from '../data-access/agent.detail-config';
import { AGENT_LIST_CONFIG } from '../data-access/agent.list-config';
import { AgentActivationsComponent } from '../ui/agent-activations.component';
import { AgentCorrectionsComponent } from '../ui/agent-corrections.component';
import { AgentMajorStateComponent } from '../ui/agent-major-state.component';
import { AgentTestsComponent } from '../ui/agent-tests.component';
import { AgentUsageComponent } from '../ui/agent-usage.component';
import { AgentVersionsComponent } from '../ui/agent-versions.component';
import { AgentFormComponent } from './agent-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmFieldImports,
    HlmNativeSelectImports,
    HlmSpinnerImports,
    HlmTabsImports,
    AgentActivationsComponent,
    AgentCorrectionsComponent,
    AgentFormComponent,
    AgentMajorStateComponent,
    AgentTestsComponent,
    AgentUsageComponent,
    AgentVersionsComponent,
  ],
  providers: [
    provideIcons({ lucideArrowLeft, lucideBrainCircuit }),
    provideTranslocoScope('tools'),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      [class]="containerClass"
    >
      <!-- Header -->
      <div
        class="mb-2 flex items-center justify-between gap-2"
        data-tour="tools.agent.header"
      >
        <div>
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideBrainCircuit"
              class="text-[1em]"
            />
            {{ agent()?.code }}
          </h1>
          <p class="text-muted-foreground mt-1 text-sm">{{ agent()?.boundedContext }}</p>
        </div>
        <button
          type="button"
          hlmBtn
          size="sm"
          variant="outline"
          (click)="onBack()"
        >
          <ng-icon name="lucideArrowLeft" />
          {{ t('Back') }}
        </button>
      </div>

      <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
        @if (canReadMajors()) {
          <section
            class="lg:col-span-2"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('tools.agent.State') }}</h3>
              <p hlmCardDescription>{{ t('tools.agent.StateDescription') }}</p>
            </div>
            <div
              class="space-y-3"
              hlmCardContent
            >
              @if (selectedMajor(); as major) {
                <hlm-field class="sm:w-48">
                  <label
                    for="agent-major"
                    hlmFieldLabel
                  >
                    {{ t('tools.agent.Major') }}
                  </label>
                  <hlm-native-select
                    [value]="major.id"
                    selectId="agent-major"
                    (valueChange)="selectedMajorId.set($event ?? null)"
                  >
                    @for (option of majorList(); track option.id) {
                      <option
                        [selected]="option.id === major.id"
                        [value]="option.id"
                        hlmNativeSelectOption
                      >
                        {{ option.number }}
                      </option>
                    }
                  </hlm-native-select>
                </hlm-field>
                <au-agent-major-state
                  [major]="major"
                  (checked)="onChecked($event)"
                />
              } @else if (majors.isLoading()) {
                <hlm-spinner [aria-label]="t('tools.agent.Loading')" />
              } @else {
                <p class="text-muted-foreground text-sm">{{ t('tools.agent.NoMajors') }}</p>
              }
            </div>
          </section>
        }

        <section
          data-testid="settings"
          data-tour="tools.agent.save"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('tools.agent.AgentDetails') }}</h3>
            <p hlmCardDescription>{{ t('tools.agent.AgentDetailsDescription') }}</p>
          </div>
          <div
            class="space-y-4"
            hlmCardContent
          >
            @if (canUpdate()) {
              <au-agent-form
                #form
                class="block"
                [initial]="shell.initial()"
                mode="edit"
                (save)="onSave($event)"
              />
              <div class="flex justify-end">
                <button
                  type="submit"
                  [disabled]="
                    form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
                  "
                  form="agent-form"
                  hlmBtn
                  size="sm"
                >
                  @if (shell.loading()) {
                    <hlm-spinner />
                  }
                  {{ t('Save') }}
                </button>
              </div>
            } @else {
              <dl class="grid grid-cols-2 gap-2 text-sm">
                <dt class="text-muted-foreground">{{ t('tools.agent.Threshold') }}</dt>
                <dd>{{ agent()?.threshold }}</dd>
                <dt class="text-muted-foreground">{{ t('tools.agent.MonthlyTokenLimit') }}</dt>
                <dd>{{ limitText() ?? t('tools.agent.NoLimit') }}</dd>
              </dl>
            }
          </div>
        </section>
      </div>

      <hlm-tabs
        class="block"
        [tab]="activeTab()"
        (tabActivated)="activeTab.set($event)"
      >
        <hlm-tabs-list>
          @if (canReadVersions()) {
            <button hlmTabsTrigger="versions">{{ t('tools.agent.Versions') }}</button>
          }
          <button hlmTabsTrigger="usage">{{ t('tools.agent.Usage') }}</button>
          @if (canReadActivations()) {
            <button hlmTabsTrigger="activations">{{ t('tools.agent.Activations') }}</button>
          }
          @if (canReadTests()) {
            <button hlmTabsTrigger="tests">{{ t('tools.agent.Tests') }}</button>
          }
          @if (canReadCorrections()) {
            <button hlmTabsTrigger="corrections">{{ t('tools.agent.Corrections') }}</button>
          }
        </hlm-tabs-list>

        @if (canReadVersions()) {
          <div
            class="pt-2"
            hlmTabsContent="versions"
          >
            @if (selectedMajor(); as major) {
              <au-agent-versions
                [major]="major"
                (activated)="onActivated()"
                (imported)="onImported($event)"
              />
            }
          </div>
        }
        <div
          class="pt-2"
          hlmTabsContent="usage"
        >
          @if (agent(); as agent) {
            <au-agent-usage
              [agentId]="agent.id"
              [revision]="revision()"
            />
          }
        </div>
        @if (canReadActivations()) {
          <div
            class="pt-2"
            hlmTabsContent="activations"
          >
            @if (agent(); as agent) {
              <au-agent-activations
                [agentId]="agent.id"
                [revision]="revision()"
              />
            }
          </div>
        }
        <!-- Built only while open: closing the tab ends its polling. -->
        @if (canReadTests()) {
          <div
            class="pt-2"
            hlmTabsContent="tests"
          >
            @if (activeTab() === 'tests' && selectedMajor(); as major) {
              <au-agent-tests [major]="major" />
            }
          </div>
        }
        @if (canReadCorrections()) {
          <div
            class="pt-2"
            hlmTabsContent="corrections"
          >
            @if (activeTab() === 'corrections' && selectedMajor(); as major) {
              <au-agent-corrections [major]="major" />
            }
          </div>
        }
      </hlm-tabs>
    </div>
  `,
})
export default class AgentDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();
  private readonly formatNumber = injectAgentNumberFormat();

  // widgets
  private readonly form = viewChild(AgentFormComponent);

  // layout
  protected readonly containerClass = listContainerClass('standalone');

  readonly shell = useAggregateShell<ToolsAgent>({
    listConfig: AGENT_LIST_CONFIG,
    detailConfig: AGENT_DETAIL_CONFIG,
  });
  protected readonly agent = this.shell.initial;

  // permissions
  protected readonly canUpdate = computed(() => this.account.hasPermission('tools.agent.update'));
  protected readonly canReadMajors = computed(() =>
    this.account.hasPermission('tools.agentMajor.get'),
  );
  // A version is read with the shape of its major version.
  protected readonly canReadVersions = computed(
    () => this.canReadMajors() && this.account.hasPermission('tools.agentVersion.get'),
  );
  protected readonly canReadActivations = computed(() =>
    this.account.hasPermission('tools.agentActivation.get'),
  );

  protected readonly canReadTests = computed(
    () =>
      this.canReadMajors() &&
      ['agentCase.get', 'agentCase.load', 'agentBatteryRun.get'].some((permission) =>
        this.account.hasPermission(`tools.${permission}`),
      ),
  );
  protected readonly canReadCorrections = computed(
    () => this.canReadMajors() && this.account.hasPermission('tools.agentCorrection.get'),
  );

  // signals
  /** Grows when something changed that the tabs show. */
  protected readonly revision = signal(0);
  protected readonly majors = rxResource({
    params: () => (this.canReadMajors() ? this.agent()?.id : undefined),
    stream: ({ params }) => this.api.getMajors(params),
  });
  protected readonly majorList = computed(() =>
    this.majors.hasValue() ? this.majors.value() : [],
  );
  protected readonly selectedMajorId = linkedSignal<AgentMajor[], string | null>({
    source: this.majorList,
    computation: (majors, previous) =>
      majors.find((major) => major.id === previous?.value)?.id ?? newestMajor(majors)?.id ?? null,
  });
  protected readonly selectedMajor = computed(
    () => this.majorList().find((major) => major.id === this.selectedMajorId()) ?? null,
  );
  protected readonly activeTab = linkedSignal<string>(() =>
    this.canReadVersions() ? 'versions' : 'usage',
  );
  protected readonly limitText = computed(() => {
    const limit = this.agent()?.monthlyTokenLimit;

    return limit === null || limit === undefined ? null : this.formatNumber(limit);
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Agents', link: '/tools/agent' },
    { translation: 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsAgent | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ToolsAgent): Promise<void> {
    try {
      await this.shell.save(value, 'edit');
      await this.shell.fetchForEdit(value.id);
      this.form()?.signalForm().reset();
      this.revision.update((revision) => revision + 1);
      toast.success(this.transloco.translate('tools.agent.SettingsSaved'));
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onBack(): void {
    this.router.navigate(['/tools/agent']);
  }

  protected onChecked(checked: AgentMajor): void {
    this.majors.value.update((majors) =>
      majors?.map((major) => (major.id === checked.id ? checked : major)),
    );
  }

  protected onImported({ majorId }: AgentVersion): void {
    // The file names its agent, which can be another one.
    if (this.majorList().some((major) => major.id === majorId)) {
      this.selectedMajorId.set(majorId);
    } else {
      toast.warning(this.transloco.translate('tools.agent.ImportedInAnotherAgent'));
    }
  }

  protected onActivated(): void {
    // The activation saves the check that admitted the version as its state.
    this.majors.reload();
    this.revision.update((revision) => revision + 1);
  }
}
