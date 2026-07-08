/**
 * `SentimentPercentiles` — first-class "sin dato" state for Corto/Medio/Largo (spec
 * `report-verdict-header`, "Sentiment percentiles render as a first-class no-data state").
 * `marketSentimentPct`/`sectorSentimentPct`/`assetSentimentPct` are `null` today (sentiment layer
 * not built — ADR-005 / BR-GAPFINDER-012), so this component has NO no-data branch to derive: it
 * ALWAYS renders the no-data row for all three horizons, with no microbars — never a fabricated
 * percentile or neutral signal.
 */
import { Component, input } from '@angular/core';

@Component({
  selector: 'au-sentiment-percentiles',
  host: { class: 'block' },
  template: `
    <div class="grid grid-cols-3 gap-2 text-center text-xs">
      <div>
        <p class="text-muted-foreground">{{ shortTermLabel() }}</p>
        <p class="bg-muted text-muted-foreground mt-1 inline-flex items-center rounded-full px-2 py-0.5 font-mono">
          {{ noDataLabel() }}
        </p>
      </div>
      <div>
        <p class="text-muted-foreground">{{ mediumTermLabel() }}</p>
        <p class="bg-muted text-muted-foreground mt-1 inline-flex items-center rounded-full px-2 py-0.5 font-mono">
          {{ noDataLabel() }}
        </p>
      </div>
      <div>
        <p class="text-muted-foreground">{{ longTermLabel() }}</p>
        <p class="bg-muted text-muted-foreground mt-1 inline-flex items-center rounded-full px-2 py-0.5 font-mono">
          {{ noDataLabel() }}
        </p>
      </div>
    </div>
    <p class="text-muted-foreground mt-2 text-center text-[11px]">{{ explanation() }}</p>
  `,
})
export class SentimentPercentiles {
  readonly shortTermLabel = input('Corto (1m)');
  readonly mediumTermLabel = input('Medio (6m)');
  readonly longTermLabel = input('Largo (24m)');
  readonly noDataLabel = input('— sin dato');
  readonly explanation = input(
    'La capa de sentimiento aún no está construida (Fase 6). El sentimiento nunca ajusta la valoración.',
  );
}
