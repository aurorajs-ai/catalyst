/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTableProperties } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type ToolsTableView } from '@src/src/app/aurora.types';
import { TABLE_VIEW_DETAIL_CONFIG } from '../data-access/table-view.detail-config';
import { TABLE_VIEW_LIST_CONFIG } from '../data-access/table-view.list-config';
import { TableViewFormComponent } from './table-view-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    TableViewFormComponent,
  ],
  providers: [provideIcons({ lucideTableProperties }), provideTranslocoScope('tools')],
  template: `
    <ng-container *transloco="let t; scope: 'tools'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div
          class="mb-2 flex items-center justify-between"
          data-tour="tools.table-view.header"
        >
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideTableProperties"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }} {{ t('tools.table-view.TableView') }}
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
            data-tour="tools.table-view.save"
            hlmBtn
            size="sm"
            form="table-view-form"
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
            <h3 hlmCardTitle>{{ t('tools.table-view.TableViewDetails') }}</h3>
            <p hlmCardDescription>{{ t('tools.table-view.TableViewDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-table-view-form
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
export default class TableViewDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<ToolsTableView>({
    listConfig: TABLE_VIEW_LIST_CONFIG,
    detailConfig: TABLE_VIEW_DETAIL_CONFIG,
  });

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.TableViews', link: '/tools/table-view' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const item = this.route.snapshot.data['item'] as ToolsTableView | null | undefined;
    if (item) {
      this.shell.setInitial(item);
    }
  }

  async onSave(value: ToolsTableView): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/tools/table-view']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/tools/table-view']);
  }
}
