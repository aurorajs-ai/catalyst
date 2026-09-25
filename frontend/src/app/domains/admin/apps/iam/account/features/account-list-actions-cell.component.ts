/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import { Component, computed, inject, input } from '@angular/core';
import { CurrentAccountService, TokenStore } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideMoreHorizontal,
  lucidePencil,
  lucideTrash2,
  lucideVenetianMask,
} from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { type IamAccount } from '@src/src/app/aurora.types';
import { injectFlexRenderContext, type CellContext } from '@tanstack/angular-table';
import { canShowImpersonateAction } from '../data-access/account.derive';

@Component({
  selector: 'au-account-list-actions-cell',
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmDropdownMenuImports],
  providers: [
    provideIcons({ lucideMoreHorizontal, lucidePencil, lucideTrash2, lucideVenetianMask }),
    provideTranslocoScope('iam'),
  ],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      @if (hasVisibleActions()) {
        <div class="flex">
          <button
            class="h-6 w-6 p-0.5"
            [hlmDropdownMenuTrigger]="menu"
            align="start"
            hlmBtn
            variant="ghost"
          >
            <ng-icon name="lucideMoreHorizontal" />
            <span class="sr-only">{{ t('OpenMenu') }}</span>
          </button>
          <ng-template #menu>
            <hlm-dropdown-menu class="w-40">
              @if (!isManaged()) {
                <button
                  hlmDropdownMenuItem
                  (click)="onEdit()"
                >
                  <ng-icon
                    name="lucidePencil"
                    class="mr-2"
                  />
                  {{ t('Edit') }}
                </button>
              }
              @if (canImpersonate()) {
                <button
                  hlmDropdownMenuItem
                  (click)="onImpersonate()"
                >
                  <ng-icon
                    name="lucideVenetianMask"
                    class="mr-2"
                  />
                  {{ t('iam.account.Impersonate') }}
                </button>
              }
              @if (!isManaged()) {
                <button
                  class="text-destructive"
                  hlmDropdownMenuItem
                  (click)="onDelete()"
                >
                  <ng-icon
                    name="lucideTrash2"
                    class="mr-2"
                  />
                  {{ t('Delete') }}
                </button>
              }
            </hlm-dropdown-menu>
          </ng-template>
        </div>
      }
    </ng-container>
  `,
})
export class AccountListActionsCell {
  // injections
  private readonly context = injectFlexRenderContext<CellContext<IamAccount, unknown>>();
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly tokenStore = inject(TokenStore);

  // inputs
  readonly onRequestEdit = input.required<(account: IamAccount) => void>();
  readonly onRequestDelete = input.required<(account: IamAccount) => void>();
  readonly onRequestImpersonate = input.required<(account: IamAccount) => void>();

  // A non-null managedBy means another module owns this row (design D7): Edit/Delete hidden.
  protected readonly isManaged = computed(() => this.context.row.original.managedBy != null);

  // Permission-gated, hidden while impersonating, hidden on the operator's own row (design D8).
  // Independent of `isManaged` — Impersonate keeps its own gating regardless of managed status.
  protected readonly canImpersonate = computed(() =>
    canShowImpersonateAction(this.context.row.original.email, {
      hasImpersonatePermission: this.currentAccount.hasPermission('oAuth.credential.impersonalize'),
      isImpersonating: this.tokenStore.isImpersonating(),
      currentEmail: this.currentAccount.email(),
    }),
  );

  // The trigger itself is hidden once no action remains behind it.
  protected readonly hasVisibleActions = computed(() => !this.isManaged() || this.canImpersonate());

  onEdit() {
    this.onRequestEdit()(this.context.row.original);
  }

  onDelete() {
    this.onRequestDelete()(this.context.row.original);
  }

  onImpersonate() {
    this.onRequestImpersonate()(this.context.row.original);
  }
}
