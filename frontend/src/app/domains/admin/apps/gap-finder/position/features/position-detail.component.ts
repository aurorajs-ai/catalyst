/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { type DataTableColumnDef, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBriefcase } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import {
  type GapFinderCompany,
  type GapFinderDecision,
  type GapFinderPosition,
} from '@src/src/app/aurora.types';
import { getCompanyStandaloneColumns } from '../../company';
import { getDecisionStandaloneColumns } from '../../decision';
import { PositionEventListComponent } from '../../position-event/features';
import { POSITION_DETAIL_CONFIG } from '../data-access/position.detail-config';
import { POSITION_LIST_CONFIG } from '../data-access/position.list-config';
import { PositionFormComponent } from './position-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    PositionFormComponent,
    PositionEventListComponent,
  ],
  providers: [provideIcons({ lucideBriefcase }), provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideBriefcase"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('gap-finder.position.Position') }}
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
            form="position-form"
          >
            @if (shell.loading()) {
              <hlm-spinner class="text-sm" />
            }
            {{ mode() === 'new' ? t('Create') : t('Save') }}
          </button>
        </div>

        <!-- Form card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('gap-finder.position.PositionDetails') }}</h3>
            <p hlmCardDescription>{{ t('gap-finder.position.PositionDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-position-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [companyOptions]="companyOptions()"
              [companyColumns]="companyColumns"
              [decisionOptions]="decisionOptions()"
              [decisionColumns]="decisionColumns"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>

        @if (mode() === 'edit') {
          <section
            class="mt-4"
            hlmCard
          >
            <div hlmCardHeader>
              <h3 hlmCardTitle>{{ t('gap-finder.position-event.Title') }}</h3>
            </div>
            <div hlmCardContent>
              <au-position-event-list
                [parentFilter]="{ field: 'positionId', value: parentId() ?? '' }"
                mode="embed"
                surface="card"
              />
            </div>
          </section>
        }
      </div>
    </ng-container>
  `,
})
export default class PositionDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);
  readonly parentId = signal<string | null>(this.route.snapshot.paramMap.get('id'));

  readonly shell = useAggregateShell<GapFinderPosition>({
    listConfig: POSITION_LIST_CONFIG,
    detailConfig: POSITION_DETAIL_CONFIG,
  });

  readonly companyOptions = signal<GapFinderCompany[]>([]);
  readonly companyColumns: DataTableColumnDef<GapFinderCompany>[] = getCompanyStandaloneColumns({
    translator: this.transloco,
  });
  readonly decisionOptions = signal<GapFinderDecision[]>([]);
  readonly decisionColumns: DataTableColumnDef<GapFinderDecision>[] = getDecisionStandaloneColumns({
    translator: this.transloco,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Positions', link: '/gap-finder/position' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: GapFinderPosition | null;
          companyOptions?: GapFinderCompany[];
          decisionOptions?: GapFinderDecision[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.companyOptions.set(data?.companyOptions ?? []);
    this.decisionOptions.set(data?.decisionOptions ?? []);
  }

  async onSave(value: GapFinderPosition): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/gap-finder/position']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/gap-finder/position']);
  }
}
