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
 * 2. CRITICAL a11y regression guard: no interactive controls are rendered.
 */
describe('SapEventLogFormComponent (pure display)', () => {
  let fixture: ComponentFixture<SapEventLogFormComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [
        SapEventLogFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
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

    it('renders the status badge component', () => {
      const badge = fixture.nativeElement.querySelector('au-sap-event-log-status-badge');
      expect(badge).not.toBeNull();
    });
  });

  // ─── A11y regression guard — no interactive controls ─────────────────────

  describe('accessibility — no interactive controls (WCAG-AA)', () => {
    it('renders no native interactive form controls', () => {
      fixture.detectChanges();
      const interactiveCount = fixture.nativeElement.querySelectorAll(
        'input, textarea, select, hlm-select, au-datetime-picker',
      ).length;
      expect(interactiveCount).toBe(0);
    });

    it('renders no interactive controls even when initial data is provided', async () => {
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
