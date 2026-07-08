/**
 * `DeltaCard` — "Δ vs estudio anterior" (spec `report-verdict-header`, "Delta-vs-previous card
 * renders the engine's coarse attribution"; design.md Decision 3). Renders `deriveDeltaView`'s
 * output: a first-study empty state, an optional comparability warning, and the coarse
 * dominant-cause attribution — never a fabricated per-driver euro breakdown.
 */
import { Component, computed, input } from '@angular/core';
import { GapFinderStudyVerdictEnum } from '@src/src/app/aurora.types';
import { NullableValue } from '../nullable-value/nullable-value.component';
import { DEFAULT_VERDICT_LABELS } from '../verdict-scale/verdict-scale.component';
import { deriveDeltaView, type DeltaSign } from './delta.derive';
import type { StudyDeltaAttribution, StudyDeltaView } from '../../data-access/report.types';

const SIGN_TEXT_CLASS: Record<DeltaSign, string> = {
  positive: 'text-success',
  negative: 'text-destructive',
  neutral: 'text-muted-foreground',
};

export const DEFAULT_ATTRIBUTION_LABELS: Record<StudyDeltaAttribution, string> = {
  price: 'Movimiento de precio',
  fundamentals: 'Cambio en fundamentales',
  composition_changed: 'Cambio en el grupo de comparables',
};

@Component({
  selector: 'au-delta-card',
  imports: [NullableValue],
  host: { class: 'block' },
  template: `
    @switch (view().variant) {
      @case ('no-previous') {
        <p class="text-muted-foreground text-sm">{{ noPreviousMessage() }}</p>
      }
      @default {
        @if (view().variant === 'comparability-warning') {
          <p class="border-warning/30 bg-warning/10 text-warning mb-2 rounded-md border px-2 py-1 text-xs">
            {{ comparabilityWarning() }}
          </p>
        }
        <p class="text-sm font-medium">{{ attributionLabel() }}</p>
        <dl class="mt-2 grid grid-cols-2 gap-2 text-xs">
          <div>
            <dt class="text-muted-foreground">{{ deltaScoreLabel() }}</dt>
            <dd
              class="font-mono"
              [class]="SIGN_TEXT_CLASS[view().scoreSign]"
            >
              <au-nullable-value
                [value]="view().deltaScore"
                [digits]="1"
                [noDataLabel]="noDataLabel()"
              />
            </dd>
          </div>
          <div>
            <dt class="text-muted-foreground">{{ deltaUpsideLabel() }}</dt>
            <dd
              class="font-mono"
              [class]="SIGN_TEXT_CLASS[view().upsideSign]"
            >
              <au-nullable-value
                [value]="view().deltaUpsideBasePct"
                [digits]="1"
                suffix="%"
                [noDataLabel]="noDataLabel()"
              />
            </dd>
          </div>
        </dl>
        @if (view().deltaVerdict; as transition) {
          <p class="text-muted-foreground mt-2 text-xs">
            {{ verdictTransitionLabel() }}: {{ verdictLabels()[transition.previous] }} →
            {{ verdictLabels()[transition.current] }}
          </p>
        }
      }
    }
  `,
})
export class DeltaCard {
  readonly delta = input.required<StudyDeltaView>();

  readonly noPreviousMessage = input('Primer estudio de esta empresa — sin comparación disponible.');
  readonly comparabilityWarning = input(
    'El grupo de comparables cambió desde el estudio anterior: la comparación puede no ser homogénea.',
  );
  readonly deltaScoreLabel = input('Δ Score compuesto');
  readonly deltaUpsideLabel = input('Δ Upside base (%)');
  readonly verdictTransitionLabel = input('Transición de veredicto');
  readonly noDataLabel = input('— sin dato');
  readonly attributionLabels =
    input<Record<StudyDeltaAttribution, string>>(DEFAULT_ATTRIBUTION_LABELS);
  // Maps the raw `GapFinderStudyVerdictEnum` transition to its label — mirrors the other leaf
  // label-map inputs (Spanish defaults); the report page overrides with its translated map so the
  // transition never prints a raw enum value like `FAIRLY_VALUED`.
  readonly verdictLabels = input<Record<GapFinderStudyVerdictEnum, string>>(DEFAULT_VERDICT_LABELS);

  protected readonly SIGN_TEXT_CLASS = SIGN_TEXT_CLASS;

  protected readonly view = computed(() => deriveDeltaView(this.delta()));

  protected readonly attributionLabel = computed(() => {
    const attribution = this.view().attribution;
    if (attribution === null) return '';
    return this.attributionLabels()[attribution] ?? attribution;
  });
}
