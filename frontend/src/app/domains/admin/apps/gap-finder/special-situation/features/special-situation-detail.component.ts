/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/special-situation.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { type DataTableColumnDef, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type GapFinderCompany, type GapFinderSpecialSituation } from '@src/src/app/aurora.types';
import { getCompanyStandaloneColumns } from '../../company';
import { SPECIAL_SITUATION_DETAIL_CONFIG } from '../data-access/special-situation.detail-config';
import { SPECIAL_SITUATION_LIST_CONFIG } from '../data-access/special-situation.list-config';
import { SpecialSituationFormComponent } from './special-situation-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    SpecialSituationFormComponent,
  ],
  providers: [provideIcons({ lucideTriangleAlert }), provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideTriangleAlert"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('gap-finder.special-situation.SpecialSituation') }}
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
            form="special-situation-form"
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
            <h3 hlmCardTitle>{{ t('gap-finder.special-situation.SpecialSituationDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('gap-finder.special-situation.SpecialSituationDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-special-situation-form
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
export default class SpecialSituationDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<GapFinderSpecialSituation>({
    listConfig: SPECIAL_SITUATION_LIST_CONFIG,
    detailConfig: SPECIAL_SITUATION_DETAIL_CONFIG,
  });

  readonly companyOptions = signal<GapFinderCompany[]>([]);
  readonly companyColumns: DataTableColumnDef<GapFinderCompany>[] = getCompanyStandaloneColumns({
    translator: this.transloco,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.SpecialSituations', link: '/gap-finder/special-situation' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: GapFinderSpecialSituation | null;
          companyOptions?: GapFinderCompany[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.companyOptions.set(data?.companyOptions ?? []);
  }

  async onSave(value: GapFinderSpecialSituation): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/gap-finder/special-situation']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/gap-finder/special-situation']);
  }
}
