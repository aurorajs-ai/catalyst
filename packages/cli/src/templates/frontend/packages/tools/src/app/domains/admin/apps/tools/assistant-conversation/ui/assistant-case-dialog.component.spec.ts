import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import {
  answered,
  configure,
  fill,
  findButton,
  press,
  refused,
  removeOverlays,
  settle,
  stubResizeObserver,
  textOf,
  type Handler,
} from '../../agent/data-access/agent-manager.fixtures';
import { AssistantCaseDialogComponent } from './assistant-case-dialog.component';

vi.mock('@spartan-ng/brain/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const TURN = {
  id: 'turn-1',
  rowId: 7,
  lang: 'es',
  question: 'Para qué sirve la pantalla de claves de Ana?',
  citedSectionIds: ['tools.key-value.intro'],
};

const MANUAL: Record<string, Handler> = {
  ManualIndex: answered({
    manualIndex: [
      {
        __typename: 'ManualIndexChapter',
        id: 'tools.key-value',
        title: 'Claves',
        route: '/tools/key-value',
        actions: [],
        tour: null,
      },
    ],
  }),
  ManualChapter: answered({
    manualChapter: {
      __typename: 'ManualChapter',
      id: 'tools.key-value',
      title: 'Claves',
      sections: [
        { __typename: 'ManualSection', id: 'tools.key-value.intro', title: 'Claves', html: '' },
        { __typename: 'ManualSection', id: 'tools.key-value.crear', title: 'Crear', html: '' },
      ],
    },
  }),
};

async function setup(overrides: Record<string, Handler> = {}) {
  const backend = configure({
    imports: [AssistantCaseDialogComponent],
    overrides: {
      ...MANUAL,
      ToolsCreateAssistantCaseForConversations: answered({
        toolsCreateAssistantCaseAssistantConversation: 'case-9',
      }),
      ...overrides,
    },
  });
  const fixture = TestBed.createComponent(AssistantCaseDialogComponent);
  fixture.componentRef.setInput('turn', TURN);
  await settle(fixture);

  return { fixture, backend };
}

type Fixture = Awaited<ReturnType<typeof setup>>['fixture'];

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
const field = <T extends HTMLElement>(selector: string) => dialog().querySelector<T>(selector)!;
const sections = () =>
  Array.from(dialog().querySelectorAll('[data-testid="sections"] li')).map(textOf);

async function choose(fixture: Fixture, selector: string, value: string) {
  const select = field<HTMLSelectElement>(selector);
  select.value = value;
  select.dispatchEvent(new Event('change'));
  await settle(fixture);
}

async function complete(fixture: Fixture) {
  await fill(fixture, '#assistant-case-name', 'keys-purpose');
  await fill(fixture, '#assistant-case-route', '/tools/key-value');
  await choose(fixture, '#assistant-case-coverage', 'PARTIAL');
}

const save = () => findButton('Create test case', dialog())!;

describe('AssistantCaseDialogComponent', () => {
  beforeEach(() => stubResizeObserver());

  afterEach(() => removeOverlays());

  it('starts with the question and the cited sections of the turn, and asks to clean it', async () => {
    await setup();

    expect(field<HTMLTextAreaElement>('#assistant-case-question').value).toBe(TURN.question);
    expect(sections()).toEqual(['tools.key-value.intro']);
    expect(textOf(dialog())).toContain('Remove names and other personal data');
  });

  it('cannot be saved until name, route and coverage are given', async () => {
    const { fixture } = await setup();

    expect(save().disabled).toBe(true);
    await fill(fixture, '#assistant-case-name', 'keys-purpose');
    await fill(fixture, '#assistant-case-route', '/tools/key-value');
    expect(save().disabled).toBe(true);
    await choose(fixture, '#assistant-case-coverage', 'ANSWERED');

    expect(save().disabled).toBe(false);
  });

  it('sends the edited question and the chosen sections of the manual of the turn', async () => {
    const { fixture, backend } = await setup();

    await complete(fixture);
    await fill(fixture, '#assistant-case-question', 'Para qué sirve la pantalla de claves?');
    await press(fixture, 'Remove section tools.key-value.intro', dialog());
    await choose(fixture, '#assistant-case-chapter', 'tools.key-value');
    await choose(fixture, '#assistant-case-section', 'tools.key-value.crear');
    await press(fixture, 'Add section', dialog());
    save().click();
    await settle(fixture);

    expect(backend.callsOf('ManualIndex')[0].variables).toEqual({ lang: 'es' });
    expect(backend.callsOf('ManualChapter')[0].variables).toEqual({
      lang: 'es',
      id: 'tools.key-value',
    });
    expect(backend.callsOf('ToolsCreateAssistantCaseForConversations')[0].variables).toEqual({
      payload: {
        turnId: 'turn-1',
        name: 'keys-purpose',
        question: 'Para qué sirve la pantalla de claves?',
        route: '/tools/key-value',
        coverage: 'PARTIAL',
        citedSectionIds: ['tools.key-value.crear'],
      },
    });
    expect(fixture.componentInstance.turn()).toBeNull();
  });

  it('names the introduction of a chapter as such', async () => {
    const { fixture } = await setup();

    await choose(fixture, '#assistant-case-chapter', 'tools.key-value');

    expect(
      Array.from(field('#assistant-case-section').querySelectorAll('option')).map(textOf),
    ).toEqual(['', 'Introduction', 'Crear']);
  });

  it('shows the refusal of the API and stays open', async () => {
    const { fixture } = await setup({
      // This refusal of the API has no translation key, only its message.
      ToolsCreateAssistantCaseForConversations: refused('', 'The name is taken', {
        translation: undefined,
      }),
    });

    await complete(fixture);
    save().click();
    await settle(fixture);

    expect(textOf(field('[role="alert"]'))).toBe('The name is taken');
    expect(fixture.componentInstance.turn()).not.toBeNull();
  });
});
