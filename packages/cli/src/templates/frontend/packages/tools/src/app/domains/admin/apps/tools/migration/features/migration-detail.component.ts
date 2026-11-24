/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/migration.module.yaml
 */
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDatabaseZap } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { type ToolsMigration } from '@src/src/app/aurora.types';
import { MIGRATION_DETAIL_CONFIG } from '../data-access/migration.detail-config';
import { MIGRATION_LIST_CONFIG } from '../data-access/migration.list-config';
import MigrationViewComponent from './migration-view.component';

// #region AI customizations
@Component({
  imports: [TranslocoDirective, NgIcon, HlmButtonImports, HlmCardImports, MigrationViewComponent],
  providers: [provideIcons({ lucideDatabaseZap }), provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideDatabaseZap"
              class="text-[1em]"
            />
            {{ t('tools.migration.Migration') }}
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
            <h3 hlmCardTitle>{{ t('tools.migration.MigrationDetails') }}</h3>
            <p hlmCardDescription>{{ t('tools.migration.MigrationDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-migration-view [migration]="shell.initial()" />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class MigrationDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly shell = useAggregateShell<ToolsMigration>({
    listConfig: MIGRATION_LIST_CONFIG,
    detailConfig: MIGRATION_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.Migrations', link: '/tools/migration' },
    { translation: 'View' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsMigration | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  onBack(): void {
    this.router.navigate(['/tools/migration']);
  }
}
// #endregion
