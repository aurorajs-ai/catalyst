import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { injectAgentManagerApi, type AgentActivation } from '../data-access/agent-manager.fetcher';

/** Who activated what, when, with which battery and why. */
@Component({
  selector: 'au-agent-activations',
  imports: [DatePipe, TranslocoDirective, HlmTableImports],
  providers: [provideTranslocoScope('tools')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      class="rounded-md border"
      hlmTableContainer
    >
      <table hlmTable>
        <thead hlmTHead>
          <tr hlmTr>
            <th hlmTh>{{ t('tools.agent.ActivatedAt') }}</th>
            <th hlmTh>{{ t('tools.agent.ActivatedBy') }}</th>
            <th hlmTh>{{ t('tools.agent.Version') }}</th>
            <th hlmTh>{{ t('tools.agent.PreviousVersion') }}</th>
            <th hlmTh>{{ t('tools.agent.Battery') }}</th>
            <th hlmTh>{{ t('tools.agent.Reason') }}</th>
          </tr>
        </thead>
        <tbody hlmTBody>
          @for (activation of rows(); track activation.id) {
            <tr hlmTr>
              <td hlmTd>{{ activation.createdAt | date: 'dd-MM-yyyy HH:mm' }}</td>
              <td hlmTd>{{ activation.accountUsername ?? t('tools.agent.System') }}</td>
              <td hlmTd>{{ labelOf(activation.version) }}</td>
              <td hlmTd>{{ labelOf(activation.previousVersion) }}</td>
              <td hlmTd>
                @if (activation.batteryRun; as battery) {
                  {{ battery.createdAt | date: 'dd-MM-yyyy HH:mm' }}
                } @else {
                  {{ t('tools.agent.NoBattery') }}
                }
              </td>
              <td
                class="whitespace-normal"
                hlmTd
              >
                {{ activation.reason ?? '—' }}
              </td>
            </tr>
          } @empty {
            <tr hlmTr>
              <td
                class="text-muted-foreground text-center"
                colspan="6"
                hlmTd
              >
                {{ t('tools.agent.NoActivations') }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class AgentActivationsComponent {
  // injections
  private readonly api = injectAgentManagerApi();

  // inputs
  readonly agentId = input.required<string>();
  /** A new value asks the activations again. */
  readonly revision = input(0);

  // state
  private readonly activations = rxResource({
    params: () => ({ id: this.agentId(), revision: this.revision() }),
    stream: ({ params }) => this.api.getActivations(params.id),
  });
  protected readonly rows = computed(() =>
    this.activations.hasValue() ? this.activations.value() : [],
  );

  protected labelOf(version: AgentActivation['version'] | undefined): string {
    return version?.major ? `${version.major.number}.${version.minor}` : '—';
  }
}
