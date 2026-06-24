import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SapSyncErrorFormComponent } from './sap-sync-error-form.component';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SAMPLE_ERROR = {
  __typename: 'SapIntegrationSapSyncError' as const,
  id: 'err-abc-123',
  rowId: 1,
  source: 'EVENT_MESH' as const,
  stage: 'FETCH' as const,
  entityType: 'BusinessPartner',
  entityKey: 'BP-00123',
  errorMessage: 'Failed to fetch entity from OData endpoint',
  eventId: 'evt-001',
  connectionId: 'sap-dev-01',
  occurredAt: '2025-06-01T08:30:00.000Z',
  payload: { key: 'BP-00123' },
  createdAt: '2025-06-01T08:30:00.000Z',
  updatedAt: '2025-06-01T08:30:00.000Z',
  deletedAt: null,
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

/**
 * Pure display component spec for sap-sync-error-form.
 *
 * Key guarantees:
 * 1. With initial data, rendered output contains the expected field values.
 * 2. CRITICAL a11y regression guard: no interactive controls are rendered.
 */
describe('SapSyncErrorFormComponent (pure display)', () => {
  let fixture: ComponentFixture<SapSyncErrorFormComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [
        SapSyncErrorFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(SapSyncErrorFormComponent);
  });

  // ─── Field values rendered ───────────────────────────────────────────────

  describe('renders field values from initial input', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('initial', SAMPLE_ERROR);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('shows the entityType value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('BusinessPartner');
    });

    it('shows the entityKey value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('BP-00123');
    });

    it('shows the errorMessage value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('Failed to fetch entity from OData endpoint');
    });

    it('shows the connectionId value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('sap-dev-01');
    });

    it('shows the eventId value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('evt-001');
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
      fixture.componentRef.setInput('initial', SAMPLE_ERROR);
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
      const dashCount = (text.match(/—/g) ?? []).length;
      expect(dashCount).toBeGreaterThanOrEqual(3);
    });
  });
});
