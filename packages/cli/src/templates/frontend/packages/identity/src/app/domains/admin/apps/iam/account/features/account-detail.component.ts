/**
 * Account detail page — combined account+user form.
 * Overrides the codegen scaffold (excludedFiles in blueprint/iam/account.module.yaml).
 * Form card is intentionally full-width (no max-w) — the 2-column form is wider
 * than the other detail pages; this is a deliberate divergence from the
 * `max-w-*` pattern used by role/bounded-context detail.
 * See `openspec/specs/iam-account-form/spec.md` for the behavioral contract.
 */
import { Component, computed, inject, signal, type Signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { type Breadcrumb, useAggregateShell, useAsyncSearchList, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLock, lucideUserCog2 } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type CoreLang,
  type IamAccount,
  type IamRole,
  type IamTag,
  type IamTenant,
  type OAuthClient,
} from '@src/src/app/aurora.types';
import { TENANT_LIST_CONFIG } from '../../tenant';
import { ACCOUNT_DETAIL_CONFIG } from '../data-access/account.detail-config';
import { ACCOUNT_LIST_CONFIG } from '../data-access/account.list-config';
import { type AccountResolverData } from '../data-access/account.resolvers';
import { AccountFormComponent } from './account-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmAlertImports,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    AccountFormComponent,
  ],
  providers: [provideIcons({ lucideLock, lucideUserCog2 }), provideTranslocoScope('iam')],
  template: `
    <ng-container *transloco="let t; scope: 'iam'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="iam.account.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideUserCog2"
              class="text-[1em]"
            />
            {{ isManaged() ? t('View') : mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('iam.account.Account') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onCancel()"
          >
            {{ isManaged() ? t('Back') : t('Cancel') }}
          </button>
          @if (!isManaged()) {
            <button
              type="submit"
              [disabled]="
                form.signalForm().invalid() ||
                form.signalForm().pending() ||
                !form.signalForm().dirty() ||
                shell.loading()
              "
              data-tour="iam.account.save"
              hlmBtn
              size="sm"
              form="account-form"
            >
              @if (shell.loading()) {
                <hlm-spinner class="text-sm" />
              }
              {{ mode() === 'new' ? t('Create') : t('Save') }}
            </button>
          }
        </div>

        <!-- A managed record is governed by another module: IAM shows it read-only, no Save. -->
        @if (isManaged()) {
          <div hlmAlert>
            <ng-icon
              name="lucideLock"
              class="text-[1em]"
            />
            <h5 hlmAlertTitle>{{ t('iam.account.ManagedNoticeTitle') }}</h5>
            <p hlmAlertDescription>
              {{
                t('iam.account.ManagedNoticeDescription', { managedBy: shell.initial()?.managedBy })
              }}
            </p>
          </div>
        }

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('iam.account.AccountDetails') }}</h3>
            <p hlmCardDescription>{{ t('iam.account.AccountDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-account-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [locked]="isManaged()"
              [tenantSeed]="tenantSeed"
              [tenantOptions]="tenant.options()"
              [tenantLoading]="tenant.loading()"
              [roleOptions]="roleOptions()"
              [tagOptions]="tagOptions()"
              [clientOptions]="clientOptions()"
              [langOptions]="langOptions()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
              (tenantSearch)="tenant.onSearch($event)"
              (tenantLoadMore)="tenant.onLoadMore()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class AccountDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<IamAccount>({
    listConfig: ACCOUNT_LIST_CONFIG,
    detailConfig: ACCOUNT_DETAIL_CONFIG,
  });

  private readonly resolved = (this.route.snapshot.data['item'] ??
    this.route.snapshot.data['init']) as AccountResolverData | null | undefined;

  // Server-side search + paging for the tenant selector (4000+ tenants cannot be preloaded).
  protected readonly tenant = useAsyncSearchList<IamTenant>({
    listConfig: TENANT_LIST_CONFIG,
    // The picker matches a tenant by its own name/code; the list screen's searchable columns
    // also match the parent and the accounts.
    searchColumns: ['name', 'code'],
    initial: this.resolved?.tenantOptions ?? [],
  });
  readonly tenantSeed: IamTenant[] = this.resolved?.tenantOptions ?? [];
  readonly roleOptions = signal<IamRole[]>([]);
  readonly tagOptions = signal<IamTag[]>([]);
  readonly clientOptions = signal<OAuthClient[]>([]);
  readonly langOptions = signal<CoreLang[]>([]);

  // A non-null `managedBy` means another module owns this record (design D7):
  // IAM shows it read-only, no Save action.
  readonly isManaged = computed(() => this.shell.initial()?.managedBy != null);

  // breadcrumb — built in the constructor (not a field initializer) because it
  // must reflect `isManaged()`, which only settles once `shell.setInitial()` below
  // runs; `useBreadcrumbs` itself is a one-shot setter (see its JSDoc), not reactive.
  private readonly breadcrumb: Signal<Breadcrumb[]>;

  constructor() {
    // Routes resolve different keys: `new` → `init`, `edit/:id` → `item`
    // (both carry the option lists; only edit carries `item`). Read whichever
    // the active route populated. Shape: AccountResolverData (see resolvers).
    const resolved = this.resolved;
    if (resolved?.item) {
      this.shell.setInitial(resolved.item);
    }
    this.roleOptions.set(resolved?.roleOptions ?? []);
    this.tagOptions.set(resolved?.tagOptions ?? []);
    this.clientOptions.set(resolved?.clientOptions ?? []);
    this.langOptions.set(resolved?.langOptions ?? []);

    this.breadcrumb = useBreadcrumbs([
      { translation: 'navigation.Accounts', link: '/iam/account' },
      { translation: this.isManaged() ? 'View' : this.mode() === 'new' ? 'Create' : 'Edit' },
    ]);
  }

  async onSave(value: IamAccount): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.F' : 'Saved.F';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/iam/account']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/iam/account']);
  }
}
