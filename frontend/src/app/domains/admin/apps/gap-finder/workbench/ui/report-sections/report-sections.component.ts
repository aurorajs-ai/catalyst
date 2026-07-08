/**
 * `ReportSections` — list of the 13-section narrative report
 * (`gap-finder/plantilla-informe-estudio.md` §0-12), one row per section with a word count and an
 * expand chevron (V3 report layout, design_handoff_valuation_gap_finder/README.md §V3, "lista de
 * secciones del informe … con contador de palabras").
 *
 * `sections` comes from `parseReportSections(fullReport.narrative_md)`, which returns `[]` while
 * the narrative layer does not exist yet (no AI layer) — this component then renders a first-class
 * "sin dato" empty state instead of a fake section list. When sections land, the SAME template
 * renders title + word count + an expandable body — no structural change needed. The body is
 * rendered as preformatted text (`whitespace-pre-wrap`), not full markdown: the bespoke narrative
 * renderer is deferred (`ReportEngineModule` renders SQL cube tables, not this JSONB field).
 */
import { Component, input, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight } from '@ng-icons/lucide';
import type { ReportSectionView } from '../../data-access/report.types';

@Component({
  selector: 'au-report-sections',
  imports: [NgIcon],
  providers: [provideIcons({ lucideChevronRight })],
  host: { class: 'block' },
  template: `
    @if (sections().length === 0) {
      <div class="text-muted-foreground rounded-md border border-dashed p-6 text-center text-sm">
        <p class="font-medium">{{ emptyTitle() }}</p>
        <p class="mt-1 text-xs">{{ emptyMessage() }}</p>
      </div>
    } @else {
      <ul class="divide-border divide-y">
        @for (section of sections(); track $index; let i = $index) {
          <li>
            <button
              type="button"
              class="hover:bg-muted flex w-full items-center justify-between gap-2 rounded-md py-2 text-left"
              (click)="toggle(i)"
              [attr.aria-expanded]="isOpen(i)"
              [attr.aria-controls]="sectionBodyId(i)"
            >
              <span class="text-sm font-medium">
                {{ section.title }} · {{ section.wordCount }} {{ wordsLabel() }}
              </span>
              <ng-icon
                name="lucideChevronRight"
                class="text-muted-foreground shrink-0 transition-transform"
                [class.rotate-90]="isOpen(i)"
                aria-hidden="true"
              />
            </button>
            <p
              [id]="sectionBodyId(i)"
              class="text-muted-foreground pb-3 text-xs whitespace-pre-wrap"
              [class.hidden]="!isOpen(i)"
            >{{ section.body }}</p>
          </li>
        }
      </ul>
      <p class="text-muted-foreground mt-3 text-[11px]">{{ subtitle() }}</p>
    }
  `,
})
export class ReportSections {
  readonly sections = input<ReportSectionView[]>([]);

  readonly emptyTitle = input('Informe narrativo no disponible');
  readonly emptyMessage = input(
    'El informe narrativo aún no está disponible para este estudio (la capa de IA que lo redacta no está construida).',
  );
  readonly wordsLabel = input('palabras');
  readonly subtitle = input(
    'El informe completo se renderiza con un motor propio sobre `full_report.narrative_md` (pendiente de construir).',
  );

  private readonly openIndices = signal<ReadonlySet<number>>(new Set());

  protected isOpen(index: number): boolean {
    return this.openIndices().has(index);
  }

  protected sectionBodyId(index: number): string {
    return `report-section-body-${index}`;
  }

  protected toggle(index: number): void {
    this.openIndices.update((current) => {
      const next = new Set(current);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }
}
