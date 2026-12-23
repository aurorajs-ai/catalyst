import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CurrentAccountService } from '@aurora';
import { injectAgentManagerApi, type AgentMajor } from '../data-access/agent-manager.fetcher';
import { AgentBatteriesComponent } from './agent-batteries.component';
import { AgentCasesComponent } from './agent-cases.component';

/** The test cases of one major version and the batteries that run them. */
@Component({
  selector: 'au-agent-tests',
  imports: [AgentBatteriesComponent, AgentCasesComponent],
  host: { class: 'block space-y-6' },
  template: `
    @if (canReadCases() || canLoadCases()) {
      <au-agent-cases
        [cases]="rows()"
        [loading]="cases.isLoading() && !cases.hasValue()"
        (changed)="cases.reload()"
      />
    }
    @if (canReadBatteries()) {
      <au-agent-batteries
        [major]="major()"
        [caseCount]="cases.hasValue() ? rows().length : null"
        (startOpened)="cases.reload()"
      />
    }
  `,
})
export class AgentTestsComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();

  // inputs
  readonly major = input.required<AgentMajor>();

  // permissions
  protected readonly canReadCases = this.permission('tools.agentCase.get');
  protected readonly canLoadCases = this.permission('tools.agentCase.load');
  protected readonly canReadBatteries = this.permission('tools.agentBatteryRun.get');

  // state
  protected readonly cases = rxResource({
    params: () => (this.canReadCases() ? this.major().id : undefined),
    stream: ({ params }) => this.api.getCases(params),
  });
  protected readonly rows = computed(() => (this.cases.hasValue() ? this.cases.value() : []));

  private permission(name: string) {
    return computed(() => this.account.hasPermission(name));
  }
}
