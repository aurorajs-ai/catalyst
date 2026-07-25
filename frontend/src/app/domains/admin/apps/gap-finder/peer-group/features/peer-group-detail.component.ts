/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/peer-group.aurora.yaml
 */
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { type DataTableColumnDef, useAggregateShell, useBreadcrumbs } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideNetwork } from '@ng-icons/lucide';
import { toast } from '@spartan-ng/brain/sonner';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSpinnerImports } from '@spartan-ng/helm/spinner';
import { type GapFinderCompany, type GapFinderPeerGroup } from '@src/src/app/aurora.types';
import { getCompanyStandaloneColumns } from '../../company';
import { PEER_GROUP_DETAIL_CONFIG } from '../data-access/peer-group.detail-config';
import { PEER_GROUP_LIST_CONFIG } from '../data-access/peer-group.list-config';
import { PeerGroupFormComponent } from './peer-group-form.component';

@Component({
  imports: [
    TranslocoDirective,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
    HlmSpinnerImports,
    PeerGroupFormComponent,
  ],
  providers: [provideIcons({ lucideNetwork }), provideTranslocoScope('gap-finder')],
  template: `
    <ng-container *transloco="let t; scope: 'gap-finder'">
      <div class="space-y-3 px-6 pt-2 pb-6">
        <!-- Header -->
        <div class="mb-2 flex items-center justify-between">
          <h1 class="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <ng-icon
              name="lucideNetwork"
              class="text-[1em]"
            />
            {{ mode() === 'new' ? t('Create') : t('Edit') }}
            {{ t('gap-finder.peer-group.PeerGroup') }}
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
            form="peer-group-form"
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
            <h3 hlmCardTitle>{{ t('gap-finder.peer-group.PeerGroupDetails') }}</h3>
            <p hlmCardDescription>{{ t('gap-finder.peer-group.PeerGroupDetailsDescription') }}</p>
          </div>
          <div hlmCardContent>
            <au-peer-group-form
              #form
              [initial]="shell.initial()"
              [mode]="mode()"
              [companyOptions]="companyOptions()"
              [companyColumns]="companyColumns"
              [peerCompanyOptions]="peerCompanyOptions()"
              [peerCompanyColumns]="peerCompanyColumns"
              (save)="onSave($event)"
              (cancel)="onCancel()"
            />
          </div>
        </section>
      </div>
    </ng-container>
  `,
})
export default class PeerGroupDetailComponent {
  // injections
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // signals
  readonly mode = signal<'new' | 'edit'>(this.route.snapshot.data['mode']);

  readonly shell = useAggregateShell<GapFinderPeerGroup>({
    listConfig: PEER_GROUP_LIST_CONFIG,
    detailConfig: PEER_GROUP_DETAIL_CONFIG,
  });

  readonly companyOptions = signal<GapFinderCompany[]>([]);
  readonly companyColumns: DataTableColumnDef<GapFinderCompany>[] = getCompanyStandaloneColumns({
    translator: this.transloco,
  });
  readonly peerCompanyOptions = signal<GapFinderCompany[]>([]);
  readonly peerCompanyColumns: DataTableColumnDef<GapFinderCompany>[] = getCompanyStandaloneColumns(
    { translator: this.transloco },
  );

  // breadcrumb
  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.PeerGroups', link: '/gap-finder/peer-group' },
    { translation: this.mode() === 'new' ? 'Create' : 'Edit' },
  ]);

  constructor() {
    const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as
      | {
          item?: GapFinderPeerGroup | null;
          companyOptions?: GapFinderCompany[];
          peerCompanyOptions?: GapFinderCompany[];
        }
      | null
      | undefined;
    if (data?.item) {
      this.shell.setInitial(data.item);
    }
    this.companyOptions.set(data?.companyOptions ?? []);
    this.peerCompanyOptions.set(data?.peerCompanyOptions ?? []);
  }

  async onSave(value: GapFinderPeerGroup): Promise<void> {
    try {
      await this.shell.save(value, this.mode());
      const verb = this.mode() === 'new' ? 'Created.M' : 'Saved.M';
      toast.success(
        `${this.transloco.translate(verb)} ${this.transloco.translate('Successfully')}`,
      );
      this.router.navigate(['/gap-finder/peer-group']);
    } catch {
      // error displayed by GRAPHQL_ERROR_HANDLER
    }
  }

  onCancel(): void {
    this.router.navigate(['/gap-finder/peer-group']);
  }
}
