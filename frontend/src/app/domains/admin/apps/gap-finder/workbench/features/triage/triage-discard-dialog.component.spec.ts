/**
 * TDD spec for `TriageDiscardDialog` (design.md D4, spec `triage-view` "Confirmar is gated until
 * complete") — written FIRST (red). The Confirmar action MUST stay disabled until BOTH a category
 * and a non-empty comment are set, and the emitted payload must carry the trimmed comment.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { GapFinderInvestmentIdeaDiscardCategoryEnum } from '@src/src/app/aurora.types';
import { TriageDiscardDialog } from './triage-discard-dialog.component';

function setup() {
  TestBed.configureTestingModule({
    imports: [
      TriageDiscardDialog,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
  });

  const fixture = TestBed.createComponent(TriageDiscardDialog);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance };
}

describe('TriageDiscardDialog — Confirmar gate', () => {
  it('is disabled when both category and comment are empty', () => {
    const { component } = setup();

    expect(component['canConfirm']()).toBe(false);
  });

  it('stays disabled with only a category set', () => {
    const { component } = setup();

    component.onCategoryChange(GapFinderInvestmentIdeaDiscardCategoryEnum.TOO_EXPENSIVE);

    expect(component['canConfirm']()).toBe(false);
  });

  it('stays disabled with only a comment set (whitespace-only comment does not count)', () => {
    const { component } = setup();

    component.onCommentChange('   ');

    expect(component['canConfirm']()).toBe(false);
  });

  it('becomes enabled once both category and a non-empty comment are set', () => {
    const { component } = setup();

    component.onCategoryChange(GapFinderInvestmentIdeaDiscardCategoryEnum.WEAK_MOAT);
    component.onCommentChange('El negocio ha perdido cuota frente a competidores.');

    expect(component['canConfirm']()).toBe(true);
  });
});

describe('TriageDiscardDialog — confirm emits the trimmed payload and resets', () => {
  it('emits {category, comment} (trimmed) on confirm', () => {
    const { component } = setup();
    const confirmed: unknown[] = [];
    component.confirm.subscribe((value) => confirmed.push(value));

    component.onCategoryChange(GapFinderInvestmentIdeaDiscardCategoryEnum.EXCESSIVE_DEBT);
    component.onCommentChange('  demasiado apalancada  ');
    component.onConfirm();

    expect(confirmed).toEqual([
      { category: GapFinderInvestmentIdeaDiscardCategoryEnum.EXCESSIVE_DEBT, comment: 'demasiado apalancada' },
    ]);
  });

  it('does NOT emit when Confirmar is invoked while the gate is not satisfied', () => {
    const { component } = setup();
    const confirmed: unknown[] = [];
    component.confirm.subscribe((value) => confirmed.push(value));

    component.onCategoryChange(GapFinderInvestmentIdeaDiscardCategoryEnum.TOO_EXPENSIVE);
    // comment left empty
    component.onConfirm();

    expect(confirmed).toEqual([]);
  });

  it('resets category/comment after a successful confirm', () => {
    const { component } = setup();

    component.onCategoryChange(GapFinderInvestmentIdeaDiscardCategoryEnum.MACRO_TIMING);
    component.onCommentChange('no toca todavía');
    component.onConfirm();

    expect(component['canConfirm']()).toBe(false);
  });
});

describe('TriageDiscardDialog — cancel emits and resets', () => {
  it('emits cancel and resets the fields', () => {
    const { component } = setup();
    let cancelled = 0;
    component.cancel.subscribe(() => cancelled++);

    component.onCategoryChange(GapFinderInvestmentIdeaDiscardCategoryEnum.DONT_UNDERSTAND_BUSINESS);
    component.onCommentChange('fuera de mi radar');
    component.onCancel();

    expect(cancelled).toBe(1);
    expect(component['canConfirm']()).toBe(false);
  });
});
