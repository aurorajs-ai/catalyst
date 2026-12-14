import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { PurchaseInvoiceHeaderTimeline } from './purchase-invoice-header-timeline.component';
import {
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

describe('PurchaseInvoiceHeaderTimeline trace status', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        PurchaseInvoiceHeaderTimeline,
        TranslocoTestingModule.forRoot({ langs: { en: {} } }),
      ],
    });
  });

  function traceEntry(status: string | null): PurchaseInvoiceTimelineEntry {
    return {
      kind: 'trace',
      id: 'trace-1',
      at: '2026-01-01T10:00:00.000Z',
      isSystem: true,
      author: null,
      eventType: status ? 'RULE_ACTION' : 'SENT_TO_ERP',
      ruleName: null,
      actionTypeCode: null,
      status,
      parameters: [],
      errorMessage: null,
    };
  }

  function statusBadgeOf(status: string | null): Element | null {
    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderTimeline);
    fixture.componentRef.setInput('entries', [traceEntry(status)]);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('au-status-badge');
  }

  it('renders the status badge when the event has a status', () => {
    expect(statusBadgeOf('succeeded')).not.toBeNull();
  });

  it('renders no status badge when the event has no status', () => {
    expect(statusBadgeOf(null)).toBeNull();
  });

  it('paints an excluded action amber: it did not run, so it is not the red of a failure', () => {
    const excluded = statusBadgeOf('excluded')?.querySelector('span')?.className ?? '';
    const failed = statusBadgeOf('failed')?.querySelector('span')?.className ?? '';

    expect(excluded).toContain('amber');
    expect(excluded).not.toContain('red');
    expect(failed).toContain('red');
  });
});
