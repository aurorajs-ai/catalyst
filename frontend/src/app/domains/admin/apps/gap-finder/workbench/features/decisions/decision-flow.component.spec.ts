/**
 * TDD spec for `DecisionFlow` (add-gap-finder-decisions-watchlist, task 7.4; spec
 * `decisions-view` "DecisionFlow gates confirmation per outcome branch") — written FIRST (red).
 *
 * Three mutually exclusive branches (Descartar / Esperar / Entrar); Confirmar stays disabled
 * until the OPEN branch validates: comment ALWAYS required (BR-GAPFINDER-001); Descartar also
 * requires a discard category; Esperar requires waitKind — a valid range (low < high) for
 * VALUATION or a timing rationale for TIMING; Entrar requires price > 0 and quantity > 0. On
 * confirm it emits ONE `gapFinderRecordDecision` payload (studyId/companyId are the PAGE's —
 * the flow is a dumb renderer, design D7).
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import {
  GapFinderDecisionDiscardCategoryEnum,
  GapFinderDecisionOutcomeEnum,
  GapFinderDecisionWaitKindEnum,
} from '@src/src/app/aurora.types';
import { DecisionFlow, type DecisionFlowPayload } from './decision-flow.component';

function setup() {
  TestBed.configureTestingModule({
    imports: [
      DecisionFlow,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
  });

  const fixture = TestBed.createComponent(DecisionFlow);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance };
}

describe('DecisionFlow — exclusive outcome branches', () => {
  it('starts with no branch open and Confirmar disabled', () => {
    const { component } = setup();

    expect(component['outcome']()).toBeNull();
    expect(component['canConfirm']()).toBe(false);
  });

  it('opening a second branch REPLACES the first (mutually exclusive panels)', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.WAIT);
    component.selectOutcome(GapFinderDecisionOutcomeEnum.ENTER);

    expect(component['outcome']()).toBe(GapFinderDecisionOutcomeEnum.ENTER);
  });
});

describe('DecisionFlow — Descartar branch gate', () => {
  it('category alone does not enable Confirmar (comment is ALWAYS required — BR-GAPFINDER-001)', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.DISCARD);
    component.onDiscardCategoryChange(GapFinderDecisionDiscardCategoryEnum.DEBT);

    expect(component['canConfirm']()).toBe(false);
  });

  it('comment alone does not enable Confirmar (category is required)', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.DISCARD);
    component.onCommentChange('Demasiada deuda para mi gusto.');

    expect(component['canConfirm']()).toBe(false);
  });

  it('whitespace-only comment does not count', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.DISCARD);
    component.onDiscardCategoryChange(GapFinderDecisionDiscardCategoryEnum.DEBT);
    component.onCommentChange('   ');

    expect(component['canConfirm']()).toBe(false);
  });

  it('category + comment enables Confirmar', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.DISCARD);
    component.onDiscardCategoryChange(GapFinderDecisionDiscardCategoryEnum.DEBT);
    component.onCommentChange('Demasiada deuda para mi gusto.');

    expect(component['canConfirm']()).toBe(true);
  });
});

describe('DecisionFlow — Esperar branch gate', () => {
  it('VALUATION requires a valid range: low >= high keeps Confirmar disabled', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.WAIT);
    component.onWaitKindChange(GapFinderDecisionWaitKindEnum.VALUATION);
    component.onCommentChange('Espero un mejor precio.');
    component.onRangeChange({ low: 70, high: 60 });

    expect(component['canConfirm']()).toBe(false);
  });

  it('VALUATION with low < high and a comment enables Confirmar', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.WAIT);
    component.onWaitKindChange(GapFinderDecisionWaitKindEnum.VALUATION);
    component.onCommentChange('Espero un mejor precio.');
    component.onRangeChange({ low: 60, high: 70 });

    expect(component['canConfirm']()).toBe(true);
  });

  it('TIMING requires a timing rationale (notes): empty notes keep Confirmar disabled', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.WAIT);
    component.onWaitKindChange(GapFinderDecisionWaitKindEnum.TIMING);
    component.onCommentChange('El precio ya es bueno, el momento no.');

    expect(component['canConfirm']()).toBe(false);
  });

  it('TIMING with a rationale enables Confirmar (no range needed)', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.WAIT);
    component.onWaitKindChange(GapFinderDecisionWaitKindEnum.TIMING);
    component.onCommentChange('El precio ya es bueno, el momento no.');
    component.onNotesChange('Esperar a que pase el ciclo de resultados.');

    expect(component['canConfirm']()).toBe(true);
  });

  it('no waitKind selected keeps Confirmar disabled even with a comment', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.WAIT);
    component.onCommentChange('Espero.');

    expect(component['canConfirm']()).toBe(false);
  });
});

describe('DecisionFlow — Entrar branch gate', () => {
  it('requires entry price > 0', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.ENTER);
    component.onCommentChange('Entro con la tesis intacta.');
    component.onEntryPriceChange(0);
    component.onQuantityChange(100);

    expect(component['canConfirm']()).toBe(false);
  });

  it('requires quantity > 0', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.ENTER);
    component.onCommentChange('Entro con la tesis intacta.');
    component.onEntryPriceChange(40);
    component.onQuantityChange(0);

    expect(component['canConfirm']()).toBe(false);
  });

  it('price > 0 + quantity > 0 + comment enables Confirmar', () => {
    const { component } = setup();

    component.selectOutcome(GapFinderDecisionOutcomeEnum.ENTER);
    component.onCommentChange('Entro con la tesis intacta.');
    component.onEntryPriceChange(40);
    component.onQuantityChange(100);

    expect(component['canConfirm']()).toBe(true);
  });
});

describe('DecisionFlow — confirm emits the single record payload', () => {
  it('emits the DISCARD payload (trimmed comment, category, outcome)', () => {
    const { component } = setup();
    const emitted: DecisionFlowPayload[] = [];
    component.confirmDecision.subscribe((payload) => emitted.push(payload));

    component.selectOutcome(GapFinderDecisionOutcomeEnum.DISCARD);
    component.onDiscardCategoryChange(GapFinderDecisionDiscardCategoryEnum.MOAT);
    component.onCommentChange('  Foso debilitándose.  ');
    component.onConfirm();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual(
      expect.objectContaining({
        outcome: GapFinderDecisionOutcomeEnum.DISCARD,
        discardCategory: GapFinderDecisionDiscardCategoryEnum.MOAT,
        comment: 'Foso debilitándose.',
      }),
    );
  });

  it('emits the WAIT payload with range and kill criteria', () => {
    const { component } = setup();
    const emitted: DecisionFlowPayload[] = [];
    component.confirmDecision.subscribe((payload) => emitted.push(payload));

    component.selectOutcome(GapFinderDecisionOutcomeEnum.WAIT);
    component.onWaitKindChange(GapFinderDecisionWaitKindEnum.VALUATION);
    component.onCommentChange('Buen negocio, mal precio.');
    component.onRangeChange({ low: 60, high: 70 });
    component.onKillCriteriaChange([
      {
        criterion: 'Deuda neta/EBITDA > 4x',
        auto: true,
        metric: 'netDebtEbitda',
        threshold: 4,
        direction: 'above',
      },
    ]);
    component.onConfirm();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual(
      expect.objectContaining({
        outcome: GapFinderDecisionOutcomeEnum.WAIT,
        waitKind: GapFinderDecisionWaitKindEnum.VALUATION,
        interestPriceLow: 60,
        interestPriceHigh: 70,
      }),
    );
    expect(emitted[0].killCriteria).toHaveLength(1);
  });

  it('emits the ENTER payload with price and quantity', () => {
    const { component } = setup();
    const emitted: DecisionFlowPayload[] = [];
    component.confirmDecision.subscribe((payload) => emitted.push(payload));

    component.selectOutcome(GapFinderDecisionOutcomeEnum.ENTER);
    component.onCommentChange('Rango alcanzado.');
    component.onEntryPriceChange(40);
    component.onQuantityChange(100);
    component.onConfirm();

    expect(emitted).toHaveLength(1);
    expect(emitted[0]).toEqual(
      expect.objectContaining({
        outcome: GapFinderDecisionOutcomeEnum.ENTER,
        entryPrice: 40,
        quantity: 100,
      }),
    );
  });

  it('does NOT emit while the gate is unmet (guarded emit)', () => {
    const { component } = setup();
    const emitted: DecisionFlowPayload[] = [];
    component.confirmDecision.subscribe((payload) => emitted.push(payload));

    component.selectOutcome(GapFinderDecisionOutcomeEnum.ENTER);
    component.onCommentChange('Sin precio ni cantidad.');
    component.onConfirm();

    expect(emitted).toEqual([]);
  });
});
