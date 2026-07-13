/**
 * TDD spec for `ExitReasonPicker` (add-gap-finder-decisions-watchlist, task 7.7; spec
 * `decisions-view` "Exit reasons render six options") — written FIRST (red). The picker MUST
 * offer ALL SIX schema exit reasons (the mockup shows five — THE SCHEMA WINS, design D6), and
 * Confirmar stays gated until a reason AND a valid exit price are provided; KILL_CRITERION
 * additionally requires naming the criterion (the backend rejects it otherwise).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { GapFinderPositionExitReasonEnum } from '@src/src/app/aurora.types';
import {
  EXIT_REASON_OPTIONS,
  ExitReasonPicker,
  type ClosePositionPayload,
} from './exit-reason-picker.component';

function setup() {
  TestBed.configureTestingModule({
    imports: [
      ExitReasonPicker,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
  });

  const fixture = TestBed.createComponent(ExitReasonPicker);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance };
}

describe('ExitReasonPicker — the six schema reasons', () => {
  it('offers exactly the SIX schema exit reasons, in schema order (schema wins over the 5-reason mockup)', () => {
    expect(EXIT_REASON_OPTIONS).toEqual([
      GapFinderPositionExitReasonEnum.THESIS_FULFILLED,
      GapFinderPositionExitReasonEnum.KILL_CRITERION,
      GapFinderPositionExitReasonEnum.STOP,
      GapFinderPositionExitReasonEnum.BETTER_OPPORTUNITY,
      GapFinderPositionExitReasonEnum.MISTAKE_ADMITTED,
      GapFinderPositionExitReasonEnum.LIQUIDITY_NEED,
    ]);
  });

  it('renders one option per schema reason', () => {
    const { fixture } = setup();

    const options = fixture.nativeElement.querySelectorAll('[data-testid="exit-reason-option"]');
    expect(options.length).toBe(6);
  });
});

describe('ExitReasonPicker — Confirmar gate', () => {
  it('is disabled with no reason and no price', () => {
    const { component } = setup();

    expect(component['canConfirm']()).toBe(false);
  });

  it('reason alone is not enough (exit price required)', () => {
    const { component } = setup();

    component.onReasonChange(GapFinderPositionExitReasonEnum.THESIS_FULFILLED);

    expect(component['canConfirm']()).toBe(false);
  });

  it('price must be > 0', () => {
    const { component } = setup();

    component.onReasonChange(GapFinderPositionExitReasonEnum.THESIS_FULFILLED);
    component.onExitPriceChange(0);

    expect(component['canConfirm']()).toBe(false);
  });

  it('reason + price > 0 enables Confirmar', () => {
    const { component } = setup();

    component.onReasonChange(GapFinderPositionExitReasonEnum.THESIS_FULFILLED);
    component.onExitPriceChange(50);

    expect(component['canConfirm']()).toBe(true);
  });

  it('KILL_CRITERION additionally requires naming the criterion', () => {
    const { component } = setup();

    component.onReasonChange(GapFinderPositionExitReasonEnum.KILL_CRITERION);
    component.onExitPriceChange(50);

    expect(component['canConfirm']()).toBe(false);

    component.onKillCriterionChange('Deuda neta/EBITDA superó 4x');

    expect(component['canConfirm']()).toBe(true);
  });
});

describe('ExitReasonPicker — confirm emits the close payload', () => {
  it('emits {exitReason, exitPrice} for a plain reason', () => {
    const { component } = setup();
    const emitted: ClosePositionPayload[] = [];
    component.confirmClose.subscribe((payload) => emitted.push(payload));

    component.onReasonChange(GapFinderPositionExitReasonEnum.BETTER_OPPORTUNITY);
    component.onExitPriceChange(52.5);
    component.onConfirm();

    expect(emitted).toEqual([
      {
        exitReason: GapFinderPositionExitReasonEnum.BETTER_OPPORTUNITY,
        exitPrice: 52.5,
        exitKillCriterion: null,
      },
    ]);
  });

  it('carries the trimmed criterion text only for KILL_CRITERION', () => {
    const { component } = setup();
    const emitted: ClosePositionPayload[] = [];
    component.confirmClose.subscribe((payload) => emitted.push(payload));

    component.onReasonChange(GapFinderPositionExitReasonEnum.KILL_CRITERION);
    component.onExitPriceChange(35);
    component.onKillCriterionChange('  Deuda neta/EBITDA superó 4x  ');
    component.onConfirm();

    expect(emitted).toEqual([
      {
        exitReason: GapFinderPositionExitReasonEnum.KILL_CRITERION,
        exitPrice: 35,
        exitKillCriterion: 'Deuda neta/EBITDA superó 4x',
      },
    ]);
  });

  it('does NOT emit while the gate is unmet (guarded emit)', () => {
    const { component } = setup();
    const emitted: ClosePositionPayload[] = [];
    component.confirmClose.subscribe((payload) => emitted.push(payload));

    component.onConfirm();

    expect(emitted).toEqual([]);
  });

  it('emits cancel on Cancelar', () => {
    const { component } = setup();
    let cancelled = 0;
    component.cancelClose.subscribe(() => cancelled++);

    component.onCancel();

    expect(cancelled).toBe(1);
  });
});
