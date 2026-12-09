/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDatabaseBackup } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type ToolsProcedure } from '@src/src/app/aurora.types';
import { PROCEDURE_DETAIL_CONFIG } from '../data-access/procedure.detail-config';
import { PROCEDURE_LIST_CONFIG } from '../data-access/procedure.list-config';
import ProcedureViewComponent from './procedure-view.component';

// #region AI customizations
@Component({
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmCardImports, ProcedureViewComponent],
  providers: [provideIcons({ lucideDatabaseBackup }), provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideDatabaseBackup"
              class="text-[1em]"
            />
            {{ t('tools.procedure.Procedure') }}
          </h1>
        </div>

        <!-- Toolbar -->
        <div class="flex items-center justify-end gap-2">
          <button
            hlmBtn
            variant="outline"
            size="sm"
            (click)="onBack()"
          >
            {{ t('Back') }}
          </button>
        </div>

        <!-- View card -->
        <section hlmCard>
          <div hlmCardHeader>
            <h3 hlmCardTitle>{{ t('tools.procedure.ProcedureDetails') }}</h3>
            <p hlmCardDescription>{{ t('tools.procedure.ProcedureDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-procedure-view [procedure]="shell.initial()" />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class ProcedureDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly shell = useAggregateShell<ToolsProcedure>({
    listConfig: PROCEDURE_LIST_CONFIG,
    detailConfig: PROCEDURE_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Procedures', link: '/tools/procedure' },
    { translation: 'View' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsProcedure | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  onBack(): void {
    this.router.navigate(['/tools/procedure']);
  }
}
// #endregion
