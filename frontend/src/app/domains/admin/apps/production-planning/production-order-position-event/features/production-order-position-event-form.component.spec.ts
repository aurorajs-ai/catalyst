import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderPositionEvent } from '@src/src/app/aurora.types';
import { ProductionOrderPositionEventFormComponent } from './production-order-position-event-form.component';

const DONE_EVENT = {
  id: 'event-1',
  processId: 'process-1',
  typeStop: 'WORK_STOP',
  status: 'DONE',
  startAt: '2026-01-01T10:00:00.000Z',
  endAt: '2026-01-01T11:00:00.000Z',
  totalDuration: 3600,
  totalWeight: 2500,
} as unknown as ProductionPlanningProductionOrderPositionEvent;

const IN_PROGRESS_EVENT = {
  id: 'event-2',
  processId: 'process-1',
  typeStop: 'WORK_STOP',
  status: 'IN_PROGRESS',
  startAt: '2026-01-01T10:00:00.000Z',
  endAt: null,
  totalDuration: null,
  totalWeight: null,
} as unknown as ProductionPlanningProductionOrderPositionEvent;

describe('ProductionOrderPositionEventFormComponent — computed fields and weight', () => {
  let fixture: ComponentFixture<ProductionOrderPositionEventFormComponent>;
  let component: ProductionOrderPositionEventFormComponent;

  function setup(initial: ProductionPlanningProductionOrderPositionEvent) {
    TestBed.configureTestingModule({
      imports: [
        ProductionOrderPositionEventFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(ProductionOrderPositionEventFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', initial);
    fixture.detectChanges();
  }

  function durationElement(): HTMLElement | null {
    return fixture.nativeElement.querySelector('[data-testid="total-duration"]');
  }

  function duration(): string | undefined {
    return durationElement()?.textContent?.trim();
  }

  function dateTimePickerDisabled(inputId: string): boolean {
    const trigger: HTMLButtonElement = fixture.nativeElement.querySelector(
      `au-datetime-picker button[id="${inputId}"]`,
    );
    return trigger.disabled;
  }

  describe('status and duration are not form controls', () => {
    it('shows the duration as read-only text, not as an input', () => {
      setup(DONE_EVENT);

      expect(durationElement()?.tagName).not.toBe('INPUT');
    });

    it('has no status nor totalDuration control and never saves them', () => {
      setup(DONE_EVENT);
      let saved: Record<string, unknown> | undefined;
      component.save.subscribe((value) => (saved = value as unknown as Record<string, unknown>));

      component.submit();

      expect(Object.keys(component.signalForm())).not.toContain('status');
      expect(saved).toBeDefined();
      expect(saved).not.toHaveProperty('status');
      expect(saved).not.toHaveProperty('totalDuration');
    });
  });

  describe('duration display', () => {
    it('shows the duration of a DONE event as HH:MM:SS, derived from its dates', () => {
      setup({ ...DONE_EVENT, totalDuration: 16330 } as never);
      // 16330 s stored, but the dates span 1 h: the preview must follow the dates
      expect(duration()).toBe('01:00:00');
    });

    it('shows the empty marker for an IN_PROGRESS event', () => {
      setup(IN_PROGRESS_EVENT);

      expect(duration()).toBe('—');
    });

    it('follows endAt: moving it 10 minutes later adds 00:10:00 before saving', () => {
      setup(DONE_EVENT);

      component.signalForm.endAt().value.set('2026-01-01T11:10:00.000Z');
      fixture.detectChanges();

      expect(duration()).toBe('01:10:00');
    });

    it('follows startAt as well', () => {
      setup(DONE_EVENT);

      component.signalForm.startAt().value.set('2026-01-01T09:30:00.000Z');
      fixture.detectChanges();

      expect(duration()).toBe('01:30:00');
    });

    it('never goes below zero when endAt precedes startAt', () => {
      setup(DONE_EVENT);

      component.signalForm.endAt().value.set('2026-01-01T09:00:00.000Z');
      fixture.detectChanges();

      expect(duration()).toBe('00:00:00');
    });

    it('does not put the preview in the saved payload', () => {
      setup(DONE_EVENT);
      let saved: Record<string, unknown> | undefined;
      component.save.subscribe((value) => (saved = value as unknown as Record<string, unknown>));
      component.signalForm.endAt().value.set('2026-01-01T11:10:00.000Z');

      component.submit();

      expect(saved?.['endAt']).toBe('2026-01-01T11:10:00.000Z');
      expect(saved).not.toHaveProperty('totalDuration');
    });
  });

  describe('endAt rule', () => {
    it('is disabled and empty for an IN_PROGRESS event', () => {
      setup(IN_PROGRESS_EVENT);

      expect(component.signalForm.endAt().disabled()).toBe(true);
      expect(component.signalForm.endAt().value()).toBeNull();
      expect(dateTimePickerDisabled('endAt')).toBe(true);
      expect(dateTimePickerDisabled('startAt')).toBe(false);
    });

    it('is disabled and empty when creating an event, since only the finish action closes one', () => {
      setup(null as unknown as ProductionPlanningProductionOrderPositionEvent);
      fixture.componentRef.setInput('mode', 'new');
      fixture.detectChanges();

      expect(component.signalForm.endAt().disabled()).toBe(true);
      expect(component.signalForm.endAt().value()).toBeNull();
      expect(dateTimePickerDisabled('endAt')).toBe(true);
    });

    it('is editable for a DONE event', () => {
      setup(DONE_EVENT);

      expect(component.signalForm.endAt().disabled()).toBe(false);
      expect(dateTimePickerDisabled('endAt')).toBe(false);
    });

    it('requires startAt and endAt on a DONE event', () => {
      setup(DONE_EVENT);

      component.signalForm.startAt().value.set(null);
      component.signalForm.endAt().value.set(null);

      expect(
        component.signalForm
          .startAt()
          .errors()
          .map((e) => e.kind),
      ).toContain('required');
      expect(
        component.signalForm
          .endAt()
          .errors()
          .map((e) => e.kind),
      ).toContain('required');
    });

    it('does not require endAt on an IN_PROGRESS event', () => {
      setup(IN_PROGRESS_EVENT);

      expect(component.signalForm.endAt().errors()).toEqual([]);
    });
  });

  describe('weight in kilograms', () => {
    function weightInput(): HTMLInputElement {
      return fixture.nativeElement.querySelector('input#totalWeight');
    }

    it('shows grams as kilograms with the Kg suffix', () => {
      setup(DONE_EVENT);

      expect(weightInput().value).toBe('2.5');
      expect(weightInput().closest('hlm-input-group')?.textContent).toContain('Kg');
    });

    it('saves 1500 grams after typing 1.5 kilograms', () => {
      setup(DONE_EVENT);
      let saved: { totalWeight?: number | null } | undefined;
      component.save.subscribe((value) => (saved = value));

      weightInput().value = '1.5';
      weightInput().dispatchEvent(new Event('input'));
      component.submit();

      expect(saved?.totalWeight).toBe(1500);
    });
  });
});
