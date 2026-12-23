import { Component, computed, model } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { formatJson } from '../data-access/agent-manager.derive';
import { injectAgentManagerApi, type AgentCase } from '../data-access/agent-manager.fetcher';

/** What one test case holds, to read only. */
@Component({
  selector: 'au-agent-case-dialog',
  imports: [TranslocoDirective, HlmButtonImports, HlmDialogImports, HlmSpinnerImports],
  providers: [provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <hlm-dialog
        [state]="testCase() ? 'open' : 'closed'"
        (closed)="testCase.set(null)"
      >
        <hlm-dialog-content
          *hlmDialogPortal="let ctx"
          class="max-h-[85vh] overflow-y-auto sm:max-w-2xl"
        >
          <hlm-dialog-header>
            <h3 hlmDialogTitle>{{ t('tools.agent.CaseTitle', { name: testCase()?.name }) }}</h3>
            <p hlmDialogDescription>{{ t('tools.agent.CaseMessage') }}</p>
          </hlm-dialog-header>

          @if (sections(); as sections) {
            @for (section of sections; track section.label) {
              <div class="space-y-1">
                <h4 class="text-sm font-medium">{{ t(section.label) }}</h4>
                <pre class="bg-muted overflow-x-auto rounded-md p-3 text-xs whitespace-pre-wrap">{{
                  section.value
                }}</pre>
              </div>
            }
          } @else if (detail.isLoading()) {
            <hlm-spinner [aria-label]="t('tools.agent.Loading')" />
          }

          <hlm-dialog-footer>
            <button
              type="button"
              hlmBtn
              variant="outline"
              (click)="ctx.close()"
            >
              {{ t('Close') }}
            </button>
          </hlm-dialog-footer>
        </hlm-dialog-content>
      </hlm-dialog>
    </ng-container>
  `,
})
export class AgentCaseDialogComponent {
  // injections
  private readonly api = injectAgentManagerApi();

  // inputs
  readonly testCase = model<AgentCase | null>(null);

  // state
  protected readonly detail = rxResource({
    params: () => this.testCase()?.id,
    stream: ({ params }) => this.api.getCase(params),
  });
  protected readonly sections = computed(() => {
    const detail = this.detail.hasValue() ? this.detail.value() : null;
    if (!detail) return null;
    // A case holds an input or starting data, never both.
    const source = detail.input
      ? { label: 'tools.agent.CaseInput', value: detail.input }
      : { label: 'tools.agent.CaseStartingData', value: detail.startingData };

    return [source, { label: 'tools.agent.ExpectedValues', value: detail.expectedValues }].map(
      ({ label, value }) => ({ label, value: formatJson(value) }),
    );
  });
}
