import { AutomationFindRulesEngineActionTypeService } from '@app/automation/rules-engine-action-type/index.js';
import { AutomationFindRulesEngineFieldService } from '@app/automation/rules-engine-field/index.js';
import {
  AutomationRulesEngineRegistryService,
  AutomationRulesEngineStateCodeOptionsService,
} from '@app/automation/shared/index.js';
import type {
  AutomationRulesEngineEntityDeclaration,
  AutomationRulesEngineOptionsResolver,
} from '@bridges/automation/rules-engine/index.js';
import { BadRequestException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AutomationFindRulesEngineEntityByIdService } from '../find/automation-find-rules-engine-entity-by-id.service.js';
import { AutomationGetOptionsRulesEngineEntityHandler } from './automation-get-options-rules-engine-entity.handler.js';

const ENTITY = { id: 'e-1', entityType: 'FixtureStatefulItem' };

const partners = [
  { code: 'P-1', label: 'Acme' },
  { code: 'P-2', label: 'Contoso' },
  { code: 'P-3', label: 'Acme Logistics' },
];

/** A resolver that, like a real one, leaks an extra key unless the handler strips it. */
const partnerResolver: AutomationRulesEngineOptionsResolver = vi.fn(async (query) =>
  partners
    .filter((partner) => !query.codes || query.codes.includes(partner.code))
    .filter(
      (partner) =>
        !query.search || partner.label.toLowerCase().includes(query.search.toLowerCase()),
    )
    .map((partner) => ({ ...partner, internalId: 'secret' })),
);

function declaration(
  overrides: Partial<AutomationRulesEngineEntityDeclaration> = {},
): AutomationRulesEngineEntityDeclaration {
  return {
    entityType: 'FixtureStatefulItem',
    label: 'Items',
    fields: [
      { code: 'CODE', label: 'Code', valueType: 'TEXT', resolve: () => 'A-1' },
      {
        code: 'PARTNER',
        label: 'Partner',
        valueType: 'REFERENCE',
        options: partnerResolver,
        resolve: () => 'P-1',
      },
    ],
    actions: [
      {
        code: 'ASSOCIATE_PARTNER',
        label: 'Associate partner',
        parameters: [
          {
            code: 'partnerCode',
            label: 'Partner',
            type: 'REFERENCE',
            required: true,
            options: partnerResolver,
          },
          { code: 'note', label: 'Note', type: 'TEXT', required: false },
        ],
        execute: async () => {},
      },
      { code: 'FAIL', label: 'Fail', execute: async () => {} },
    ],
    ...overrides,
  };
}

describe('AutomationGetOptionsRulesEngineEntityHandler', () => {
  const findEntityByIdService = { main: vi.fn() };
  const findFieldService = { main: vi.fn() };
  const findActionTypeService = { main: vi.fn() };
  const stateCodeOptionsService = { main: vi.fn() };
  let handler: AutomationGetOptionsRulesEngineEntityHandler;

  /** A catalog table holding `codes` for entity `e-1` only. */
  const catalogOf =
    (...codes: string[]) =>
    async ({ where }: { where: { entityId: { eq: string }; code: { eq: string } } }) =>
      where.entityId.eq === 'e-1' && codes.includes(where.code.eq)
        ? { id: `row-${where.code.eq}`, code: where.code.eq }
        : null;

  async function badRequest(promise: Promise<unknown>): Promise<Record<string, unknown>> {
    const error = await promise.then(
      () => {
        throw new Error('expected a rejection');
      },
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(BadRequestException);

    return (error as BadRequestException).getResponse() as Record<string, unknown>;
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    findEntityByIdService.main.mockResolvedValue(ENTITY);
    findFieldService.main.mockImplementation(catalogOf('CODE', 'PARTNER'));
    findActionTypeService.main.mockImplementation(
      catalogOf('ASSOCIATE_PARTNER', 'FAIL', 'MOVE_TO_STATE'),
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationGetOptionsRulesEngineEntityHandler,
        AutomationRulesEngineRegistryService,
        { provide: AutomationFindRulesEngineEntityByIdService, useValue: findEntityByIdService },
        { provide: AutomationFindRulesEngineFieldService, useValue: findFieldService },
        { provide: AutomationFindRulesEngineActionTypeService, useValue: findActionTypeService },
        {
          provide: AutomationRulesEngineStateCodeOptionsService,
          useValue: stateCodeOptionsService,
        },
      ],
    }).compile();

    handler = moduleRef.get(AutomationGetOptionsRulesEngineEntityHandler);
    moduleRef.get(AutomationRulesEngineRegistryService).registerEntity(declaration());
  });

  describe('field target', () => {
    it('returns the options of the field resolver as code and label only', async () => {
      const options = await handler.main({
        entityId: 'e-1',
        fieldCode: 'PARTNER',
        search: 'acme',
      });

      expect(options).toEqual([
        { code: 'P-1', label: 'Acme' },
        { code: 'P-3', label: 'Acme Logistics' },
      ]);
      expect(partnerResolver).toHaveBeenCalledWith({ search: 'acme', codes: undefined, limit: 50 });
    });

    it('resolves exactly the stored codes it is given', async () => {
      await expect(
        handler.main({ entityId: 'e-1', fieldCode: 'PARTNER', codes: ['P-2'] }),
      ).resolves.toEqual([{ code: 'P-2', label: 'Contoso' }]);
    });

    it('answers an empty code list without asking the resolver', async () => {
      await expect(
        handler.main({ entityId: 'e-1', fieldCode: 'PARTNER', codes: [] }),
      ).resolves.toEqual([]);
      expect(partnerResolver).not.toHaveBeenCalled();
    });

    it('truncates at 50 options even when the resolver ignores the limit', async () => {
      vi.mocked(partnerResolver).mockResolvedValueOnce(
        Array.from({ length: 60 }, (_, index) => ({ code: `C-${index}`, label: `L-${index}` })),
      );

      const options = await handler.main({ entityId: 'e-1', fieldCode: 'PARTNER' });

      expect(options).toHaveLength(50);
      expect(options[49]).toEqual({ code: 'C-49', label: 'L-49' });
    });

    it('looks the field up in THE entity of the request', async () => {
      await handler.main({ entityId: 'e-1', fieldCode: 'PARTNER' });

      expect(findFieldService.main.mock.calls[0][0]).toEqual({
        where: { entityId: { eq: 'e-1' }, code: { eq: 'PARTNER' } },
      });
    });
  });

  describe('action parameter target', () => {
    it('returns the options of the parameter resolver', async () => {
      await expect(
        handler.main({
          entityId: 'e-1',
          actionTypeCode: 'ASSOCIATE_PARTNER',
          parameterCode: 'partnerCode',
          search: 'contoso',
        }),
      ).resolves.toEqual([{ code: 'P-2', label: 'Contoso' }]);
    });

    it('answers MOVE_TO_STATE stateCode with the states of the entity machine', async () => {
      stateCodeOptionsService.main.mockResolvedValue([{ code: 'READY', label: 'Ready' }]);
      const bound = await bootHandlerWith(
        declaration({
          stateMachines: [
            { field: 'stateId', readStateId: () => 's', writeStateId: async () => {} },
          ],
        }),
      );

      await expect(
        bound.main({
          entityId: 'e-1',
          actionTypeCode: 'MOVE_TO_STATE',
          parameterCode: 'stateCode',
          search: 'rea',
        }),
      ).resolves.toEqual([{ code: 'READY', label: 'Ready' }]);
      expect(stateCodeOptionsService.main).toHaveBeenCalledWith(
        'FixtureStatefulItem',
        ['stateId'],
        {
          search: 'rea',
          codes: undefined,
          limit: 50,
        },
      );
    });
  });

  describe('rejections, each a translated 400', () => {
    const keyOf = async (promise: Promise<unknown>) => (await badRequest(promise)).translation;

    it.each([
      ['no target', {}],
      ['a field and an action type', { fieldCode: 'PARTNER', actionTypeCode: 'FAIL' }],
      ['a field and a parameter', { fieldCode: 'PARTNER', parameterCode: 'x' }],
      ['an action type without parameter', { actionTypeCode: 'ASSOCIATE_PARTNER' }],
      ['a parameter without action type', { parameterCode: 'partnerCode' }],
    ])('rejects %s: exactly one target is required', async (_name, target) => {
      await expect(keyOf(handler.main({ entityId: 'e-1', ...target }))).resolves.toBe(
        'automation.error.rulesEngineOptionsTargetInvalid',
      );
      expect(partnerResolver).not.toHaveBeenCalled();
    });

    it('rejects an unknown entity', async () => {
      findEntityByIdService.main.mockResolvedValue(null);

      await expect(keyOf(handler.main({ entityId: 'nope', fieldCode: 'PARTNER' }))).resolves.toBe(
        'automation.error.rulesEngineOptionsEntityUnknown',
      );
    });

    it('rejects a field code that the entity does not have', async () => {
      await expect(keyOf(handler.main({ entityId: 'e-1', fieldCode: 'OTHER' }))).resolves.toBe(
        'automation.error.rulesEngineOptionsFieldUnknown',
      );
    });

    it('rejects an action type that the entity does not have', async () => {
      await expect(
        keyOf(handler.main({ entityId: 'e-1', actionTypeCode: 'OTHER', parameterCode: 'x' })),
      ).resolves.toBe('automation.error.rulesEngineOptionsActionTypeUnknown');
    });

    it('rejects a parameter that the action does not declare', async () => {
      await expect(
        keyOf(handler.main({ entityId: 'e-1', actionTypeCode: 'FAIL', parameterCode: 'whatever' })),
      ).resolves.toBe('automation.error.rulesEngineOptionsParameterUnknown');
    });

    it('rejects a catalog code that the running process does not register', async () => {
      findFieldService.main.mockResolvedValue({ id: 'row-GONE', code: 'GONE' });
      findActionTypeService.main.mockResolvedValue({ id: 'row-GONE', code: 'GONE' });

      await expect(keyOf(handler.main({ entityId: 'e-1', fieldCode: 'GONE' }))).resolves.toBe(
        'automation.error.rulesEngineOptionsNotRegistered',
      );
      await expect(
        keyOf(handler.main({ entityId: 'e-1', actionTypeCode: 'GONE', parameterCode: 'x' })),
      ).resolves.toBe('automation.error.rulesEngineOptionsNotRegistered');
    });

    it('rejects an entity whose registration is not in this process', async () => {
      findEntityByIdService.main.mockResolvedValue({ id: 'e-2', entityType: 'Elsewhere' });
      findFieldService.main.mockResolvedValue({ id: 'f-1', code: 'PARTNER' });

      await expect(keyOf(handler.main({ entityId: 'e-2', fieldCode: 'PARTNER' }))).resolves.toBe(
        'automation.error.rulesEngineOptionsNotRegistered',
      );
    });

    it('rejects MOVE_TO_STATE when the entity did not opt in to it', async () => {
      await expect(
        keyOf(
          handler.main({
            entityId: 'e-1',
            actionTypeCode: 'MOVE_TO_STATE',
            parameterCode: 'stateCode',
          }),
        ),
      ).resolves.toBe('automation.error.rulesEngineOptionsNotRegistered');
    });

    it('rejects a field and a parameter whose type takes no options', async () => {
      await expect(keyOf(handler.main({ entityId: 'e-1', fieldCode: 'CODE' }))).resolves.toBe(
        'automation.error.rulesEngineOptionsTypeWithoutOptions',
      );
      await expect(
        keyOf(
          handler.main({
            entityId: 'e-1',
            actionTypeCode: 'ASSOCIATE_PARTNER',
            parameterCode: 'note',
          }),
        ),
      ).resolves.toBe('automation.error.rulesEngineOptionsTypeWithoutOptions');
    });
  });

  /** Boots a second handler over a registry holding exactly the given declaration. */
  async function bootHandlerWith(declared: AutomationRulesEngineEntityDeclaration) {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationGetOptionsRulesEngineEntityHandler,
        AutomationRulesEngineRegistryService,
        { provide: AutomationFindRulesEngineEntityByIdService, useValue: findEntityByIdService },
        { provide: AutomationFindRulesEngineFieldService, useValue: findFieldService },
        { provide: AutomationFindRulesEngineActionTypeService, useValue: findActionTypeService },
        {
          provide: AutomationRulesEngineStateCodeOptionsService,
          useValue: stateCodeOptionsService,
        },
      ],
    }).compile();

    moduleRef.get(AutomationRulesEngineRegistryService).registerEntity(declared);

    return moduleRef.get(AutomationGetOptionsRulesEngineEntityHandler);
  }
});
