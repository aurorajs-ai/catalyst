import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { GuidedActionRunner } from '@aurora/modules/guided-action';
import { ManualHelpService, ManualService } from '@aurora/modules/manual';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import enCatalog from '../../../../public/i18n/command-palette/en.json';
import esCatalog from '../../../../public/i18n/command-palette/es.json';
import { CommandPaletteAssistant } from './command-palette-assistant';
import { CommandPaletteNavigation } from './command-palette-navigation';
import { CommandPaletteTrigger } from './command-palette-trigger.component';
import { CommandPalette } from './command-palette.component';
import { CommandPaletteService } from './command-palette.service';

/** Renders the trigger and the open palette with the REAL catalogs of the scope. */
function render(lang: 'en' | 'es') {
  Element.prototype.scrollIntoView ??= () => undefined;
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { en: { 'command-palette': enCatalog }, es: { 'command-palette': esCatalog } },
        translocoConfig: { defaultLang: lang, availableLangs: ['en', 'es'] },
      }),
    ],
    providers: [
      { provide: Apollo, useValue: { query: () => of({ data: { manualSearch: [] } }) } },
      { provide: Router, useValue: { url: '/hr', navigateByUrl: vi.fn() } },
      { provide: GuidedActionRunner, useValue: { run: vi.fn() } },
      { provide: ManualHelpService, useValue: { openHelp: vi.fn() } },
      {
        provide: ManualService,
        useValue: {
          index: signal([]),
          actions: signal([]),
          chapterForRoute: () => null,
          actionsForChapter: () => [],
        },
      },
      { provide: CommandPaletteNavigation, useValue: { entries: signal([]) } },
      {
        provide: CommandPaletteAssistant,
        useValue: { isAvailable: signal(true), ask: vi.fn() },
      },
    ],
  });
  const trigger = TestBed.createComponent(CommandPaletteTrigger);
  const palette = TestBed.createComponent(CommandPalette);
  trigger.detectChanges();
  TestBed.inject(CommandPaletteService).open();
  palette.detectChanges();
  return { trigger, palette };
}

async function typeText(text: string): Promise<void> {
  const input = document.body.querySelector('input[data-slot="command-input"]') as HTMLInputElement;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

afterEach(() => {
  document.body.querySelectorAll('.cdk-overlay-container').forEach((element) => element.remove());
});

describe('command-palette i18n scope', () => {
  it('has the same keys in Spanish and English', () => {
    const keys = (value: unknown, prefix = ''): string[] =>
      Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
        typeof child === 'object' && child !== null
          ? keys(child, `${prefix}${key}.`)
          : [`${prefix}${key}`],
      );

    expect(keys(esCatalog).sort()).toEqual(keys(enCatalog).sort());
  });

  it.each([
    ['en', 'Search…', 'Type an action, a screen or a question…', 'Ask the assistant: “clave”'],
    [
      'es',
      'Buscar…',
      'Escribe una acción, una pantalla o una pregunta…',
      'Preguntar al asistente: «clave»',
    ],
  ] as const)('renders the %s labels', async (lang, trigger, placeholder, ask) => {
    const { trigger: triggerFixture, palette } = render(lang);

    expect(triggerFixture.nativeElement.textContent).toContain(trigger);

    await palette.whenStable();
    palette.detectChanges();
    expect(
      document.body.querySelector('input[data-slot="command-input"]')!.getAttribute('placeholder'),
    ).toBe(placeholder);

    await typeText('clave');
    await palette.whenStable();
    palette.detectChanges();
    expect(document.body.textContent).toContain(ask);
  });
});
