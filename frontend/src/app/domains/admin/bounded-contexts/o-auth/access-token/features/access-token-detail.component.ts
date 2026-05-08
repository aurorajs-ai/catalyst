/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideHash } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type OAuthAccessToken } from '@src/src/app/aurora.types';
import { ACCESS_TOKEN_DETAIL_CONFIG } from '../data-access/access-token.detail-config';
import { ACCESS_TOKEN_LIST_CONFIG } from '../data-access/access-token.list-config';
import { AccessTokenFormComponent } from './access-token-form.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    AccessTokenFormComponent,
  ],
  providers: [provideIcons({ lucideHash }), provideTranslocoScope('o-auth')],
  template: `
    <ng-container *transloco="let t; scope: 'o-auth'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideHash"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('o-auth.access-token.AccessToken') }}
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
            {{ t('Cancel') }}
          </button>
          <button
            [disabled]="form.signalForm.invalid || form.signalForm.pristine || shell.loading()"
            hlmBtn
            size="sm"
            (click)="form.submit()"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-3xl"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('o-auth.access-token.AccessTokenDetails') }}</h3>
            <p hlmCardDescription>{{ t('o-auth.access-token.AccessTokenDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-access-token-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class AccessTokenDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<OAuthAccessToken>({
    listConfig: ACCESS_TOKEN_LIST_CONFIG,
    detailConfig: ACCESS_TOKEN_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.AccessTokens', link: '/o-auth/access-token' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as OAuthAccessToken | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: OAuthAccessToken): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/o-auth/access-token']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/o-auth/access-token']);
  }
}
