import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { CurrentAccountService, StatusBadge, type StatusColorMap } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCopyPlus,
  lucideDownload,
  lucideEye,
  lucideMoreHorizontal,
  lucidePencil,
  lucidePlay,
  lucideTrash2,
  lucideUpload,
} from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  injectAgentManagerApi,
  type AgentMajor,
  type AgentVersion,
} from '../data-access/agent-manager.fetcher';
import { AgentActivationDialogComponent } from './agent-activation-dialog.component';
import { AgentVersionEditorComponent } from './agent-version-editor.component';
import { AgentVersionImportDialogComponent } from './agent-version-import-dialog.component';

/** The minor versions of one major version, and the content of the one that is open. */
@Component({
  selector: 'au-agent-versions',
  imports: [
    TranslocoDirective,
    NgIcon,
    StatusBadge,
    HlmAlertDialogImports,
    HlmButtonImports,
    HlmDropdownMenuImports,
    HlmSpinnerImports,
    HlmTableImports,
    AgentActivationDialogComponent,
    AgentVersionEditorComponent,
    AgentVersionImportDialogComponent,
  ],
  providers: [
    provideTranslocoScope('tools'),
    provideIcons({
      lucideCopyPlus,
      lucideDownload,
      lucideEye,
      lucideMoreHorizontal,
      lucidePencil,
      lucidePlay,
      lucideTrash2,
      lucideUpload,
    }),
  ],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'tools'"
      class="space-y-3"
    >
      @if (opened(); as version) {
        <au-agent-version-editor
          [major]="major()"
          [version]="version"
          (back)="openId.set(null)"
          (saved)="versions.reload()"
        />
      } @else {
        @if (canImport()) {
          <div class="flex justify-end">
            <button
              type="button"
              hlmBtn
              size="sm"
              variant="outline"
              (click)="importOpen.set(true)"
            >
              <ng-icon name="lucideUpload" />
              {{ t('tools.agent.Import') }}
            </button>
          </div>
        }
        @if (versions.isLoading() && !versions.hasValue()) {
          <div class="flex justify-center py-6">
            <hlm-spinner [aria-label]="t('tools.agent.Loading')" />
          </div>
        } @else {
          <div
            class="rounded-md border"
            hlmTableContainer
          >
            <table hlmTable>
              <thead hlmTHead>
                <tr hlmTr>
                  <th hlmTh>{{ t('tools.agent.Version') }}</th>
                  <th hlmTh>{{ t('tools.agent.Status') }}</th>
                  <th hlmTh>{{ t('tools.agent.Provider') }}</th>
                  <th hlmTh>{{ t('tools.agent.Model') }}</th>
                  <th hlmTh>
                    <span class="sr-only">{{ t('tools.agent.Actions') }}</span>
                  </th>
                </tr>
              </thead>
              <tbody hlmTBody>
                @for (version of rows(); track version.id) {
                  <tr hlmTr>
                    <td hlmTd>{{ labelOf(version) }}</td>
                    <td hlmTd>
                      <au-status-badge
                        [colors]="statusColors"
                        [status]="version.status"
                        prefix="tools.agent.VersionStatus"
                      />
                    </td>
                    <td hlmTd>{{ version.provider }}</td>
                    <td hlmTd>{{ version.model }}</td>
                    <td
                      class="text-right"
                      hlmTd
                    >
                      <button
                        type="button"
                        class="h-6 w-6 p-0.5"
                        [attr.aria-label]="
                          t('tools.agent.RowActions', { version: labelOf(version) })
                        "
                        [hlmDropdownMenuTrigger]="menu"
                        align="end"
                        hlmBtn
                        variant="ghost"
                      >
                        <ng-icon name="lucideMoreHorizontal" />
                      </button>
                      <ng-template #menu>
                        <hlm-dropdown-menu class="min-w-48">
                          <button
                            hlmDropdownMenuItem
                            (click)="openId.set(version.id)"
                          >
                            @if (canEdit() && version.status === 'DRAFT') {
                              <ng-icon name="lucidePencil" />
                              {{ t('Edit') }}
                            } @else {
                              <ng-icon name="lucideEye" />
                              {{ t('tools.agent.View') }}
                            }
                          </button>
                          @if (canEdit()) {
                            <button
                              hlmDropdownMenuItem
                              (click)="createDraft(version)"
                            >
                              <ng-icon name="lucideCopyPlus" />
                              {{ t('tools.agent.NewDraft') }}
                            </button>
                          }
                          @if (canActivate() && version.status !== 'ACTIVE') {
                            <button
                              hlmDropdownMenuItem
                              (click)="toActivate.set(version)"
                            >
                              <ng-icon name="lucidePlay" />
                              {{
                                version.status === 'DRAFT'
                                  ? t('tools.agent.Activate')
                                  : t('tools.agent.Reactivate')
                              }}
                            </button>
                          }
                          @if (canExport()) {
                            <button
                              hlmDropdownMenuItem
                              (click)="exportVersion(version)"
                            >
                              <ng-icon name="lucideDownload" />
                              {{ t('tools.agent.Export') }}
                            </button>
                          }
                          @if (canDelete() && version.status === 'DRAFT') {
                            <button
                              class="text-destructive"
                              hlmDropdownMenuItem
                              (click)="askDelete(version)"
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
                      colspan="5"
                      hlmTd
                    >
                      {{ t('tools.agent.NoVersions') }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }

      <au-agent-activation-dialog
        [(version)]="toActivate"
        [label]="toActivateLabel()"
        (activated)="onActivated()"
      />
      <au-agent-version-import-dialog
        [(open)]="importOpen"
        (imported)="onImported($event)"
      />

      <hlm-alert-dialog>
        <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
          <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>
              {{ t('tools.agent.DeleteDraftTitle', { version: toDeleteLabel() }) }}
            </h2>
            <p hlmAlertDialogDescription>{{ t('tools.agent.DeleteDraftMessage') }}</p>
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
              (click)="deleteDraft(); ctx.close()"
            >
              {{ t('Delete') }}
            </button>
          </hlm-alert-dialog-footer>
        </hlm-alert-dialog-content>
      </hlm-alert-dialog>
    </div>
  `,
})
export class AgentVersionsComponent {
  // injections
  private readonly account = inject(CurrentAccountService);
  private readonly api = injectAgentManagerApi();
  private readonly transloco = inject(TranslocoService);

  // inputs
  readonly major = input.required<AgentMajor>();

  // outputs
  readonly activated = output<void>();
  readonly imported = output<AgentVersion>();

  // widgets
  private readonly deleteDialog = viewChild(HlmAlertDialog);

  // permissions
  protected readonly canEdit = this.permission('editDraft');
  protected readonly canActivate = this.permission('activate');
  protected readonly canDelete = this.permission('delete');
  protected readonly canExport = this.permission('export');
  protected readonly canImport = this.permission('import');

  // state
  protected readonly statusColors: StatusColorMap = {
    DRAFT: 'amber',
    ACTIVE: 'green',
    RETIRED: 'gray',
  };
  protected readonly versions = rxResource({
    params: () => this.major().id,
    stream: ({ params }) => this.api.getVersions(params),
  });
  protected readonly rows = computed(() => (this.versions.hasValue() ? this.versions.value() : []));
  // Kept by id, so a draft just created or imported opens once the list holds it.
  protected readonly openId = signal<string | null>(null);
  protected readonly opened = computed(
    () => this.rows().find((version) => version.id === this.openId()) ?? null,
  );
  protected readonly toActivate = signal<AgentVersion | null>(null);
  protected readonly toActivateLabel = computed(() => this.labelOfOptional(this.toActivate()));
  private readonly toDelete = signal<AgentVersion | null>(null);
  protected readonly toDeleteLabel = computed(() => this.labelOfOptional(this.toDelete()));
  protected readonly importOpen = signal(false);

  protected labelOf(version: AgentVersion): string {
    return `${this.major().number}.${version.minor}`;
  }

  protected createDraft(source: AgentVersion): void {
    this.api.createDraft(source.id).subscribe({
      next: (draft) => {
        this.notify('DraftCreated', draft);
        this.openId.set(draft.id);
        this.versions.reload();
      },
      // The error link has already shown the message.
      error: () => undefined,
    });
  }

  protected exportVersion(version: AgentVersion): void {
    this.api.exportVersion(version.id).subscribe({
      next: ({ fileName, content }) => {
        const url = URL.createObjectURL(new Blob([content], { type: 'text/yaml' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
      },
      error: () => undefined,
    });
  }

  protected askDelete(version: AgentVersion): void {
    this.toDelete.set(version);
    this.deleteDialog()?.open();
  }

  protected deleteDraft(): void {
    this.api.deleteDraft(this.toDelete()!.id).subscribe({
      next: () => {
        toast.success(this.transloco.translate('tools.agent.DraftDeleted'));
        this.versions.reload();
      },
      error: () => undefined,
    });
  }

  protected onActivated(): void {
    this.versions.reload();
    this.activated.emit();
  }

  protected onImported(draft: AgentVersion): void {
    this.openId.set(draft.id);
    // A draft of another major version is listed once the screen moves to it.
    if (draft.majorId === this.major().id) this.versions.reload();
    this.imported.emit(draft);
  }

  private notify(key: string, version: AgentVersion): void {
    toast.success(
      this.transloco.translate(`tools.agent.${key}`, {
        version: this.labelOf(version),
      }),
    );
  }

  private labelOfOptional(version: AgentVersion | null): string {
    return version ? this.labelOf(version) : '';
  }

  private permission(action: string) {
    return computed(() => this.account.hasPermission(`tools.agentVersion.${action}`));
  }
}
