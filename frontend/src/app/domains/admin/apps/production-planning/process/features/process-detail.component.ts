/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning/process.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideZap } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type ProductionPlanningProcess } from '@src/src/app/aurora.types';
import { PROCESS_DETAIL_CONFIG } from '../data-access/process.detail-config';
import { PROCESS_LIST_CONFIG } from '../data-access/process.list-config';
import { ProcessFormComponent } from './process-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    ProcessFormComponent,
  ],
  providers: [provideIcons({ lucideZap }), provideTranslocoScope('production-planning')],
  template: `
    <ng-container *transloco="let t; scope: 'production-planning'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideZap"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('production-planning.process.Process') }}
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
            [disabled]="
              form.signalForm().invalid() || !form.signalForm().dirty() || shell.loading()
            "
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
          class="max-w-lg"
          hlmCard
        >
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('production-planning.process.ProcessDetails') }}</h3>
            <p hlmCardDescription>
              {{ t('production-planning.process.ProcessDetailsDescription') }}
            </p>
          </div>
          <div hlmCardContent>
            <au-process-form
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
export default class ProcessDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ProductionPlanningProcess>({
    listConfig: PROCESS_LIST_CONFIG,
    detailConfig: PROCESS_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Processes', link: '/production-planning/process' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ProductionPlanningProcess | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ProductionPlanningProcess): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/production-planning/process']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/production-planning/process']);
  }
}
