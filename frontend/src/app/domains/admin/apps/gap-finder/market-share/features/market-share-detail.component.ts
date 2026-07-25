/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { type DataTableColumnDef, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePercent } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type GapFinderCompany, type GapFinderMarketShare } from '@src/src/app/aurora.types';
import { getCompanyStandaloneColumns } from '../../company';
import { MARKET_SHARE_DETAIL_CONFIG } from '../data-access/market-share.detail-config';
import { MARKET_SHARE_LIST_CONFIG } from '../data-access/market-share.list-config';
import { MarketShareFormComponent } from './market-share-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    MarketShareFormComponent,
  ],
  providers: [provideIcons({ lucidePercent }), provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucidePercent"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('gap-finder.market-share.MarketShare') }}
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
            type="submit"
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
            hlmBtn
            size="sm"
            form="market-share-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('gap-finder.market-share.MarketShareDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('gap-finder.market-share.MarketShareDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-market-share-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [companyOptions]="companyOptions()"
              [companyColumns]="companyColumns"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class MarketShareDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<GapFinderMarketShare>({
    listConfig: MARKET_SHARE_LIST_CONFIG,
    detailConfig: MARKET_SHARE_DETAIL_CONFIG,
  });

  readonly companyOptions = signal<GapFinderCompany[]>([]);
  readonly companyColumns: DataTableColumnDef<GapFinderCompany>[] = getCompanyStandaloneColumns({
    translator: this.transloco,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.MarketShares', link: '/gap-finder/market-share' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: GapFinderMarketShare | null;
          companyOptions?: GapFinderCompany[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.companyOptions.set(data?.companyOptions ?? []);
  }

  async onSave(value: GapFinderMarketShare): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/gap-finder/market-share']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/gap-finder/market-share']);
  }
}
