/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { type DataTableColumnDef, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideReceipt } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type GapFinderAiUsage, type GapFinderStudyRun } from '@src/src/app/aurora.types';
import { getStudyRunStandaloneColumns } from '../../study-run';
import { AI_USAGE_DETAIL_CONFIG } from '../data-access/ai-usage.detail-config';
import { AI_USAGE_LIST_CONFIG } from '../data-access/ai-usage.list-config';
import { AiUsageFormComponent } from './ai-usage-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    AiUsageFormComponent,
  ],
  providers: [provideIcons({ lucideReceipt }), provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideReceipt"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('gap-finder.ai-usage.AiUsage') }}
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
            form="ai-usage-form"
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
            <h3 hlmCardTitle>{{ t('gap-finder.ai-usage.AiUsageDetails') }}</h3>
            <p hlmCardDescription>{{ t('gap-finder.ai-usage.AiUsageDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-ai-usage-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [studyRunOptions]="studyRunOptions()"
              [studyRunColumns]="studyRunColumns"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class AiUsageDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<GapFinderAiUsage>({
    listConfig: AI_USAGE_LIST_CONFIG,
    detailConfig: AI_USAGE_DETAIL_CONFIG,
  });

  readonly studyRunOptions = signal<GapFinderStudyRun[]>([]);
  readonly studyRunColumns: DataTableColumnDef<GapFinderStudyRun>[] = getStudyRunStandaloneColumns({
    translator: this.transloco,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.AiUsages', link: '/gap-finder/ai-usage' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: GapFinderAiUsage | null;
          studyRunOptions?: GapFinderStudyRun[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.studyRunOptions.set(data?.studyRunOptions ?? []);
  }

  async onSave(value: GapFinderAiUsage): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/gap-finder/ai-usage']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/gap-finder/ai-usage']);
  }
}
