// #region AI customizations
import { Component, inject, input, linkedSignal, signal, viewChildren } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheckCircle,
  lucideCircleSlash,
  lucideDatabaseBackup,
  lucidePlay,
  lucideRefreshCw,
  lucideShieldAlert,
  lucideTrash2,
  lucideUpload,
} from '@ng-icons/lucide';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { parseGqlFields } from '@src/src/@aurora/modules/graphql/parse-gql-fields';
import { type ToolsProcedure } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { lastValueFrom } from 'rxjs';
import { PROCEDURE_DETAIL_CONFIG } from '../data-access/procedure.detail-config';
import {
  checkScriptProcedureMutation,
  downScriptProcedureMutation,
  updateByIdMutation,
  upScriptProcedureMutation,
} from '../data-access/procedure.graphql';

/**
 * Enum to index the two dialogs returned by viewChildren(HlmAlertDialog).
 * Order must match the template declaration order.
 */
const enum DialogIndex {
  Install = 0,
  Uninstall = 1,
}

@Component({
  selector: 'au-procedure-view',
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmBadgeImports,
    HlmAlertDialogImports,
    HlmSwitchImports,
  ],
  providers: [
    provideIcons({
      lucideDatabaseBackup,
      lucideUpload,
      lucideTrash2,
      lucideCheckCircle,
      lucideRefreshCw,
      lucidePlay,
      lucideShieldAlert,
      lucideCircleSlash,
    }),
    provideTranslocoScope('tools'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      @if (current(); as proc) {
        <div class="space-y-6">
          <!-- Status badges + isActive toggle row -->
          <div class="flex flex-wrap items-center gap-3">
            <!-- isActive toggle (editable) -->
            <label class="flex items-center gap-2 text-sm font-medium">
              <hlm-switch
                [checked]="proc.isActive"
                [disabled]="loading()"
                (checkedChange)="toggleIsActive($event)"
              />
              {{ t('tools.procedure.IsActive') }}
            </label>

            <!-- isExecuted badge (read-only) -->
            <span
              [variant]="proc.isExecuted ? 'default' : 'outline'"
              hlmBadge
            >
              <ng-icon
                name="lucidePlay"
                class="mr-1 size-3"
              />
              {{
                t('tools.procedure.IsExecuted') +
                  ': ' +
                  (proc.isExecuted
                    ? t('tools.procedure.badges.Yes')
                    : t('tools.procedure.badges.No'))
              }}
            </span>

            <!-- drift badge (read-only) -->
            <span
              [variant]="proc.isUpdated ? 'destructive' : 'secondary'"
              hlmBadge
            >
              <ng-icon
                class="mr-1 size-3"
                [name]="proc.isUpdated ? 'lucideShieldAlert' : 'lucideCheckCircle'"
              />
              {{
                t('tools.procedure.badges.Drift') +
                  ': ' +
                  (proc.isUpdated
                    ? t('tools.procedure.badges.Detected')
                    : t('tools.procedure.badges.Clean'))
              }}
            </span>
          </div>

          <!-- Metadata row -->
          <div class="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            <div>
              <p class="text-muted-foreground font-medium">{{ t('tools.procedure.Type') }}</p>
              <p>{{ proc.type }}</p>
            </div>
            <div>
              <p class="text-muted-foreground font-medium">{{ t('tools.procedure.Version') }}</p>
              <p>{{ proc.version }}</p>
            </div>
            <div>
              <p class="text-muted-foreground font-medium">{{ t('tools.procedure.ExecutedAt') }}</p>
              <p>{{ proc.executedAt ?? '—' }}</p>
            </div>
            <div>
              <p class="text-muted-foreground font-medium">{{ t('tools.procedure.CheckedAt') }}</p>
              <p>{{ proc.checkedAt ?? '—' }}</p>
            </div>
          </div>

          <!-- Action buttons -->
          <div class="flex flex-wrap gap-2">
            <button
              hlmBtn
              size="sm"
              variant="outline"
              (click)="requestInstall()"
            >
              <ng-icon
                name="lucideUpload"
                class="mr-1"
              />
              {{ t('tools.procedure.actions.Install') }}
            </button>
            <button
              hlmBtn
              size="sm"
              variant="outline"
              (click)="requestUninstall()"
            >
              <ng-icon
                name="lucideTrash2"
                class="mr-1"
              />
              {{ t('tools.procedure.actions.Uninstall') }}
            </button>
            <button
              [disabled]="loading()"
              hlmBtn
              size="sm"
              variant="outline"
              (click)="runCheck()"
            >
              <ng-icon
                name="lucideRefreshCw"
                class="mr-1"
              />
              {{ t('tools.procedure.actions.Check') }}
            </button>
          </div>

          <!-- upScript read-only viewer -->
          <div>
            <p class="text-muted-foreground mb-1 text-sm font-medium">
              {{ t('tools.procedure.UpScript') }}
            </p>
            <pre
              aria-readonly="true"
              aria-label="up script"
              class="bg-muted overflow-auto rounded-md p-4 text-xs"
              >{{ proc.upScript ?? '' }}</pre
            >
          </div>

          <!-- downScript read-only viewer -->
          <div>
            <p class="text-muted-foreground mb-1 text-sm font-medium">
              {{ t('tools.procedure.DownScript') }}
            </p>
            <pre
              aria-readonly="true"
              aria-label="down script"
              class="bg-muted overflow-auto rounded-md p-4 text-xs"
              >{{ proc.downScript ?? '' }}</pre
            >
          </div>
        </div>

        <!-- Install confirmation dialog (index 0) -->
        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>{{ t('tools.procedure.dialogs.ConfirmInstall') }}</h2>
              <p hlmAlertDialogDescription>
                {{ t('tools.procedure.dialogs.ConfirmInstallDescription', { name: proc.name }) }}
              </p>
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
                (click)="confirmInstall(); ctx.close()"
              >
                {{ t('tools.procedure.actions.Install') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>

        <!-- Uninstall confirmation dialog (index 1) -->
        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>{{ t('tools.procedure.dialogs.ConfirmUninstall') }}</h2>
              <p hlmAlertDialogDescription>
                {{ t('tools.procedure.dialogs.ConfirmUninstallDescription', { name: proc.name }) }}
              </p>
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
                (click)="confirmUninstall(); ctx.close()"
              >
                {{ t('tools.procedure.actions.Uninstall') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>
      }
    </ng-container>
  `,
})
export default class ProcedureViewComponent {
  // injections
  private readonly apollo = inject(Apollo);

  // inputs
  readonly procedure = input<ToolsProcedure | null>(null);

  // local writable view-state, seeded from input and updated after each mutation
  readonly current = linkedSignal(() => this.procedure());

  // dialog refs (order matches template: install=0, uninstall=1)
  private readonly dialogs = viewChildren(HlmAlertDialog);

  // state — used by tests and template to track dialog open state
  readonly loading = signal(false);
  readonly showInstallConfirm = signal(false);
  readonly showUninstallConfirm = signal(false);

  // ── helpers ──────────────────────────────────────────────────────────────

  private dialog(index: DialogIndex): HlmAlertDialog | undefined {
    return this.dialogs()[index];
  }

  /**
   * Re-fetches the procedure using the same expanded query the detail resolver uses.
   * parseGqlFields replaces the #FIELDS comment with the real field list, so the
   * response includes all columns (checkedAt, isUpdated, isExecuted, …), not just id.
   * Called after each successful mutation to update current() without re-navigating.
   */
  private async refresh(id: string): Promise<void> {
    const { queryObject, objectKey, fields } = PROCEDURE_DETAIL_CONFIG;
    const expandedQuery = parseGqlFields(queryObject, fields);
    const result = await lastValueFrom(
      this.apollo.query<Record<string, ToolsProcedure>>({
        query: expandedQuery,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    const proc = result.data?.[objectKey];
    if (proc) {
      this.current.set(proc);
    }
  }

  // ── isActive toggle ───────────────────────────────────────────────────────

  async toggleIsActive(value: boolean): Promise<void> {
    const proc = this.current();
    if (!proc) return;
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: updateByIdMutation,
          variables: { payload: { id: proc.id, isActive: value } },
        }),
      );
      await this.refresh(proc.id);
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }

  // ── request methods (open dialogs) ────────────────────────────────────────

  requestInstall(): void {
    this.showInstallConfirm.set(true);
    this.dialog(DialogIndex.Install)?.open();
  }

  requestUninstall(): void {
    this.showUninstallConfirm.set(true);
    this.dialog(DialogIndex.Uninstall)?.open();
  }

  // ── confirm methods (execute after user confirms) ─────────────────────────

  async confirmInstall(): Promise<void> {
    const proc = this.current();
    if (!proc) return;
    this.showInstallConfirm.set(false);
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: upScriptProcedureMutation,
          variables: { payload: { id: proc.id } },
        }),
      );
      await this.refresh(proc.id);
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }

  async confirmUninstall(): Promise<void> {
    const proc = this.current();
    if (!proc) return;
    this.showUninstallConfirm.set(false);
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: downScriptProcedureMutation,
          variables: { payload: { id: proc.id } },
        }),
      );
      await this.refresh(proc.id);
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }

  async runCheck(): Promise<void> {
    const proc = this.current();
    if (!proc) return;
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: checkScriptProcedureMutation,
          variables: { payload: { id: proc.id } },
        }),
      );
      await this.refresh(proc.id);
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }
}
// #endregion
