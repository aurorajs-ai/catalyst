// #region AI customizations
import { Component, inject, input, linkedSignal, signal, viewChildren } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCheckCircle,
  lucideCircleSlash,
  lucideDatabaseZap,
  lucidePlay,
  lucideTrash2,
  lucideUpload,
} from '@ng-icons/lucide';
import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { parseGqlFields } from '@src/src/@aurora/modules/graphql/parse-gql-fields';
import { type ToolsMigration } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { lastValueFrom } from 'rxjs';
import { MIGRATION_DETAIL_CONFIG } from '../data-access/migration.detail-config';
import {
  downScriptMigrationMutation,
  updateByIdMutation,
  upScriptMigrationMutation,
} from '../data-access/migration.graphql';

/**
 * Enum to index the two dialogs returned by viewChildren(HlmAlertDialog).
 * Order must match the template declaration order.
 */
const enum DialogIndex {
  Install = 0,
  Uninstall = 1,
}

@Component({
  selector: 'au-migration-view',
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
      lucideDatabaseZap,
      lucideUpload,
      lucideTrash2,
      lucideCheckCircle,
      lucidePlay,
      lucideCircleSlash,
    }),
    provideTranslocoScope('tools'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      @if (current(); as mig) {
        <div class="space-y-6">
          <!-- Status badges + isActive toggle row -->
          <div class="flex flex-wrap items-center gap-3">
            <!-- isActive toggle (editable) -->
            <label class="flex items-center gap-2 text-sm font-medium">
              <hlm-switch
                [checked]="mig.isActive"
                [disabled]="loading()"
                (checkedChange)="toggleIsActive($event)"
              />
              {{ t('tools.migration.IsActive') }}
            </label>

            <!-- isExecuted badge (read-only) -->
            <span
              [variant]="mig.isExecuted ? 'default' : 'outline'"
              hlmBadge
            >
              <ng-icon
                name="lucidePlay"
                class="mr-1 size-3"
              />
              {{
                t('tools.migration.IsExecuted') +
                  ': ' +
                  (mig.isExecuted
                    ? t('tools.migration.badges.Yes')
                    : t('tools.migration.badges.No'))
              }}
            </span>
          </div>

          <!-- Metadata row -->
          <div class="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
            <div>
              <p class="text-muted-foreground font-medium">
                {{ t('tools.migration.ExecutionOrder') }}
              </p>
              <p>{{ mig.executionOrder ?? '—' }}</p>
            </div>
            <div>
              <p class="text-muted-foreground font-medium">{{ t('tools.migration.ExecutedAt') }}</p>
              <p>{{ mig.executedAt ?? '—' }}</p>
            </div>
          </div>

          <!-- Action buttons -->
          <div class="flex flex-wrap gap-2">
            <button
              [disabled]="loading()"
              hlmBtn
              size="sm"
              variant="outline"
              (click)="requestInstall()"
            >
              <ng-icon
                name="lucideUpload"
                class="mr-1"
              />
              {{ t('tools.migration.actions.Install') }}
            </button>
            <button
              [disabled]="loading()"
              hlmBtn
              size="sm"
              variant="outline"
              (click)="requestUninstall()"
            >
              <ng-icon
                name="lucideTrash2"
                class="mr-1"
              />
              {{ t('tools.migration.actions.Uninstall') }}
            </button>
          </div>

          <!-- upScript read-only viewer -->
          <div>
            <p class="text-muted-foreground mb-1 text-sm font-medium">
              {{ t('tools.migration.UpScript') }}
            </p>
            <pre
              aria-readonly="true"
              aria-label="up script"
              class="bg-muted overflow-auto rounded-md p-4 text-xs"
              >{{ mig.upScript ?? '' }}</pre
            >
          </div>

          <!-- downScript read-only viewer -->
          <div>
            <p class="text-muted-foreground mb-1 text-sm font-medium">
              {{ t('tools.migration.DownScript') }}
            </p>
            <pre
              aria-readonly="true"
              aria-label="down script"
              class="bg-muted overflow-auto rounded-md p-4 text-xs"
              >{{ mig.downScript ?? '' }}</pre
            >
          </div>
        </div>

        <!-- Install confirmation dialog (index 0) -->
        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>{{ t('tools.migration.dialogs.ConfirmInstall') }}</h2>
              <p hlmAlertDialogDescription>
                {{ t('tools.migration.dialogs.ConfirmInstallDescription', { name: mig.name }) }}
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
                {{ t('tools.migration.actions.Install') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>

        <!-- Uninstall confirmation dialog (index 1) -->
        <hlm-alert-dialog>
          <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
            <hlm-alert-dialog-header>
              <h2 hlmAlertDialogTitle>{{ t('tools.migration.dialogs.ConfirmUninstall') }}</h2>
              <p hlmAlertDialogDescription>
                {{ t('tools.migration.dialogs.ConfirmUninstallDescription', { name: mig.name }) }}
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
                {{ t('tools.migration.actions.Uninstall') }}
              </button>
            </hlm-alert-dialog-footer>
          </hlm-alert-dialog-content>
        </hlm-alert-dialog>
      }
    </ng-container>
  `,
})
export default class MigrationViewComponent {
  // injections
  private readonly apollo = inject(Apollo);

  // inputs
  readonly migration = input<ToolsMigration | null>(null);

  // local writable view-state, seeded from input and updated after each mutation
  readonly current = linkedSignal(() => this.migration());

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
   * Re-fetches the migration using the same expanded query the detail resolver uses.
   * parseGqlFields replaces the #FIELDS comment with the real field list.
   * Called after each successful mutation to update current() without re-navigating.
   */
  private async refresh(id: string): Promise<void> {
    const { queryObject, objectKey, fields } = MIGRATION_DETAIL_CONFIG;
    const expandedQuery = parseGqlFields(queryObject, fields);
    const result = await lastValueFrom(
      this.apollo.query<Record<string, ToolsMigration>>({
        query: expandedQuery,
        variables: { id },
        fetchPolicy: 'network-only',
      }),
    );
    const mig = result.data?.[objectKey];
    if (mig) {
      this.current.set(mig);
    }
  }

  // ── isActive toggle ───────────────────────────────────────────────────────

  async toggleIsActive(value: boolean): Promise<void> {
    const mig = this.current();
    if (!mig) return;
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: updateByIdMutation,
          variables: { payload: { id: mig.id, isActive: value } },
        }),
      );
      await this.refresh(mig.id);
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
    const mig = this.current();
    if (!mig) return;
    this.showInstallConfirm.set(false);
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: upScriptMigrationMutation,
          variables: { payload: { id: mig.id } },
        }),
      );
      await this.refresh(mig.id);
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }

  async confirmUninstall(): Promise<void> {
    const mig = this.current();
    if (!mig) return;
    this.showUninstallConfirm.set(false);
    this.loading.set(true);
    try {
      await lastValueFrom(
        this.apollo.mutate({
          mutation: downScriptMigrationMutation,
          variables: { payload: { id: mig.id } },
        }),
      );
      await this.refresh(mig.id);
    } catch {
      // error surfaced by GRAPHQL_ERROR_HANDLER toast pipeline
    } finally {
      this.loading.set(false);
    }
  }
}
// #endregion
