import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { CurrentAccountService } from '@aurora';
import { Apollo } from 'apollo-angular';
import { Subject, throwError } from 'rxjs';
import { RulesEngineDefinitionEditor } from '../ui/rules-engine-definition-editor.component';
import RulesEngineDefinitionDetailPage from './rules-engine-definition-detail.page';
import {
  ROWS,
  STRUCTURE,
  button,
  byLabel,
  clickByTestId,
  createBackend,
  createPermissions,
  dialog,
  echoSaved,
  pressInDialog,
  root,
  settle,
  translocoTesting,
  type Handler,
} from './rules-engine-definition-panel.fixtures';

const LIST = ['/automation/rules-engine-definition'];

async function setup(
  options: {
    id?: string;
    entityId?: string;
    permissions?: string[];
    overrides?: Record<string, Handler>;
  } = {},
) {
  const backend = createBackend();
  const { account } = createPermissions(options.permissions);
  const navigate = vi.fn();

  Object.assign(backend.overrides, options.overrides);
  TestBed.configureTestingModule({
    imports: [RulesEngineDefinitionDetailPage, translocoTesting()],
    providers: [
      { provide: Apollo, useValue: backend.apollo },
      { provide: CurrentAccountService, useValue: account },
      { provide: Router, useValue: { navigate } },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            paramMap: convertToParamMap(options.id ? { id: options.id } : {}),
            queryParamMap: convertToParamMap(
              options.entityId ? { entityId: options.entityId } : {},
            ),
          },
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(RulesEngineDefinitionDetailPage);

  await settle(fixture);

  return { fixture, backend, navigate };
}

async function typeName(fixture: ReturnType<typeof TestBed.createComponent>, name: string) {
  const input = byLabel(fixture, 'Name');

  input.value = name;
  input.dispatchEvent(new Event('input'));
  await settle(fixture);
}

function saveButton(fixture: ReturnType<typeof TestBed.createComponent>): HTMLButtonElement {
  return root(fixture).querySelector<HTMLButtonElement>('[data-testid="save"]')!;
}

describe('RulesEngineDefinitionDetailPage', () => {
  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((container) => container.remove());
  });

  describe('loading', () => {
    it('loads an existing definition by id and the catalog of its entity', async () => {
      const { fixture, backend } = await setup({ id: 'd-1' });

      expect(
        backend.callsOf('AutomationGetRulesEngineDefinitionsForPanel')[0].variables.query.where,
      ).toEqual({ id: { eq: 'd-1' } });
      expect(backend.callsOf('AutomationGetRulesEngineFields')[0].variables.query.where).toEqual({
        entityId: { eq: 'e-1' },
      });
      expect(root(fixture).querySelector('h1')!.textContent).toContain('Routing');
      expect(byLabel(fixture, 'Name').value).toBe('Routing');
    });

    it('starts an empty definition of the entity in the query parameter', async () => {
      const { fixture, backend } = await setup({ entityId: 'e-2' });

      expect(backend.callsOf('AutomationGetRulesEngineDefinitionsForPanel')).toHaveLength(0);
      expect(backend.callsOf('AutomationGetRulesEngineFields')[0].variables.query.where).toEqual({
        entityId: { eq: 'e-2' },
      });
      expect(root(fixture).querySelector('h1')!.textContent).toContain('New definition');
      expect(byLabel(fixture, 'Name').value).toBe('');
    });

    it('shows the structure and the rules as two blocks', async () => {
      const { fixture } = await setup({ id: 'd-1' });

      expect(
        Array.from(root(fixture).querySelectorAll('section[data-block]')).map((block) =>
          block.getAttribute('data-block'),
        ),
      ).toEqual(['structure', 'rules']);
    });
  });

  describe('save', () => {
    it('sends one mutation with the whole definition, the rows order included, and blocks a second', async () => {
      const pending = new Subject<unknown>();
      const { fixture, backend } = await setup({
        id: 'd-1',
        overrides: { AutomationSaveRulesEngineDefinition: () => pending },
      });

      await typeName(fixture, 'Routing v2');
      button(fixture, 'Move row 1 later')!.click();
      await settle(fixture);
      await clickByTestId(fixture, 'save');

      const editor = fixture.debugElement.query(By.directive(RulesEngineDefinitionEditor));

      expect(saveButton(fixture).disabled).toBe(true);

      // The editor disables its own button; the page must hold the line on its own too.
      editor.triggerEventHandler('save', editor.componentInstance.draft());
      await settle(fixture);

      const calls = backend.callsOf('AutomationSaveRulesEngineDefinition');

      expect(calls).toHaveLength(1);
      expect(calls[0].variables.payload).toMatchObject({
        id: 'd-1',
        entityId: 'e-1',
        name: 'Routing v2',
      });
      expect(calls[0].variables.payload.rows.map((saved: { id: string }) => saved.id)).toEqual([
        'r-2',
        'r-1',
        'r-3',
      ]);

      pending.next({
        data: { automationSaveRulesEngineDefinition: echoSaved(calls[0].variables.payload) },
      });
      pending.complete();
      await settle(fixture);
    });

    it('returns to the list with the same entity after a successful save, without asking', async () => {
      const { fixture, navigate } = await setup({ id: 'd-1' });

      await typeName(fixture, 'Routing v2');
      await clickByTestId(fixture, 'save');

      expect(navigate).toHaveBeenCalledTimes(1);
      expect(navigate).toHaveBeenCalledWith(LIST, { queryParams: { entityId: 'e-1' } });
      expect(await fixture.componentInstance.canLeave()).toBe(true);
      expect(dialog()).toBeNull();
    });

    it('saves a new definition under a client-generated id for the chosen entity', async () => {
      const { fixture, backend, navigate } = await setup({ entityId: 'e-1' });

      await typeName(fixture, 'Brand new');
      await clickByTestId(fixture, 'save');

      const payload = backend.callsOf('AutomationSaveRulesEngineDefinition')[0].variables.payload;

      expect(payload).toMatchObject({ entityId: 'e-1', name: 'Brand new', columns: [], rows: [] });
      expect(payload.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(navigate).toHaveBeenCalledWith(LIST, { queryParams: { entityId: 'e-1' } });
    });

    it('stays on the detail and keeps the edits when the server rejects the save', async () => {
      const { fixture, navigate } = await setup({
        id: 'd-1',
        overrides: {
          AutomationSaveRulesEngineDefinition: () => throwError(() => new Error('rejected')),
        },
      });

      await typeName(fixture, 'Routing v2');
      await clickByTestId(fixture, 'save');

      expect(navigate).not.toHaveBeenCalled();
      expect(byLabel(fixture, 'Name').value).toBe('Routing v2');
      expect(saveButton(fixture).disabled).toBe(false);

      // The edits still count as unsaved.
      void fixture.componentInstance.canLeave();
      await settle(fixture);
      expect(dialog()).not.toBeNull();
    });
  });

  describe('leaving', () => {
    it('lets the user leave without asking while nothing changed', async () => {
      const { fixture } = await setup({ id: 'd-1' });

      expect(await fixture.componentInstance.canLeave()).toBe(true);
      expect(dialog()).toBeNull();
    });

    it('asks before leaving with unsaved edits and honors both answers', async () => {
      const { fixture } = await setup({ id: 'd-1' });

      await typeName(fixture, 'Routing v2');

      const stay = fixture.componentInstance.canLeave();

      await settle(fixture);
      expect(dialog()).not.toBeNull();
      await pressInDialog(fixture, 'Keep editing');
      expect(await stay).toBe(false);

      const leave = fixture.componentInstance.canLeave();

      await settle(fixture);
      await pressInDialog(fixture, 'Leave without saving');
      expect(await leave).toBe(true);
    });

    it('asks before leaving after toggling the stops-here switch of a stored row', async () => {
      const { fixture } = await setup({ id: 'd-1' });

      (
        root(fixture).querySelector('[role="switch"][aria-label="Row 1 stops here"]') as HTMLElement
      ).click();
      await settle(fixture);

      void fixture.componentInstance.canLeave();
      await settle(fixture);

      expect(dialog()).not.toBeNull();
    });

    it('asks before a new definition with a typed name is abandoned', async () => {
      const { fixture } = await setup({ entityId: 'e-1' });

      await typeName(fixture, 'Draft');
      void fixture.componentInstance.canLeave();
      await settle(fixture);

      expect(dialog()).not.toBeNull();
    });

    it('goes back to the list of the same entity with the Back button', async () => {
      const { fixture, navigate } = await setup({ id: 'd-1' });

      await clickByTestId(fixture, 'back');

      expect(navigate).toHaveBeenCalledWith(LIST, { queryParams: { entityId: 'e-1' } });
    });
  });

  describe('definition not available', () => {
    const MESSAGE = 'This definition does not exist or is no longer available.';

    async function expectNotFoundWithWorkingBack(
      fixture: ReturnType<typeof TestBed.createComponent>,
      navigate: ReturnType<typeof vi.fn>,
    ) {
      expect(root(fixture).querySelector('[data-testid="not-found"]')!.textContent).toContain(
        MESSAGE,
      );
      expect(root(fixture).querySelector('h1')!.textContent).not.toContain('Untitled');

      await clickByTestId(fixture, 'back');

      expect(navigate).toHaveBeenCalledWith(LIST);
    }

    it('shows the not-found message and a working Back when the id matches no definition', async () => {
      const { fixture, navigate } = await setup({ id: 'gone' });

      await expectNotFoundWithWorkingBack(fixture, navigate);
    });

    it('shows the not-found message and a working Back when the load fails', async () => {
      const { fixture, navigate } = await setup({
        id: 'd-1',
        overrides: {
          AutomationGetRulesEngineDefinitionsForPanel: () => throwError(() => new Error('boom')),
        },
      });

      await expectNotFoundWithWorkingBack(fixture, navigate);
    });
  });

  describe('permissions', () => {
    it('locks the structure and keeps the rows with only the rows permission', async () => {
      const { fixture } = await setup({ id: 'd-1', permissions: [ROWS] });

      expect(byLabel(fixture, 'Name').disabled).toBe(true);
      expect(
        root(fixture).querySelector<HTMLButtonElement>('[data-testid="add-condition"]')!.disabled,
      ).toBe(true);
      expect(
        root(fixture).querySelector<HTMLButtonElement>('[data-testid="add-row"]')!.disabled,
      ).toBe(false);
      expect(saveButton(fixture).disabled).toBe(false);
    });

    it('locks the rows and keeps the structure with only the structure permission', async () => {
      const { fixture } = await setup({ id: 'd-1', permissions: [STRUCTURE] });

      expect(byLabel(fixture, 'Name').disabled).toBe(false);
      expect(
        root(fixture).querySelector<HTMLButtonElement>('[data-testid="add-row"]')!.disabled,
      ).toBe(true);
    });

    it('is read-only, with Save disabled, without either permission', async () => {
      const { fixture } = await setup({ id: 'd-1', permissions: [] });

      expect(byLabel(fixture, 'Name').disabled).toBe(true);
      expect(saveButton(fixture).disabled).toBe(true);
    });
  });
});
