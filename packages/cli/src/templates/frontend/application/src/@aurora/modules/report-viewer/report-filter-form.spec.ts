import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ReportFilterFormComponent } from './report-filter-form.component';
import type { AppliedFilters, FilterDescriptor } from './report-viewer.types';

/** Wrapper host to capture emitted events. */
@Component({
  template: `
    <au-report-filter-form
      [filterDescriptors]="descriptors()"
      (filtersChange)="lastFilters = $event"
    />
  `,
  imports: [ReportFilterFormComponent],
})
class TestHostComponent {
  descriptors = signal<FilterDescriptor[]>([]);
  lastFilters: AppliedFilters | null = null;
}

describe('ReportFilterFormComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        TestHostComponent,
        ReactiveFormsModule,
        TranslocoTestingModule.forRoot({
          langs: { en: { reporting: { Apply: 'Apply' } }, es: { reporting: { Apply: 'Aplicar' } } },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  // ── Renders one control per FilterDescriptor ─────────────────────────────

  describe('control rendering', () => {
    it('renders one control per FilterDescriptor', () => {
      host.descriptors.set([
        { field: 'date', label: 'Fecha', widget: 'date-range' },
        {
          field: 'status',
          label: 'Estado',
          widget: 'select',
          options: [{ value: 'a', label: 'A' }],
        },
        { field: 'name', label: 'Nombre', widget: 'text' },
      ]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      // Each control group is wrapped in a [data-field] attribute
      const controlGroups = compiled.querySelectorAll('[data-field]');
      expect(controlGroups.length).toBe(3);
    });

    it('renders a text input for text widget', () => {
      host.descriptors.set([{ field: 'name', label: 'Nombre', widget: 'text' }]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const input = compiled.querySelector('input[type="text"]');
      expect(input).toBeTruthy();
    });

    it('renders no controls when descriptors are empty', () => {
      host.descriptors.set([]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const controlGroups = compiled.querySelectorAll('[data-field]');
      expect(controlGroups.length).toBe(0);
    });
  });

  // ── Emits filtersChange ───────────────────────────────────────────────────

  describe('filter emission', () => {
    it('emits filtersChange with field values when Apply button is clicked', async () => {
      host.descriptors.set([{ field: 'name', label: 'Nombre', widget: 'text' }]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const input = compiled.querySelector('input[type="text"]') as HTMLInputElement;
      input.value = 'foo';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const applyBtn = compiled.querySelector('[data-testid="apply-btn"]') as HTMLButtonElement;
      applyBtn.click();
      fixture.detectChanges();

      expect(host.lastFilters).toBeTruthy();
      expect((host.lastFilters as Record<string, unknown>)['name']).toBe('foo');
    });

    it('emits an object with the field key set to empty string when no value is entered', () => {
      host.descriptors.set([{ field: 'name', label: 'Nombre', widget: 'text' }]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const applyBtn = compiled.querySelector('[data-testid="apply-btn"]') as HTMLButtonElement;
      applyBtn.click();
      fixture.detectChanges();

      // filtersChange MUST emit an object; the 'name' key must be present (empty string = unset).
      expect(host.lastFilters).not.toBeNull();
      expect(typeof host.lastFilters).toBe('object');
      expect(Object.keys(host.lastFilters as object)).toContain('name');
    });
  });

  // ── Reactive to descriptor changes ────────────────────────────────────────

  describe('reactivity', () => {
    it('re-renders when filterDescriptors input changes', () => {
      host.descriptors.set([{ field: 'name', label: 'Nombre', widget: 'text' }]);
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelectorAll('[data-field]').length).toBe(1);

      host.descriptors.set([
        { field: 'name', label: 'Nombre', widget: 'text' },
        { field: 'status', label: 'Estado', widget: 'text' },
      ]);
      fixture.detectChanges();
      expect(compiled.querySelectorAll('[data-field]').length).toBe(2);
    });
  });
  // ── Label to control association, resolved by the HlmField system ─────────

  describe('label association', () => {
    const forOf = (field: string) =>
      (fixture.nativeElement as HTMLElement)
        .querySelector(`[data-field="${field}"] label`)
        ?.getAttribute('for');

    it('associates a text label with its input', () => {
      host.descriptors.set([{ field: 'name', label: 'Nombre', widget: 'text' }]);
      fixture.detectChanges();

      expect(forOf('name')).toBe('name');
    });

    it('associates a select label with its select', () => {
      host.descriptors.set([
        {
          field: 'status',
          label: 'Estado',
          widget: 'select',
          options: [{ value: 'a', label: 'A' }],
        },
      ]);
      fixture.detectChanges();

      expect(forOf('status')).toBe('status');
    });

    it('points a date-range label at the "from" input, never at a phantom id', () => {
      host.descriptors.set([{ field: 'date', label: 'Fecha', widget: 'date-range' }]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const target = forOf('date');
      // The range renders `date_from` and `date_to`; nothing owns the bare `date`,
      // so the label must resolve to a control that actually exists.
      expect(compiled.querySelector(`#${target}`)).toBeTruthy();
      expect(target).toBe('date_from');
    });
  });
});
