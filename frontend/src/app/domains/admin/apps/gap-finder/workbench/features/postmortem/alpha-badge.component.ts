/**
 * `AlphaBadge` — dual alpha vs sector/market benchmark (design D7, handoff §V6): "— sin dato"
 * until a TR-index source exists (v1 — `positionsPnl.overall.alphaVs*Pct` are ALWAYS `null`,
 * design D3/D5), always naming BOTH benchmark + currency, always carrying the small-sample
 * caveat. Dumb renderer — no data-access.
 */
import { Component, input } from '@angular/core';
import { NullableValue } from '../../ui/nullable-value/nullable-value.component';

@Component({
  selector: 'au-alpha-badge',
  imports: [NullableValue],
  host: { class: 'block' },
  template: `
    <dl class="grid grid-cols-2 gap-2 text-xs">
      <div>
        <dt class="text-muted-foreground">{{ sectorLabel() }}</dt>
        <dd class="font-mono">
          <au-nullable-value
            [value]="alphaVsSectorPct()"
            [digits]="1"
            [noDataLabel]="noDataLabel()"
            suffix="pp"
          />
        </dd>
      </div>
      <div>
        <dt class="text-muted-foreground">{{ marketLabel() }}</dt>
        <dd class="font-mono">
          <au-nullable-value
            [value]="alphaVsMarketPct()"
            [digits]="1"
            [noDataLabel]="noDataLabel()"
            suffix="pp"
          />
        </dd>
      </div>
    </dl>
    <p class="text-muted-foreground mt-2 text-xs">{{ caveatLabel() }}</p>
  `,
})
export class AlphaBadge {
  readonly alphaVsSectorPct = input<number | null>(null);
  readonly alphaVsMarketPct = input<number | null>(null);

  // `input()` with Spanish defaults (not `*transloco`) — mirrors `WorkbenchPageShell`'s
  // established pattern: the consuming page overrides with translated strings.
  readonly sectorLabel = input('S&P 500 TR (EUR)');
  readonly marketLabel = input('MSCI World (EUR)');
  readonly noDataLabel = input('— sin dato');
  readonly caveatLabel = input(
    'Muestra pequeña: sin fuente de índices Total-Return todavía, el alfa se interpreta con cautela.',
  );
}
