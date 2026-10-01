import { AutomationFindRulesEngineDestinationCodeService } from '@app/automation/rules-engine-destination-code/application/find/automation-find-rules-engine-destination-code.service.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { AutomationRulesEngineDestinationResolverService } from './automation-rules-engine-destination-resolver.service.js';

const options = { marker: 'ACTION_SAVEPOINT' } as RepositoryOptions;

const destinationCode = {
  id: 'dc-1',
  code: '1',
  name: 'Channel one',
  mailboxes: [
    { id: 'm-3', rowId: 30, name: 'Third', email: '3@contoso.com' },
    { id: 'm-1', rowId: 10, name: 'First', email: '1@contoso.com' },
    { id: 'm-1', rowId: 10, name: 'First', email: '1@contoso.com' },
    { id: 'm-2', rowId: 20, name: 'Second', email: '2@contoso.com' },
  ],
};

describe('AutomationRulesEngineDestinationResolverService', () => {
  const findService = { main: vi.fn() };
  let resolver: AutomationRulesEngineDestinationResolverService;

  beforeEach(async () => {
    vi.clearAllMocks();
    findService.main.mockResolvedValue(destinationCode);

    const moduleRef = await Test.createTestingModule({
      providers: [
        AutomationRulesEngineDestinationResolverService,
        { provide: AutomationFindRulesEngineDestinationCodeService, useValue: findService },
      ],
    }).compile();

    resolver = moduleRef.get(AutomationRulesEngineDestinationResolverService);
  });

  describe('findByCode', () => {
    it('returns the code, its name and its distinct mailboxes ordered by rowId', async () => {
      const snapshot = await resolver.findByCode('1', options);

      expect(snapshot).toEqual({
        code: '1',
        name: 'Channel one',
        mailboxes: [
          { id: 'm-1', name: 'First', email: '1@contoso.com' },
          { id: 'm-2', name: 'Second', email: '2@contoso.com' },
          { id: 'm-3', name: 'Third', email: '3@contoso.com' },
        ],
      });
    });

    it('reads the code by exact match with its mailboxes, inside the given options', async () => {
      await resolver.findByCode('1', options);

      const [query, , handlerMeta] = findService.main.mock.calls[0];

      expect(query).toEqual({
        where: { code: { eq: '1' } },
        relations: { mailboxes: true },
      });
      expect(handlerMeta.repositoryOptions).toBe(options);
    });

    it('returns null when the code does not exist', async () => {
      findService.main.mockResolvedValue(null);

      await expect(resolver.findByCode('nope', options)).resolves.toBeNull();
    });

    it('returns an empty mailbox list for a code with no mailboxes', async () => {
      findService.main.mockResolvedValue({ ...destinationCode, mailboxes: null });

      await expect(resolver.findByCode('1', options)).resolves.toMatchObject({ mailboxes: [] });
    });
  });

  describe('findByField', () => {
    it('uses the text form of the fact the run memo returns as the code', async () => {
      const facts = { get: vi.fn().mockResolvedValue(1) };

      const snapshot = await resolver.findByField('CHANNEL', facts, options);

      expect(facts.get).toHaveBeenCalledWith('CHANNEL');
      expect(findService.main.mock.calls[0][0].where).toEqual({ code: { eq: '1' } });
      expect(snapshot?.code).toBe('1');
    });

    it.each([null, undefined, '', [], {}, ['1']])(
      'resolves to null, without reading, when the fact is %j',
      async (fact) => {
        const facts = { get: vi.fn().mockResolvedValue(fact) };

        await expect(resolver.findByField('CHANNEL', facts, options)).resolves.toBeNull();
        expect(findService.main).not.toHaveBeenCalled();
      },
    );

    it('resolves to null when the fact exists but matches no destination code', async () => {
      findService.main.mockResolvedValue(null);
      const facts = { get: vi.fn().mockResolvedValue('99') };

      await expect(resolver.findByField('CHANNEL', facts, options)).resolves.toBeNull();
    });
  });
});
