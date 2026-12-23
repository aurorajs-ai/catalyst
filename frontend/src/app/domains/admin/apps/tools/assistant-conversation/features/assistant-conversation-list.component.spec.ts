import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import {
  DataTableLayoutStore,
  DataTableViewsStore,
  NoDataTableViewsStore,
  SessionStorageDataTableLayoutStore,
} from '@aurora/components';
import { firstValueFrom, of, type Observable } from 'rxjs';
import {
  ALL_PERMISSIONS,
  configure,
  findButton,
  press,
  removeOverlays,
  root,
  settle,
  stubResizeObserver,
  textOf,
} from '../../agent/data-access/agent-manager.fixtures';
import { assistantConversationListResolver } from '../data-access/assistant-conversation.resolvers';
import AssistantConversationListComponent from './assistant-conversation-list.component';

const PERMISSIONS = [...ALL_PERMISSIONS, 'tools.assistantConversation.get'];

const TURN = {
  id: 'turn-1',
  rowId: 7,
  accountUsername: 'maria',
  lang: 'es',
  question: 'Para qué sirve?',
  citedSectionIds: [],
  agentVersion: '1.2',
};

async function setup(permissions = PERMISSIONS) {
  const snapshot: Record<string, unknown> & { data: object } = {
    data: {},
    queryParamMap: convertToParamMap({}),
  };
  configure({
    imports: [AssistantConversationListComponent],
    permissions,
    overrides: {
      ToolsPaginateAssistantConversations: () =>
        of({ data: { pagination: { total: 1, count: 1, rows: [TURN] } } }),
    },
    providers: [
      provideRouter([]),
      { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
      { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
      {
        provide: ActivatedRoute,
        useValue: { snapshot, queryParamMap: of(convertToParamMap({})) },
      },
    ],
  });
  // What the resolver of the route leaves before the screen opens.
  const resolved = TestBed.runInInjectionContext(() =>
    assistantConversationListResolver(snapshot as never, {} as never),
  ) as Observable<unknown>;
  snapshot.data = { pagination: await firstValueFrom(resolved) };
  const fixture = TestBed.createComponent(AssistantConversationListComponent);
  await settle(fixture);

  return fixture;
}

describe('AssistantConversationListComponent', () => {
  beforeEach(() => stubResizeObserver());

  afterEach(() => removeOverlays());

  it('shows the agent version of each turn', async () => {
    const fixture = await setup();

    expect(textOf(root(fixture).querySelector('thead'))).toContain('Agent version');
    expect(textOf(root(fixture).querySelector('tbody tr'))).toContain('1.2');
  });

  it('opens the test case dialog from a turn', async () => {
    const fixture = await setup();

    await press(fixture, 'Actions of turn 7');
    Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
      .find((item) => textOf(item) === 'Create test case')!
      .click();
    await settle(fixture);

    expect(document.querySelector<HTMLTextAreaElement>('#assistant-case-question')?.value).toBe(
      'Para qué sirve?',
    );
  });

  it.each(['tools.assistantConversation.get', 'tools.agentCase.load'])(
    'offers no test case without %s',
    async (missing) => {
      await setup(PERMISSIONS.filter((permission) => permission !== missing));

      expect(findButton('Actions of turn 7')).toBeNull();
    },
  );
});
