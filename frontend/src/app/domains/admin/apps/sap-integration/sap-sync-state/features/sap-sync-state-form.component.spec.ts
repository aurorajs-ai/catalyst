import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { SapSyncStateFormComponent } from './sap-sync-state-form.component';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SAMPLE_STATE = {
  __typename: 'SapIntegrationSapSyncState' as const,
  id: 'state-abc-123',
  rowId: 1,
  connectionId: 'sap-dev-01',
  entityType: 'BusinessPartner',
  lastSyncAt: '2025-06-01T08:30:00.000Z',
  processedCount: 1487,
  failedCount: 926,
  createdAt: '2025-01-01T00:00:00.000Z',
  updatedAt: '2025-06-01T08:30:00.000Z',
  deletedAt: null,
};

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

/**
 * Pure display component spec for sap-sync-state-form.
 *
 * Key guarantees:
 * 1. With initial data, rendered output contains the expected field values.
 * 2. CRITICAL a11y regression guard: no interactive controls are rendered.
 */
describe('SapSyncStateFormComponent (pure display)', () => {
  let fixture: ComponentFixture<SapSyncStateFormComponent>;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [
        SapSyncStateFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(SapSyncStateFormComponent);
  });

  // ─── Field values rendered ───────────────────────────────────────────────

  describe('renders field values from initial input', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('initial', SAMPLE_STATE);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('shows the connectionId value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('sap-dev-01');
    });

    it('shows the entityType value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('BusinessPartner');
    });

    it('shows the processedCount value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('1487');
    });

    it('shows the failedCount value in the DOM', () => {
      const text: string = fixture.nativeElement.textContent;
      expect(text).toContain('926');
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
      fixture.componentRef.setInput('initial', SAMPLE_STATE);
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
