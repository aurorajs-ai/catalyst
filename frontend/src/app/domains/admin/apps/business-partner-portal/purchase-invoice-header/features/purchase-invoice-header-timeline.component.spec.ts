import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { PurchaseInvoiceHeaderTimeline } from './purchase-invoice-header-timeline.component';
import {
  type DecisionTimelineEntry,
  type PurchaseInvoiceTimelineEntry,
  type TimelineAuthor,
} from './purchase-invoice-header-timeline.view';

const translations = {
  'business-partner-portal': {
    'purchase-invoice-header': {
      TimelineUser: 'LABEL-USER',
      TimelineSystem: 'LABEL-SYSTEM',
      TimelineEntered: 'Entered',
      TimelineManual: 'Manual',
      TimelineAutomatic: 'Automatic',
    },
  },
};

function entryBy(author: TimelineAuthor | null): PurchaseInvoiceTimelineEntry {
  return {
    kind: 'state',
    id: 'entry-1',
    at: '2026-01-01T10:00:00.000Z',
    isSystem: author === null,
    author,
    isAutomatic: false,
    fromState: null,
    toState: {
      nameI18n: { en: 'Approved', es: 'Aprobada' },
      translatedLocales: ['en', 'es'],
      color: null,
    },
  };
}

describe('PurchaseInvoiceHeaderTimeline author', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        PurchaseInvoiceHeaderTimeline,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {},
            es: {},
            'business-partner-portal/en': translations['business-partner-portal'],
          },
          preloadLangs: true,
          // availableLangs lets Transloco split `business-partner-portal/en` into scope + lang;
          // keepCasing mirrors app.config.ts, so the scope key keeps its hyphens.
          translocoConfig: {
            defaultLang: 'en',
            availableLangs: ['en', 'es'],
            scopes: { keepCasing: true },
          },
        }),
      ],
    });
  });

  function setup(author: TimelineAuthor | null) {
    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderTimeline);
    fixture.componentRef.setInput('entries', [entryBy(author)]);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return {
      row: element.querySelector<HTMLElement>('[data-testid="timeline-entry"]')!,
      name: element.querySelector<HTMLElement>('[data-testid="timeline-author-name"]'),
      username: element.querySelector<HTMLElement>('[data-testid="timeline-author-username"]'),
    };
  }

  it('renders the name and the username as separate, visually spaced parts', () => {
    const { name, username } = setup({ name: 'John Doe', username: 'jdoe' });

    expect(name?.textContent?.trim()).toBe('John Doe');
    expect(username?.textContent?.trim()).toBe('jdoe');
    // Both live in one wrapper; it must be a flex container so the gap separates them,
    // because the whitespace between the two blocks is dropped by the template compiler.
    expect(name?.parentElement).toBe(username?.parentElement);
    expect(name?.parentElement?.className).toContain('inline-flex');
    expect(name?.parentElement?.className).toContain('gap-');
  });

  it('renders only the username when the account has no user profile', () => {
    const { row, name, username } = setup({ name: null, username: 'jdoe' });

    expect(username?.textContent?.trim()).toBe('jdoe');
    expect(name).toBeNull();
    expect(row.textContent).not.toContain('LABEL-USER');
    expect(row.textContent).not.toContain('LABEL-SYSTEM');
  });

  it('renders the user label when the account was deleted', () => {
    const { row, name, username } = setup({ name: null, username: null });

    expect(row.textContent).toContain('LABEL-USER');
    expect(row.textContent).not.toContain('LABEL-SYSTEM');
    expect(name).toBeNull();
    expect(username).toBeNull();
  });

  it('renders the state names in the active language', () => {
    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderTimeline);
    fixture.componentRef.setInput('entries', [
      {
        ...entryBy(null),
        fromState: {
          nameI18n: { en: 'Received', es: 'Recibida' },
          translatedLocales: [],
          color: null,
        },
      },
    ]);
    TestBed.inject(TranslocoService).setActiveLang('es');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Recibida');
    expect(text).toContain('Aprobada');
    expect(text).not.toContain('Approved');
  });

  it('renders the system label and no author parts when nobody acted', () => {
    const { row, name, username } = setup(null);

    expect(row.textContent).toContain('LABEL-SYSTEM');
    expect(row.textContent).not.toContain('LABEL-USER');
    expect(name).toBeNull();
    expect(username).toBeNull();
  });
});

const decisionTranslations = {
  'business-partner-portal': {
    'purchase-invoice-header': {
      'TimelineDecision.BusinessPartnerPortalPurchaseInvoiceHeader': 'TITLE-HEADER',
      'TimelineDecision.BusinessPartnerPortalPurchaseInvoiceSupplierIdentification':
        'TITLE-IDENTIFICATION',
      TimelineWhy: 'LABEL-WHY',
      TimelineNoRuleMatched: 'LABEL-NO-RULE',
      TimelineRuleMatched: 'LABEL-RULE-MATCHED',
      TimelineRuleNotMatched: 'LABEL-RULE-NOT-MATCHED',
      TimelineFactUnresolved: 'LABEL-UNRESOLVED',
      'TimelineOutcome.held': 'OUTCOME-HELD',
      'TimelineOutcome.not-held': 'OUTCOME-NOT-HELD',
      'TimelineOutcome.error': 'OUTCOME-ERROR',
      'TimelineStatus.succeeded': 'Succeeded',
      'TimelineStatus.failed': 'Failed',
      'TimelineStatus.excluded': 'Excluded',
    },
    'purchase-invoice-trace': { 'EventType.SENT_TO_ERP': 'LABEL-SENT-TO-ERP' },
  },
};

describe('PurchaseInvoiceHeaderTimeline decision', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        PurchaseInvoiceHeaderTimeline,
        TranslocoTestingModule.forRoot({
          langs: {
            en: {},
            es: {},
            'business-partner-portal/en': decisionTranslations['business-partner-portal'],
          },
          preloadLangs: true,
          translocoConfig: {
            defaultLang: 'en',
            availableLangs: ['en', 'es'],
            scopes: { keepCasing: true },
          },
        }),
      ],
    });
  });

  const decisionEntry = (
    overrides: Partial<DecisionTimelineEntry> = {},
  ): DecisionTimelineEntry => ({
    kind: 'decision',
    id: 'decision-1',
    at: '2026-01-01T10:00:00.000Z',
    isSystem: true,
    author: null,
    entityType: 'BusinessPartnerPortalPurchaseInvoiceHeader',
    actions: [
      {
        ruleName: 'Send to review',
        actionTypeCode: 'MOVE_TO_STATE',
        status: 'succeeded',
        parameters: [{ key: 'stateCode', value: 'IN_REVIEW' }],
        errorMessage: null,
      },
    ],
    reasons: [
      {
        ruleName: 'Send to review',
        isMatched: true,
        conditions: [
          {
            fieldCode: 'TOTAL_AMOUNT',
            operatorCode: 'GREATER_THAN',
            operand: '1000',
            fact: '1500',
            hasFact: true,
            outcome: 'held',
            errorMessage: null,
          },
        ],
      },
      {
        ruleName: 'Foreign supplier',
        isMatched: false,
        conditions: [
          {
            fieldCode: 'SUPPLIER_COUNTRY',
            operatorCode: 'IN',
            operand: 'ES, PT',
            fact: null,
            hasFact: false,
            outcome: 'error',
            errorMessage: 'lookup failed',
          },
        ],
      },
    ],
    isNoRuleMatched: false,
    ...overrides,
  });

  function render(entry: PurchaseInvoiceTimelineEntry) {
    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderTimeline);
    fixture.componentRef.setInput('entries', [entry]);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      element,
      trigger: element.querySelector<HTMLButtonElement>('button[data-slot="collapsible-trigger"]'),
      content: element.querySelector<HTMLElement>('[data-slot="collapsible-content"]'),
    };
  }

  it('titles the entry with the table of its entity type', () => {
    expect(render(decisionEntry()).element.textContent).toContain('TITLE-HEADER');
    expect(
      render(
        decisionEntry({ entityType: 'BusinessPartnerPortalPurchaseInvoiceSupplierIdentification' }),
      ).element.textContent,
    ).toContain('TITLE-IDENTIFICATION');
  });

  it('shows each action with its rule, type, parameters and status badge, outside the why section', () => {
    const { element, content } = render(decisionEntry());

    const actions = element.querySelector<HTMLElement>('[data-testid="decision-action"]')!;
    expect(actions.textContent).toContain('Send to review');
    expect(actions.textContent).toContain('MOVE_TO_STATE');
    expect(actions.textContent).toContain('stateCode');
    expect(actions.textContent).toContain('IN_REVIEW');
    expect(actions.querySelector('au-status-badge')?.textContent).toContain('Succeeded');
    expect(content?.contains(actions)).toBe(false);
  });

  it('paints an excluded action amber: it did not run, so it is not the red of a failure', () => {
    const badge = (status: string) =>
      render(
        decisionEntry({
          actions: [
            {
              ruleName: 'r',
              actionTypeCode: 'a',
              status,
              parameters: [],
              errorMessage: null,
            },
          ],
        }),
      ).element.querySelector('[data-testid="decision-action"] au-status-badge span')?.className ??
      '';

    expect(badge('excluded')).toContain('amber');
    expect(badge('excluded')).not.toContain('red');
    expect(badge('failed')).toContain('red');
  });

  it('shows the error message of a failed action as an alert', () => {
    const { element } = render(
      decisionEntry({
        actions: [
          {
            ruleName: 'r',
            actionTypeCode: 'SEND_NOTICE',
            status: 'failed',
            parameters: [],
            errorMessage: 'mailbox not found',
          },
        ],
      }),
    );

    expect(element.querySelector('[role="alert"]')?.textContent).toContain('mailbox not found');
  });

  it('keeps the why section closed until the user opens it', () => {
    const { trigger, content } = render(decisionEntry());

    expect(trigger?.textContent).toContain('LABEL-WHY');
    expect(trigger?.getAttribute('aria-expanded')).toBe('false');
    expect(content?.getAttribute('data-state')).toBe('closed');
  });

  it('opens the why section with the keyboard-reachable trigger and lists every rule with its conditions', () => {
    const { fixture, trigger, content } = render(decisionEntry());

    trigger!.click();
    fixture.detectChanges();

    expect(trigger?.getAttribute('aria-expanded')).toBe('true');
    expect(content?.getAttribute('data-state')).toBe('open');
    const text = content!.textContent!;
    expect(text).toContain('Send to review');
    expect(text).toContain('LABEL-RULE-MATCHED');
    expect(text).toContain('Foreign supplier');
    expect(text).toContain('LABEL-RULE-NOT-MATCHED');
    expect(text).toContain('TOTAL_AMOUNT');
    expect(text).toContain('GREATER_THAN');
    expect(text).toContain('1000');
    expect(text).toContain('1500');
    expect(text).toContain('OUTCOME-HELD');
  });

  it('says the fact could not be resolved and shows the error of a condition in error', () => {
    const { fixture, trigger, content } = render(decisionEntry());

    trigger!.click();
    fixture.detectChanges();

    expect(content!.textContent).toContain('LABEL-UNRESOLVED');
    expect(content!.textContent).toContain('OUTCOME-ERROR');
    expect(content!.textContent).toContain('lookup failed');
  });

  it('says no rule matched, and still offers the why section, when the decision matched nothing', () => {
    const { element, trigger } = render(
      decisionEntry({
        actions: [],
        isNoRuleMatched: true,
        reasons: [
          {
            ruleName: 'Send to review',
            isMatched: false,
            conditions: [],
          },
        ],
      }),
    );

    expect(element.querySelector('[data-testid="decision-action"]')).toBeNull();
    expect(element.textContent).toContain('LABEL-NO-RULE');
    expect(trigger).not.toBeNull();
  });

  it('renders a trace entry as its event type only', () => {
    const { element } = render({
      kind: 'trace',
      id: 'trace-1',
      at: '2026-01-01T10:00:00.000Z',
      isSystem: true,
      author: null,
      eventType: 'SENT_TO_ERP',
    });

    expect(element.textContent).toContain('LABEL-SENT-TO-ERP');
    expect(element.querySelector('au-status-badge')).toBeNull();
  });
});
