import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { injectBrnCalendarI18n } from '@spartan-ng/brain/calendar';
import { provideNativeDateAdapter } from '@spartan-ng/brain/date-time';
import { HlmCalendar } from '@spartan-ng/helm/calendar';
import { BehaviorSubject } from 'rxjs';
import { buildCalendarI18n, provideCalendarI18n } from './calendar-i18n';

/** Minimal TranslocoService: only what `provideCalendarI18n` reads. */
function translocoStub(initialLang: string) {
  const langChanges$ = new BehaviorSubject<string>(initialLang);
  return {
    langChanges$,
    getActiveLang: () => langChanges$.value,
    switchTo: (lang: string) => langChanges$.next(lang),
  };
}

describe('buildCalendarI18n', () => {
  it('derives the weekday abbreviations from the active language, not from English', () => {
    const i18n = buildCalendarI18n({ lang: signal('es'), weekStartsOn: 1 });

    const abbreviations = [0, 1, 2, 3, 4, 5, 6].map((index) => i18n.formatWeekdayName(index));

    expect(abbreviations).toEqual(['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']);
  });

  it('derives the long weekday, month and header texts from the active language', () => {
    const i18n = buildCalendarI18n({ lang: signal('es'), weekStartsOn: 1 });

    expect(i18n.labelWeekday(1)).toBe('lunes');
    expect(i18n.months()[8]).toBe('septiembre');
    expect(i18n.months()).toHaveLength(12);
    expect(new Set(i18n.months()).size).toBe(12);
    expect(i18n.formatMonth(8)).toBe('sept');
    expect(i18n.formatHeader(8, 2026)).toBe('septiembre de 2026');
    expect(i18n.formatYear(2026)).toBe('2026');
  });

  it('derives the previous and next month labels from the active language', () => {
    const i18n = buildCalendarI18n({ lang: signal('es'), weekStartsOn: 1 });

    expect(i18n.labelPrevious()).toBe('el mes pasado');
    expect(i18n.labelNext()).toBe('el próximo mes');
  });

  it('follows a change of the active language without rebuilding the config', () => {
    const lang = signal('es');
    const i18n = buildCalendarI18n({ lang, weekStartsOn: 1 });
    expect(i18n.formatWeekdayName(1)).toBe('lun');

    lang.set('en');

    expect(i18n.formatWeekdayName(1)).toBe('Mon');
    expect(i18n.labelWeekday(1)).toBe('Monday');
  });

  it('takes the first day of the week from weekStartsOn, whatever the language', () => {
    const lang = signal('en');

    expect(buildCalendarI18n({ lang, weekStartsOn: 1 }).firstDayOfWeek()).toBe(1);
    expect(buildCalendarI18n({ lang, weekStartsOn: 0 }).firstDayOfWeek()).toBe(0);
    expect(buildCalendarI18n({ lang, weekStartsOn: 6 }).firstDayOfWeek()).toBe(6);
  });
});

describe('provideCalendarI18n', () => {
  function setup(weekStartsOn: 0 | 1 | 2 | 3 | 4 | 5 | 6, lang: string) {
    const transloco = translocoStub(lang);
    TestBed.configureTestingModule({
      providers: [
        { provide: TranslocoService, useValue: transloco },
        provideCalendarI18n(weekStartsOn),
        provideNativeDateAdapter(),
      ],
    });
    return transloco;
  }

  function weekdayHeaders(): string[] {
    const fixture = TestBed.createComponent(HlmCalendar);
    fixture.detectChanges();
    const headers = fixture.nativeElement.querySelectorAll('thead th') as NodeListOf<HTMLElement>;
    return Array.from(headers).map((th) => th.textContent?.trim() ?? '');
  }

  it('renders the weekday header in the active language', () => {
    setup(1, 'es');

    expect(weekdayHeaders()).not.toContain('Mo');
    expect(weekdayHeaders()).toEqual(['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']);
  });

  it('starts the week on the day declared by weekStartsOn', () => {
    setup(1, 'es');
    expect(weekdayHeaders()[0]).toBe('lun');

    TestBed.resetTestingModule();
    setup(0, 'es');
    expect(weekdayHeaders()[0]).toBe('dom');

    TestBed.resetTestingModule();
    setup(3, 'es');
    expect(weekdayHeaders()).toEqual(['mié', 'jue', 'vie', 'sáb', 'dom', 'lun', 'mar']);
  });

  it('does not let the language decide the first day of the week', () => {
    setup(1, 'en');

    expect(weekdayHeaders()[0]).toBe('Mon');
  });

  it('updates an already rendered calendar when the panel language changes', () => {
    const transloco = setup(1, 'es');
    const fixture = TestBed.createComponent(HlmCalendar);
    fixture.detectChanges();
    const first = () =>
      (fixture.nativeElement.querySelector('thead th') as HTMLElement).textContent?.trim();
    expect(first()).toBe('lun');

    transloco.switchTo('en');
    fixture.detectChanges();

    expect(first()).toBe('Mon');
  });

  it('registers a single Spartan i18n service that every calendar injects', () => {
    setup(1, 'es');

    const first = TestBed.runInInjectionContext(() => injectBrnCalendarI18n());
    const second = TestBed.runInInjectionContext(() => injectBrnCalendarI18n());

    expect(first).toBe(second);
    expect(first.config().firstDayOfWeek()).toBe(1);
  });
});
