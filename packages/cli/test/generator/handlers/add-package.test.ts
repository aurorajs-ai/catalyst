/**
 * `addPackage` — the dispatch behind `catalyst add <package>`: validate every declared
 * workspace, then run the backend half, then the frontend half.
 *
 * Two kinds of tests, on purpose:
 * - Real filesystem + real half-runners, for what must be observable on disk (nothing copied
 *   after a failed guard, a back-only package never touching `frontend/`, the template trees a
 *   package lands). The package installers are not executed here: `runPackageInstaller` resolves
 *   `installers/<name>.js` next to the handler, and under ts-node only `.ts` exists. Their
 *   wiring is covered by the `package-helpers.*` and `front-package-helpers.*` suites.
 * - Injected half-runners, for what only a spy can see: ordering, short-circuit, flag forwarding.
 */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

import type { PackageDefinition } from '../../../src/generator/domain/config.js';

import { PACKAGES } from '../../../src/generator/domain/config.js';
import { addPackage } from '../../../src/generator/handlers/add-package.handler.js';
import { addBackPackage } from '../../../src/generator/handlers/back.handler.js';
import { addFrontPackage } from '../../../src/generator/handlers/front.handler.js';

const find = (folder: string): PackageDefinition =>
  PACKAGES.find((p) => p.packageFolder === folder)!;

// The business-rules step runs `pnpm br:generate`, which a tmp monorepo does not have. Its own
// behavior is covered by package-business-rules.test.ts.
const skipBusinessRules = async (): Promise<string | undefined> => undefined;

// The manual step reads the committed sidecar; its behavior is covered by package-manual.test.ts.
const skipManual = async (): Promise<string | undefined> => undefined;

// Real halves, no business-rules or manual step: for tests that observe what the halves write on disk.
const REAL_HALVES = {
  back: addBackPackage,
  businessRules: skipBusinessRules,
  front: addFrontPackage,
  manual: skipManual,
};

describe('addPackage', () => {
  let tempDir: string;
  let originalCwd: string;

  const backendSrc = () => join(tempDir, 'backend', 'src');
  const frontendSrc = () => join(tempDir, 'frontend', 'src');

  function makeBackend(): void {
    fs.mkdirSync(backendSrc(), { recursive: true });
  }

  function makeFrontend(withTsconfig = true): void {
    fs.mkdirSync(frontendSrc(), { recursive: true });
    if (withTsconfig) {
      fs.writeFileSync(
        join(tempDir, 'frontend', 'tsconfig.json'),
        JSON.stringify({ compilerOptions: { skipLibCheck: true } }),
        'utf8',
      );
    }
  }

  beforeEach(() => {
    originalCwd = process.cwd();
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-add-package-'));
    process.chdir(tempDir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  describe('workspace validation', () => {
    it('validates the frontend before copying the backend half', async () => {
      makeBackend(); // frontend/ is missing

      let thrown: Error | undefined;
      try {
        await addPackage(find('tools'), {});
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'must throw when a declared half has no workspace').to.exist;
      expect(thrown!.message).to.include('monorepo root');
      expect(thrown!.message).to.include('frontend');
      expect(fs.readdirSync(backendSrc()), 'backend/src must stay untouched').to.deep.equal([]);
    });

    it('rejects a frontend without tsconfig.json before copying anything', async () => {
      makeBackend();
      makeFrontend(false);

      let thrown: Error | undefined;
      try {
        await addPackage(find('tools'), {});
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown, 'must throw when frontend/tsconfig.json is missing').to.exist;
      expect(thrown!.message).to.include('tsconfig.json');
      expect(fs.readdirSync(backendSrc())).to.deep.equal([]);
      expect(fs.readdirSync(frontendSrc())).to.deep.equal([]);
    });

    it('tells the operator to run "catalyst add" from the monorepo root when backend/src is missing', async () => {
      let thrown: Error | undefined;
      try {
        await addPackage(find('tools'), {});
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown).to.exist;
      expect(thrown!.message).to.include('Run "catalyst add" from the monorepo root');
      expect(thrown!.message).to.include('backend');
    });
  });

  describe('half order and failure', () => {
    it('finishes the backend half before the frontend half starts', async () => {
      makeBackend();
      makeFrontend();
      const events: string[] = [];

      await addPackage(
        find('tools'),
        {},
        {
          async back() {
            events.push('back:start');
            await sleep(20);
            events.push('back:end');
            return 'done';
          },
          async businessRules() {
            events.push('businessRules:start');
            return skipBusinessRules();
          },
          async front() {
            events.push('front:start');
            await sleep(20);
            events.push('front:end');
            return 'done';
          },
          async manual() {
            events.push('manual:start');
            return skipManual();
          },
        },
      );

      expect(events).to.deep.equal([
        'back:start',
        'back:end',
        'front:start',
        'front:end',
        'businessRules:start',
        'manual:start',
      ]);
    });

    it('does not run the frontend half when the backend half throws', async () => {
      makeBackend();
      makeFrontend();
      let frontRan = false;
      let businessRulesRan = false;
      let manualRan = false;

      let thrown: Error | undefined;
      try {
        await addPackage(
          find('tools'),
          {},
          {
            async back() {
              throw new Error('backend installer failed');
            },
            async businessRules() {
              businessRulesRan = true;
              return skipBusinessRules();
            },
            async front() {
              frontRan = true;
              return 'done';
            },
            async manual() {
              manualRan = true;
              return skipManual();
            },
          },
        );
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown?.message).to.equal('backend installer failed');
      expect(frontRan, 'frontend half must not run after a backend failure').to.be.false;
      expect(businessRulesRan, 'business rules must not install after a backend failure').to.be
        .false;
      expect(manualRan, 'the manual must not install after a backend failure').to.be.false;
    });

    it('does not run the business-rules step when the frontend half throws', async () => {
      makeBackend();
      makeFrontend();
      let businessRulesRan = false;
      let manualRan = false;

      let thrown: Error | undefined;
      try {
        await addPackage(
          find('tools'),
          {},
          {
            async back() {
              return 'done';
            },
            async businessRules() {
              businessRulesRan = true;
              return skipBusinessRules();
            },
            async front() {
              throw new Error('frontend installer failed');
            },
            async manual() {
              manualRan = true;
              return skipManual();
            },
          },
        );
      } catch (error) {
        thrown = error as Error;
      }

      expect(thrown?.message).to.equal('frontend installer failed');
      expect(businessRulesRan, 'business rules must not install after a frontend failure').to.be
        .false;
      expect(manualRan, 'the manual must not install after a frontend failure').to.be.false;
    });

    it('forwards --force and --verbose to both halves', async () => {
      makeBackend();
      makeFrontend();
      const seen: Record<string, unknown> = {};

      await addPackage(
        find('tools'),
        { force: true, verbose: true },
        {
          async back(_definition, flags) {
            seen.back = flags;
            return 'done';
          },
          async businessRules(definition, flags) {
            seen.businessRules = flags;
            seen.businessRulesDefinition = definition.packageFolder;
            return skipBusinessRules();
          },
          async front(_definition, flags) {
            seen.front = flags;
            return 'done';
          },
          async manual(definition, flags) {
            seen.manual = flags;
            seen.manualDefinition = definition.packageFolder;
            return skipManual();
          },
        },
      );

      expect(seen.back).to.deep.equal({ force: true, verbose: true });
      expect(seen.front).to.deep.equal({ force: true, verbose: true });
      expect(seen.businessRules).to.deep.equal({ force: true, verbose: true });
      expect(seen.businessRulesDefinition).to.equal('tools');
      expect(seen.manual).to.deep.equal({ force: true, verbose: true });
      expect(seen.manualDefinition).to.equal('tools');
    });

    it('joins the post-install messages of both halves, backend first', async () => {
      makeBackend();
      makeFrontend();

      const message = await addPackage(
        find('tools'),
        {},
        {
          async back() {
            return 'back message';
          },
          async businessRules() {
            return 'rules message';
          },
          async front() {
            return 'front message';
          },
          async manual() {
            return 'manual message';
          },
        },
      );

      expect(message).to.equal('back message\nfront message\nrules message\nmanual message');
    });
  });

  describe('declared halves (real filesystem)', () => {
    it('installs only the backend of a back-only package and never touches frontend/', async () => {
      makeBackend(); // no frontend/ at all
      // queue-manager ships a frontend template tree: the declaration, not the tree, decides.
      const backOnly: PackageDefinition = { ...find('queue-manager'), halves: ['back'] };

      await addPackage(backOnly, {}, REAL_HALVES);

      expect(
        fs.existsSync(join(backendSrc(), '@api', 'queue-manager', 'queue-manager.module.ts')),
      ).to.be.true;
      expect(fs.existsSync(join(tempDir, 'frontend')), 'frontend/ must not be created').to.be.false;
    });

    it('copies both halves of tools without any iam or o-auth path', async () => {
      makeBackend();
      makeFrontend();

      await addPackage(find('tools'), {}, REAL_HALVES);

      expect(fs.existsSync(join(backendSrc(), '@api', 'tools', 'tools.module.ts'))).to.be.true;
      expect(
        fs.existsSync(
          join(frontendSrc(), 'app', 'domains', 'admin', 'apps', 'tools', 'tools.routes.ts'),
        ),
      ).to.be.true;
      expect(fs.existsSync(join(backendSrc(), '@api', 'iam'))).to.be.false;
      expect(fs.existsSync(join(backendSrc(), '@api', 'o-auth'))).to.be.false;
      expect(fs.existsSync(join(frontendSrc(), 'app', 'domains', 'admin', 'apps', 'iam'))).to.be
        .false;
    });

    it('copies the six trees of identity: iam, o-auth and tools on both halves', async () => {
      makeBackend();
      makeFrontend();

      await addPackage(find('identity'), {}, REAL_HALVES);

      for (const bc of ['iam', 'o-auth', 'tools']) {
        expect(
          fs.existsSync(join(backendSrc(), '@api', bc, `${bc}.module.ts`)),
          `backend @api/${bc}`,
        ).to.be.true;
        expect(
          fs.existsSync(
            join(frontendSrc(), 'app', 'domains', 'admin', 'apps', bc, `${bc}.navigation.ts`),
          ),
          `frontend apps/${bc}`,
        ).to.be.true;
      }
    });
  });
});
