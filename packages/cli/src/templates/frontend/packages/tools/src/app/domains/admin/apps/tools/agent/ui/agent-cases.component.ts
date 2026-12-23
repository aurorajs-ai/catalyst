import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { CurrentAccountService } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideMoreHorizontal, lucideTrash2, lucideUpload } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { injectAgentManagerApi, type AgentCase } from '../data-access/agent-manager.fetcher';
import { AgentCaseDialogComponent } from './agent-case-dialog.component';
import { AgentCaseLoadDialogComponent } from './agent-case-load-dialog.component';

/** The test cases of one major version: open one, delete one, or load a file of them. */
@Component({
  selector: 'au-agent-cases',
  imports: [
    DatePipe,
    TranslocoDirective,
    NgIcon,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmDropdownMenuImports,
    HlmSpinnerImports,
    HlmTableImports,
    AgentCaseDialogComponent,
    AgentCaseLoadDialogComponent,
  ],
  providers: [
    provideTranslocoScope('tools'),
    provideIcons({ lucideEye, lucideMoreHorizontal, lucideTrash2, lucideUpload }),
  ],
  host: { class: 'block' },
  template: `
    <section
      *transloco="let t; scope: 'tools'"
      class="space-y-3"
    >
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 class="font-semibold">{{ t('tools.agent.TestCases') }}</h3>
          <p class="text-muted-foreground text-sm">{{ t('tools.agent.TestCasesDescription') }}</p>
        </div>
        @if (canLoad()) {
          <button
            type="button"
            hlmBtn
            size="sm"
            variant="outline"
            (click)="loadOpen.set(true)"
          >
            <ng-icon name="lucideUpload" />
            {{ t('tools.agent.LoadCases') }}
          </button>
        }
      </div>

      @if (loading()) {
        <div class="flex justify-center py-6">
          <hlm-spinner [aria-label]="t('tools.agent.Loading')" />
        </div>
      } @else if (canRead()) {
        <div
          class="rounded-md border"
          hlmTableContainer
        >
          <table hlmTable>
            <thead hlmTHead>
              <tr hlmTr>
                <th hlmTh>{{ t('tools.agent.CaseName') }}</th>
                <th hlmTh>{{ t('tools.agent.CaseOrigin') }}</th>
                <th hlmTh>{{ t('tools.agent.Date') }}</th>
                <th hlmTh>
                  <span class="sr-only">{{ t('tools.agent.Actions') }}</span>
                </th>
              </tr>
            </thead>
            <tbody hlmTBody>
              @for (testCase of cases(); track testCase.id) {
                <tr hlmTr>
                  <td
                    class="whitespace-normal"
                    hlmTd
                  >
                    {{ testCase.name }}
                  </td>
                  <td hlmTd>
                    {{
                      testCase.runId
                        ? t('tools.agent.CaseFromRun')
                        : t('tools.agent.CaseNotFromRun')
                    }}
                  </td>
                  <td hlmTd>{{ testCase.createdAt | date: 'dd-MM-yyyy HH:mm' }}</td>
                  <td
                    class="text-right"
                    hlmTd
                  >
                    <button
                      type="button"
                      class="h-6 w-6 p-0.5"
                      [attr.aria-label]="t('tools.agent.CaseActions', { name: testCase.name })"
                      [hlmDropdownMenuTrigger]="menu"
                      align="end"
                      hlmBtn
                      variant="ghost"
                    >
                      <ng-icon name="lucideMoreHorizontal" />
                    </button>
                    <ng-template #menu>
                      <hlm-dropdown-menu class="min-w-40">
                        <button
                          hlmDropdownMenuItem
                          (click)="toView.set(testCase)"
                        >
                          <ng-icon name="lucideEye" />
                          {{ t('tools.agent.View') }}
                        </button>
                        @if (canDelete()) {
                          <button
                            class="text-destructive"
                            hlmDropdownMenuItem
                            (click)="askDelete(testCase)"
                          >
                            <ng-icon name="lucideTrash2" />
                            {{ t('Delete') }}
                          </button>
                        }
                      </hlm-dropdown-menu>
                    </ng-template>
                  </td>
                </tr>
              } @empty {
                <tr hlmTr>
                  <td
                    class="text-muted-foreground text-center"
                    colspan="4"
                    hlmTd
                  >
                    {{ t('tools.agent.NoCases') }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <au-agent-case-dialog [(testCase)]="toView" />
      <au-agent-case-load-dialog
        [(open)]="loadOpen"
        (loaded)="changed.emit()"
      />

      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('tools.agent.DeleteCaseTitle', { name: toDelete()?.name }) }}
            </h2>
            <p hlmAlertDialogDescription>{{ t('tools.agent.DeleteCaseMessage') }}</p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button
              hlmAlertDialogCancel
              (click)="ctx.close()"
            >
              {{ t('Cancel') }}
            </button>
            <button
              hlmAlertDialogAction
              (click)="deleteCase(); ctx.close()"
            >
              {{ t('Delete') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </section>
  `,
})
export class AgentCasesComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly cases = input.required<AgentCase[]>();
  readonly loading = input(false);

  // outputs
  readonly changed = output<void>();

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // permissions
  protected readonly canRead = this.permission('get');
  protected readonly canLoad = this.permission('load');
  protected readonly canDelete = this.permission('delete');

  // state
  protected readonly toView = signal<AgentCase | null>(null);
  protected readonly toDelete = signal<AgentCase | null>(null);
  protected readonly loadOpen = signal(false);

  protected askDelete(testCase: AgentCase): void {
    this.toDelete.set(testCase);
    this.deleteDialog()?.open();
  }

  protected deleteCase(): void {
    this.api.deleteCase(this.toDelete()!.id).subscribe({
      next: () => {
        toast.success(this.transloco.translate('tools.agent.CaseDeleted'));
        this.changed.emit();
      },
      // The error link has already shown the message.
      error: () => undefined,
    });
  }

  private permission(action: string) {
    return computed(() => this.account.hasPermission(`tools.agentCase.${action}`));
  }
}
