/**
 * `PnlAlphaCard` — P/L de posiciones cerradas + `AlphaBadge` (design D7, handoff §V6). Stat
 * verde/rojo por signo + el alfa dual, siempre "— sin dato" en v1 (no TR-index source, design
 * D3/D5). Dumb renderer — composes `AlphaBadge`, no data-access.
 */
import { Component, computed, input } from '@angular/core';
import { formatEsNumber } from '../../ui/nullable-value/es-number-format';
import { NullableValue } from '../../ui/nullable-value/nullable-value.component';
import { AlphaBadge } from './alpha-badge.component';

export interface PositionsPnlOverallVm {
  meanRealizedPnlPct: number | null;
  n: number;
  alphaVsSectorPct: number | null;
  alphaVsMarketPct: number | null;
}

@Component({
  selector: 'au-pnl-alpha-card',
  imports: [NullableValue, AlphaBadge],
  template: `
    <p
      class="font-mono text-2xl font-semibold"
      [class.text-success]="tone() === 'success'"
      [class.text-destructive]="tone() === 'destructive'"
    >
      <au-nullable-value
        [value]="overall().meanRealizedPnlPct"
        [digits]="1"
        [noDataLabel]="noDataLabel()"
        suffix="%"
      />
    </p>
    <p class="text-muted-foreground text-xs">
      {{ sampleLabel() }} (n = {{ formatEsNumber(overall().n, 0) }})
    </p>

    <div class="mt-3">
      <au-alpha-badge
        [alphaVsSectorPct]="overall().alphaVsSectorPct"
        [alphaVsMarketPct]="overall().alphaVsMarketPct"
        [sectorLabel]="sectorLabel()"
        [marketLabel]="marketLabel()"
        [noDataLabel]="noDataLabel()"
        [caveatLabel]="caveatLabel()"
      />
    </div>
  `,
})
export class PnlAlphaCard {
  readonly overall = input.required<PositionsPnlOverallVm>();

  readonly sampleLabel = input('P/L medio realizado');
  readonly sectorLabel = input('S&P 500 TR (EUR)');
  readonly marketLabel = input('MSCI World (EUR)');
  readonly noDataLabel = input('— sin dato');
  readonly caveatLabel = input(
    'Muestra pequeña: sin fuente de índices Total-Return todavía, el alfa se interpreta con cautela.',
  );

  protected readonly formatEsNumber = formatEsNumber;

  protected readonly tone = computed<'success' | 'destructive' | null>(() => {
    const value = this.overall().meanRealizedPnlPct;
    if (value === null) return null;
    return value >= 0 ? 'success' : 'destructive';
  });
}
