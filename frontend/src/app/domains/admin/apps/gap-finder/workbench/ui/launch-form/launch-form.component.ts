/**
 * `LaunchForm` — the left card of V2 "Lanzar estudio" (design D8). DUMB by design: no
 * data-access, no `TranslocoService` — the page resolves translated strings and wires
 * `validateTicker`/`peersPreview`/`launchStudy`; this component only renders and emits raw intent.
 *
 * Peer editing (design D7): `proposedPeers` is the SOURCE list from `gapFinderPeersPreview`. The
 * user discards (struck-through + tooltip + restore) or adds tickers; `buildPeerOverrides()`
 * translates the edited set into `{add, remove}` RELATIVE to the source list — only the NET
 * change travels, never the full edited set.
 */
import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmTextareaImports } from '@spartan-ng/helm/textarea';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import type { LaunchStudyPeerOverrides } from '../../data-access/launch.types';

export type TickerValidity =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'valid'; name?: string | null; exchange?: string | null; currency?: string | null }
  | { status: 'invalid' }
  | { status: 'unavailable' };

export interface LaunchRecentStudy {
  studyId: string;
  studyDate: string;
  daysAgo: number;
}

export interface LaunchSubmitEvent {
  note?: string;
  peerOverrides?: LaunchStudyPeerOverrides;
  force: boolean;
}

@Component({
  selector: 'au-launch-form',
  imports: [
    RouterLink,
    NgIcon,
    HlmAlertImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmLabelImports,
    HlmTextareaImports,
    HlmTooltipImports,
  ],
  providers: [provideIcons({ lucideTriangleAlert })],
  host: { class: 'block' },
  template: `
    <form
      class="flex flex-col gap-4"
      (submit)="onSubmit($event)"
    >
      <hlm-field>
        <label
          hlmLabel
          for="au-launch-ticker"
        >
          {{ tickerLabel() }}
        </label>
        <input
          id="au-launch-ticker"
          hlmInput
          class="uppercase"
          autocomplete="off"
          [value]="tickerValue()"
          (input)="onTickerInput($event)"
        />
        @switch (validity().status) {
          @case ('checking') {
            <p class="text-muted-foreground mt-1 text-sm">{{ checkingLabel() }}</p>
          }
          @case ('valid') {
            <p class="text-success mt-1 text-sm">
              {{ validLabel() }} — {{ validityDetail() }}
            </p>
          }
          @case ('invalid') {
            <p class="text-destructive mt-1 text-sm">{{ invalidLabel() }}</p>
          }
          @case ('unavailable') {
            <p class="text-warning mt-1 text-sm">{{ unavailableLabel() }}</p>
          }
        }
      </hlm-field>

      @if (recentStudy(); as study) {
        <div
          hlmAlert
          data-testid="recent-study-warning"
          class="border-warning/30 bg-warning/10 text-warning"
        >
          <ng-icon name="lucideTriangleAlert" />
          <div hlmAlertTitle>{{ recentStudyMessage(study.daysAgo) }}</div>
          <div
            hlmAlertDescription
            class="mt-2 flex items-center gap-3"
          >
            <a
              class="underline underline-offset-2"
              [routerLink]="['/gap-finder/workbench/report', study.studyId]"
            >
              {{ viewReportLabel() }}
            </a>
            <button
              type="button"
              hlmBtn
              variant="outline"
              size="sm"
              [disabled]="launching()"
              (click)="onForceRelaunch()"
            >
              {{ forceRelaunchLabel() }}
            </button>
          </div>
        </div>
      }

      <div>
        <p class="mb-2 text-sm font-medium">{{ peersLabel() }}</p>
        <div class="flex flex-wrap items-center gap-2">
          @for (chip of peerChips(); track chip.ticker) {
            <span
              hlmBadge
              [variant]="chip.discarded ? 'outline' : 'secondary'"
              [class.line-through]="chip.discarded"
              [class.opacity-60]="chip.discarded"
              [hlmTooltip]="
                chip.discarded
                  ? discardedTooltip()
                  : chip.added
                    ? addedTooltipLabel()
                    : proposedTooltipLabel()
              "
            >
              {{ chip.ticker }}
              <button
                type="button"
                class="ml-1"
                [attr.aria-label]="chip.discarded ? restoreLabel() : discardLabel()"
                (click)="onTogglePeer(chip.ticker)"
              >
                {{ chip.discarded ? '↺' : '×' }}
              </button>
            </span>
          }
          <span class="flex items-center gap-1">
            <input
              hlmInput
              class="h-7 w-24 text-xs uppercase"
              [value]="newPeerValue()"
              (input)="onNewPeerInput($event)"
              (keydown.enter)="onAddPeer($event)"
            />
            <button
              type="button"
              hlmBtn
              variant="ghost"
              size="sm"
              (click)="onAddPeer($event)"
            >
              {{ addPeerLabel() }}
            </button>
          </span>
        </div>
      </div>

      <hlm-field>
        <label
          hlmLabel
          for="au-launch-note"
        >
          {{ noteLabel() }}
        </label>
        <textarea
          id="au-launch-note"
          hlmTextarea
          [value]="noteValue()"
          (input)="onNoteInput($event)"
        ></textarea>
      </hlm-field>

      <div class="flex items-center gap-2">
        <button
          type="submit"
          hlmBtn
          [disabled]="!canLaunch()"
        >
          {{ launchLabel() }}
        </button>
        <button
          type="button"
          hlmBtn
          variant="outline"
          (click)="cancel.emit()"
        >
          {{ cancelLabel() }}
        </button>
      </div>
    </form>
  `,
})
export class LaunchForm {
  // ── inputs ──────────────────────────────────────────────────
  readonly validity = input<TickerValidity>({ status: 'idle' });
  readonly recentStudy = input<LaunchRecentStudy | null>(null);
  readonly proposedPeers = input<string[]>([]);
  /** True while a launched run is polling (non-terminal) — gates re-launching (design D8). */
  readonly launching = input(false);
  /**
   * Prefill seed for the ticker text box (add-gap-finder-triage-view, «Estudiar» cross-link):
   * the page's `?ticker=` query param, passed through as-is (raw case). Drives ONLY the
   * displayed value via `tickerValue`'s `linkedSignal` below — the page seeds its OWN
   * `tickerInput$` separately (constructor, `launch.page.ts`) so validation/peers fire exactly as
   * if the analyst had typed it. Without this input the seeded validation ran, but the visible
   * text box stayed blank — this closes that gap.
   */
  readonly initialTicker = input<string | null>(null);

  // ── i18n strings (dumb — the page resolves translations) ────
  readonly tickerLabel = input('Ticker');
  readonly checkingLabel = input('Comprobando…');
  readonly validLabel = input('Ticker válido');
  readonly invalidLabel = input('No se reconoce el ticker');
  readonly unavailableLabel = input('Fuente no disponible, inténtalo más tarde');
  readonly peersLabel = input('Universo de peers');
  readonly noteLabel = input('Nota de origen');
  readonly launchLabel = input('Lanzar estudio');
  readonly cancelLabel = input('Cancelar');
  readonly viewReportLabel = input('Ver informe');
  readonly forceRelaunchLabel = input('Relanzar de todos modos');
  readonly addPeerLabel = input('+ añadir');
  readonly discardLabel = input('Quitar peer');
  readonly restoreLabel = input('Restaurar peer');
  readonly discardedTooltip = input('Descartado — clic para restaurar');
  readonly addedTooltipLabel = input('Añadido manualmente');
  readonly proposedTooltipLabel = input('Propuesto por el sistema');
  readonly recentStudyMessageTemplate = input('Ya existe un estudio de hace {days} días');

  // ── outputs ──────────────────────────────────────────────────
  readonly tickerInput = output<string>();
  readonly launch = output<LaunchSubmitEvent>();
  readonly cancel = output<void>();

  // ── local state (dumb component owns its own text/edit state) ─
  // linkedSignal (project convention — `project_form_model_linkedsignal`), not signal+effect:
  // resets to the seeded value only when `initialTicker` changes IDENTITY (a fresh prefill, e.g.
  // navigating from the triage inbox to a different idea). A manual `.set()` from `onTickerInput`
  // (hand-typed keystrokes) is preserved in between — the seed must not fight the user.
  protected readonly tickerValue = linkedSignal<string>(() => this.initialTicker() ?? '');
  protected readonly noteValue = signal('');
  protected readonly newPeerValue = signal('');
  // linkedSignal (not signal+effect, project convention — `project_form_model_linkedsignal`):
  // resets to its default whenever `proposedPeers` changes identity, which happens every time the
  // VALIDATED ticker context changes (page sets a fresh array on ticker input AND on peers-preview
  // resolution) — otherwise a previous ticker's edits (discards/manual adds) would leak into the
  // next launch's `buildPeerOverrides()`.
  protected readonly discardedPeers = linkedSignal<Set<string>>(() => {
    this.proposedPeers();
    return new Set<string>();
  });
  protected readonly addedPeers = linkedSignal<string[]>(() => {
    this.proposedPeers();
    return [];
  });

  protected readonly validityDetail = computed(() => {
    const validity = this.validity();
    if (validity.status !== 'valid') return '';
    return [validity.name, validity.exchange, validity.currency].filter(Boolean).join(' · ');
  });

  protected readonly peerChips = computed(() => {
    const discarded = this.discardedPeers();
    return [
      ...this.proposedPeers().map((ticker) => ({
        ticker,
        discarded: discarded.has(ticker),
        added: false,
      })),
      ...this.addedPeers().map((ticker) => ({ ticker, discarded: false, added: true })),
    ];
  });

  protected readonly canLaunch = computed(
    () => this.validity().status === 'valid' && !this.launching(),
  );

  protected recentStudyMessage(daysAgo: number): string {
    return this.recentStudyMessageTemplate().replace('{days}', String(daysAgo));
  }

  // ── event handlers ──────────────────────────────────────────
  onTickerInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.tickerValue.set(value);
    this.tickerInput.emit(value);
  }

  onNoteInput(event: Event): void {
    this.noteValue.set((event.target as HTMLTextAreaElement).value);
  }

  onNewPeerInput(event: Event): void {
    this.newPeerValue.set((event.target as HTMLInputElement).value);
  }

  onAddPeer(event: Event): void {
    event.preventDefault();
    const ticker = this.newPeerValue().trim().toUpperCase();
    if (!ticker) return;

    const alreadyPresent =
      this.proposedPeers().includes(ticker) || this.addedPeers().includes(ticker);
    if (!alreadyPresent) {
      this.addedPeers.update((peers) => [...peers, ticker]);
    }
    this.discardedPeers.update((discarded) => {
      const next = new Set(discarded);
      next.delete(ticker);
      return next;
    });
    this.newPeerValue.set('');
  }

  onTogglePeer(ticker: string): void {
    if (this.addedPeers().includes(ticker)) {
      this.addedPeers.update((peers) => peers.filter((peer) => peer !== ticker));
      return;
    }

    this.discardedPeers.update((discarded) => {
      const next = new Set(discarded);
      if (next.has(ticker)) {
        next.delete(ticker);
      } else {
        next.add(ticker);
      }
      return next;
    });
  }

  onForceRelaunch(): void {
    this.launch.emit({
      note: this.noteValue() || undefined,
      peerOverrides: this.buildPeerOverrides(),
      force: true,
    });
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.canLaunch()) return;

    this.launch.emit({
      note: this.noteValue() || undefined,
      peerOverrides: this.buildPeerOverrides(),
      force: false,
    });
  }

  private buildPeerOverrides(): LaunchStudyPeerOverrides | undefined {
    const add = this.addedPeers();
    const remove = [...this.discardedPeers()];
    if (add.length === 0 && remove.length === 0) return undefined;
    return { add: add.length ? add : undefined, remove: remove.length ? remove : undefined };
  }
}
