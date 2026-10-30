import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SapEventLogFormComponent } from './sap-event-log-form.component';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SAMPLE_EVENT = {
  __typename: 'SapIntegrationSapEventLog' as const,
  id: 'abc-123',
  rowId: 1,
  eventId: 'evt-001',
  type: 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1',
  time: '2025-01-15T10:00:00.000Z',
  source: 'https://sap.example.com/s4',
  status: 'PROCESSED' as const,
  attempts: 3,
  lastAttemptAt: '2025-01-15T10:05:00.000Z',
  connectionId: 'sap-dev-01',
  payload: { key: 'BP-001' },
  createdAt: '2025-01-15T10:00:00.000Z',
  updatedAt: '2025-01-15T10:05:00.000Z',
  deletedAt: null,
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

/**
 * Pure display component spec for sap-event-log-form.
 *
 * Mirrors iam/account/features/account-form.component.spec.ts for TestBed setup.
 *
 * Key guarantees:
 * 1. With initial data, rendered output contains the expected field values.
 * 2. CRITICAL a11y regression guard: no form input controls are rendered.
 */
describe('SapEventLogFormComponent (pure display)', () => {
  let fixture: ComponentFixture<SapEventLogFormComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [
        SapEventLogFormComponent,
        TranslocoTestingModule.forRoot({
          // Flat keys, as TranslocoService stores them once a scope is merged — the status badge
          // resolves its label through one of them. `availableLangs` is mandatory: without it
          // Transloco reads 'en' as a scope, prefixes every key with 'en.' and all lookups miss.
          langs: {
            en: { 'sap-integration.sap-event-log.Status.PROCESSED': 'Processed' },
            es: {},
          },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
        }),
      ],
    });
    fixture = TestBed.createComponent(SapEventLogFormComponent);
  });

  // ─── Field values rendered ───────────────────────────────────────────────

  describe('renders field values from initial input', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('initial', SAMPLE_EVENT);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('shows the eventId value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('evt-001');
    });

    it('shows the type value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1');
    });

    it('shows the source value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('https://sap.example.com/s4');
    });

    it('shows the connectionId value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('sap-dev-01');
    });

    it('shows the attempts value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('3');
    });

    it('renders the status inside a badge, colored by the module policy', () => {
      const badge: HTMLElement = fixture.nativeElement.querySelector('[data-slot="badge"]');

      expect(badge.textContent?.trim()).toBe('Processed');
      expect(badge.className).toContain('bg-green-100');
    });
  });

  // ─── A11y regression guard — no form input controls ─────────────────────

  describe('accessibility — no form input controls (WCAG-AA)', () => {
    it('renders no native interactive form controls', () => {
      fixture.detectChanges();
      const interactiveCount = fixture.nativeElement.querySelectorAll(
        'input, textarea, select, hlm-select, au-datetime-picker',
      ).length;
      expect(interactiveCount).toBe(0);
    });

    it('renders no form input controls even when initial data is provided', async () => {
      fixture.componentRef.setInput('initial', SAMPLE_EVENT);
      fixture.detectChanges();
      await fixture.whenStable();
      const interactiveCount = fixture.nativeElement.querySelectorAll(
        'input, textarea, select, hlm-select, au-datetime-picker',
      ).length;
      expect(interactiveCount).toBe(0);
    });
  });

  // ─── Null-safe fallback ───────────────────────────────────────────────────

  describe('null-safe rendering with no initial data', () => {
    it('renders em-dashes for missing scalar values', () => {
      fixture.componentRef.setInput('initial', null);
      fixture.detectChanges();
      const text: string = fixture.nativeElement.textContent;
      // Multiple fields render '—' when initial is null
      const dashCount = (text.match(/—/g) ?? []).length;
      expect(dashCount).toBeGreaterThanOrEqual(3);
    });
  });
});
