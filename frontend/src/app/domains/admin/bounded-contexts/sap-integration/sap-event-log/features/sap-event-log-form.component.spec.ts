import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
// TestBed.tick() flushes Angular's zoneless scheduler (effects, computed); no zone required.
import { SapEventLogFormComponent } from './sap-event-log-form.component';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

/**
 * Signal Forms sap-event-log form spec.
 *
 * Mirrors iam/account/features/account-form.component.spec.ts for TestBed setup.
 * Template is NOT rendered (no detectChanges) — only the model/schema is exercised.
 *
 * The sap-event-log form is READ-ONLY: all fields must report readonly() === true
 * at any time, regardless of whether an initial value is provided.
 */
describe('SapEventLogFormComponent (Signal Forms — read-only)', () => {
  let fixture: ComponentFixture<SapEventLogFormComponent>;
  let component: SapEventLogFormComponent;

  beforeEach(() => {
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
    component = fixture.componentInstance;
  });

  // ─── Read-only contract ───────────────────────────────────────────────────

  describe('Read-only contract — all fields are readonly', () => {
    it('eventId is readonly', () => {
      expect(component.signalForm.eventId().readonly()).toBe(true);
    });

    it('type is readonly', () => {
      expect(component.signalForm.type().readonly()).toBe(true);
    });

    it('status is readonly', () => {
      expect(component.signalForm.status().readonly()).toBe(true);
    });

    it('attempts is readonly', () => {
      expect(component.signalForm.attempts().readonly()).toBe(true);
    });
  });
});
