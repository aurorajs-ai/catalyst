import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import scopeEs from '../../../../../../../../public/i18n/business-partner-portal/es.json';
import {
  type DoubtReasonView,
  type ReconciliationView,
} from '../data-access/purchase-invoice-review.derive';
import { PurchaseInvoiceDoubtPanel } from './purchase-invoice-doubt-panel.component';

const REASONS: DoubtReasonView[] = [
  {
    code: 'TOTALS_DO_NOT_RECONCILE',
    detail: { subtotal: 221.21, taxAmount: 40.15, totalAmount: 235.54, difference: 25.82 },
  },
  { code: 'MODEL_REQUESTED_REVIEW', detail: { reviewReason: 'An advance was deducted' } },
  { code: 'MISSING_INVOICE_NUMBER', detail: {} },
];

const RECONCILIATION: ReconciliationView = {
  model: 'claude-sonnet-5-5',
  promptVersion: 'step-two-2',
  reconciled: true,
  humanReviewReason: null,
  actions: [
    {
      field: 'subtotal',
      kind: 'correct',
      from: 221.21,
      to: 195.39,
      operation: { operands: [221.21, 25.82], operator: 'subtract', result: 195.39 },
      evidence: ['Base imponible 221.21', 'Descuento 25.82'],
      explanation: 'A discount was not deducted from the base',
      outcome: 'APPLIED',
    },
    {
      field: 'taxAmount',
      kind: 'correct',
      from: 40.15,
      to: 35,
      operation: { operands: [40.15, 5], operator: 'subtract', result: 36 },
      evidence: ['IVA 40.15'],
      explanation: 'The tax of the discount',
      outcome: 'INVALID_ARITHMETIC',
    },
    {
      field: 'currencyCode',
      kind: 'confirm',
      from: 'EUR',
      to: 'EUR',
      operation: null,
      evidence: [],
      explanation: 'Printed in the header',
      outcome: 'CONFIRMED',
    },
  ],
};

function render(
  inputs: { reasons?: DoubtReasonView[]; reconciliation?: ReconciliationView | null },
  lang: 'en' | 'es' = 'en',
) {
  TestBed.configureTestingModule({
    imports: [
      PurchaseInvoiceDoubtPanel,
      TranslocoTestingModule.forRoot({
        langs: {
          en: { 'business-partner-portal': scopeEn },
          es: { 'business-partner-portal': scopeEs },
        },
        translocoConfig: { defaultLang: lang, availableLangs: ['en', 'es'] },
      }),
    ],
  });
  const fixture = TestBed.createComponent(PurchaseInvoiceDoubtPanel);
  fixture.componentRef.setInput('reasons', inputs.reasons ?? []);
  fixture.componentRef.setInput('reconciliation', inputs.reconciliation ?? null);
  fixture.detectChanges();

  return fixture;
}

const all = (fixture: ComponentFixture<unknown>, testId: string) =>
  Array.from(fixture.nativeElement.querySelectorAll(`[data-testid="${testId}"]`)) as HTMLElement[];
const one = (fixture: ComponentFixture<unknown>, testId: string) => all(fixture, testId)[0] ?? null;

describe('PurchaseInvoiceDoubtPanel', () => {
  it('lists every reason of the doubt with its figures', () => {
    const fixture = render({ reasons: REASONS });

    const reasons = all(fixture, 'doubt-reason');
    expect(reasons).toHaveLength(3);
    expect(reasons[0]!.textContent).toContain('221.21');
    expect(reasons[0]!.textContent).toContain('235.54');
    expect(reasons[0]!.textContent).toContain('25.82');
    expect(reasons[1]!.textContent).toContain('An advance was deducted');
    expect(reasons[2]!.textContent).toMatch(/number/i);
  });

  it('shows the reasons and no action when there is no reconciliation yet', () => {
    const fixture = render({ reasons: REASONS, reconciliation: null });

    expect(all(fixture, 'doubt-reason')).toHaveLength(3);
    expect(all(fixture, 'reconciliation-action')).toHaveLength(0);
    expect(one(fixture, 'reconciliation-summary')).toBeNull();
  });

  it('shows each action with its field, kind, from and to, operation, evidence, explanation and outcome', () => {
    const fixture = render({ reasons: REASONS, reconciliation: RECONCILIATION });

    const actions = all(fixture, 'reconciliation-action');
    expect(actions).toHaveLength(3);
    const first = actions[0]!.textContent ?? '';
    expect(first).toContain('221.21');
    expect(first).toContain('195.39');
    expect(first).toContain('221.21 − 25.82 = 195.39');
    expect(first).toContain('Base imponible 221.21');
    expect(first).toContain('Descuento 25.82');
    expect(first).toContain('A discount was not deducted from the base');
    expect(actions[0]!.querySelectorAll('[data-testid="action-evidence"] li')).toHaveLength(2);
    expect(actions[2]!.textContent).toContain('EUR');
  });

  it('marks an action whose arithmetic failed as not applied, and only that one', () => {
    const fixture = render({ reasons: REASONS, reconciliation: RECONCILIATION });

    const actions = all(fixture, 'reconciliation-action');
    expect(actions[0]!.querySelector('[data-testid="not-applied"]')).toBeNull();
    expect(actions[2]!.querySelector('[data-testid="not-applied"]')).toBeNull();
    const marked = actions[1]!.querySelector('[data-testid="not-applied"]');
    expect(marked?.textContent).toMatch(/arithmetic does not hold/i);
  });

  it('shows the outcome of every action, with a different text per outcome', () => {
    const fixture = render({ reasons: [], reconciliation: RECONCILIATION });

    const outcomes = all(fixture, 'action-outcome').map((element) => element.textContent?.trim());
    expect(new Set(outcomes).size).toBe(3);
  });

  it('shows whether the model reconciled and the reason it asks for a human review', () => {
    const fixture = render({
      reasons: [],
      reconciliation: {
        ...RECONCILIATION,
        reconciled: false,
        humanReviewReason: 'Tax summary incomplete',
      },
    });

    const summary = one(fixture, 'reconciliation-summary');
    expect(summary?.textContent).toContain('Tax summary incomplete');
    expect(summary?.textContent).toMatch(/could not|not reconcile/i);
  });

  it('shows nothing when there is neither a reason nor a reconciliation', () => {
    const fixture = render({});

    expect(all(fixture, 'doubt-reason')).toHaveLength(0);
    expect(all(fixture, 'reconciliation-action')).toHaveLength(0);
  });

  it('renders in Spanish with the same structure', () => {
    const fixture = render({ reasons: REASONS, reconciliation: RECONCILIATION }, 'es');

    expect(all(fixture, 'doubt-reason')).toHaveLength(3);
    expect(all(fixture, 'reconciliation-action')).toHaveLength(3);
    expect(one(fixture, 'not-applied')?.textContent).toMatch(/aritm/i);
  });
});
