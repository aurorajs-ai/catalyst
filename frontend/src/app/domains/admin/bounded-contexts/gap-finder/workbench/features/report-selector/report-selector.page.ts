/**
 * Recent-studies selector (spec `report-verdict-header`, "Recent-studies selector lists studies
 * newest-first"; design.md Decision 1). The honest minimum entry point for V3: V1/V2/V4 don't exist
 * yet, so there is no cross-navigation into a study — the analyst picks one from this list, which
 * pre-loads via `recentStudiesResolver` (`studyDate desc`, `company` relation included).
 */
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { listContainerClass, useBreadcrumbs, useGraphqlList, type DataTableData } from '@aurora';
import { provideTranslocoScope, TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { provideIcons } from '@ng-icons/core';
import { lucideFileChartColumn } from '@ng-icons/lucide';
import { GapFinderStudyVerdictEnum, type GapFinderStudy } from '@src/src/app/aurora.types';
import { STUDY_LIST_CONFIG } from '../../../study';
import { buildRecentStudiesQueryVariables } from '../../data-access/report.resolver';
import { DEFAULT_VERDICT_LABELS } from '../../ui/verdict-scale/verdict-scale.component';
import { WorkbenchPageHeader } from '../../ui/workbench-page-header/workbench-page-header.component';
import {
  WorkbenchPageShell,
  type WorkbenchState,
} from '../../ui/workbench-page-shell/workbench-page-shell.component';

@Component({
  selector: 'au-report-selector-page',
  imports: [TranslocoDirective, RouterLink, WorkbenchPageHeader, WorkbenchPageShell],
  providers: [provideIcons({ lucideFileChartColumn }), provideTranslocoScope('gap-finder')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'gap-finder'"
      [class]="containerClass"
    >
      <au-workbench-page-header
        [title]="t('gap-finder.report.SelectorTitle')"
        [subtitle]="t('gap-finder.report.SelectorSubtitle')"
        icon="lucideFileChartColumn"
      />

      <au-workbench-page-shell
        [state]="state()"
        [errorTitle]="t('gap-finder.workbench.ErrorTitle')"
        [errorMessage]="t('gap-finder.workbench.ErrorMessage')"
        [retryLabel]="t('gap-finder.workbench.Retry')"
        [emptyTitle]="t('gap-finder.report.SelectorEmptyTitle')"
        [emptyDescription]="t('gap-finder.report.SelectorEmptyDescription')"
        [emptyActionLabel]="t('gap-finder.workbench.Retry')"
        (retry)="retry()"
        (emptyAction)="retry()"
      >
        <ul class="divide-y rounded-lg border">
          @for (study of studies(); track study.id) {
            <li>
              <a
                class="hover:bg-muted/50 flex items-center justify-between gap-4 px-4 py-3 text-sm"
                [routerLink]="['/gap-finder/workbench/report', study.id]"
              >
                <span class="flex items-center gap-3">
                  <span class="font-mono font-semibold">{{ study.company?.ticker ?? '—' }}</span>
                  <span class="text-muted-foreground">{{ study.company?.name ?? '' }}</span>
                </span>
                <span class="flex items-center gap-4">
                  <span class="text-xs">{{ verdictLabel(study) }}</span>
                  <span class="text-muted-foreground font-mono text-xs">{{ studyDateLabel(study) }}</span>
                </span>
              </a>
            </li>
          }
        </ul>
      </au-workbench-page-shell>
    </div>
  `,
})
export default class ReportSelectorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly transloco = inject(TranslocoService);

  protected readonly containerClass = listContainerClass('standalone');

  private readonly breadcrumb = useBreadcrumbs([
    { translation: 'navigation.ValuationGapFinder' },
    { translation: 'navigation.Report' },
  ]);

  private readonly list = useGraphqlList<GapFinderStudy>(STUDY_LIST_CONFIG);

  protected readonly studies = signal<GapFinderStudy[]>(
    (this.route.snapshot.data['studies'] as DataTableData<GapFinderStudy> | undefined)?.rows ?? [],
  );
  private readonly hasFetchError = signal(false);

  readonly state = computed<WorkbenchState>(() => {
    if (this.list.loading()) return 'loading';
    if (this.hasFetchError()) return 'error';
    if (this.studies().length === 0) return 'empty';
    return 'normal';
  });

  // Translated per-verdict map — mirrors `report.page.ts`'s `verdictLabels()` so an EN user sees
  // English here too instead of the hardcoded Spanish `DEFAULT_VERDICT_LABELS` (reuses the SAME
  // `gap-finder.report.Verdict*` keys the report page already declares in es/en).
  private readonly verdictLabels = computed<Record<GapFinderStudyVerdictEnum, string>>(() => ({
    [GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED]: this.tr('VerdictHighlyOvervalued', DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.HIGHLY_OVERVALUED]),
    [GapFinderStudyVerdictEnum.OVERVALUED]: this.tr('VerdictOvervalued', DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.OVERVALUED]),
    [GapFinderStudyVerdictEnum.FAIRLY_VALUED]: this.tr('VerdictFairlyValued', DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.FAIRLY_VALUED]),
    [GapFinderStudyVerdictEnum.UNDERVALUED]: this.tr('VerdictUndervalued', DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.UNDERVALUED]),
    [GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED]: this.tr('VerdictHighlyUndervalued', DEFAULT_VERDICT_LABELS[GapFinderStudyVerdictEnum.HIGHLY_UNDERVALUED]),
  }));

  private tr(key: string, fallback: string): string {
    const translated = this.transloco.translate(`gap-finder.report.${key}`);
    // Transloco echoes the key back when a translation is missing — fall back to the Spanish
    // default rather than showing a raw key.
    return translated === `gap-finder.report.${key}` ? fallback : translated;
  }

  protected verdictLabel(study: GapFinderStudy): string {
    return this.verdictLabels()[study.verdict];
  }

  protected studyDateLabel(study: GapFinderStudy): string {
    return new Date(study.studyDate).toLocaleDateString('es-ES');
  }

  retry(): void {
    this.hasFetchError.set(false);
    this.list.paginate(buildRecentStudiesQueryVariables()).subscribe({
      next: (data) => this.studies.set(data.rows),
      error: () => this.hasFetchError.set(true),
    });
  }
}
