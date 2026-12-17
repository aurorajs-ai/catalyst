// TDD — spec for HubPerAppPermissionSeeder (H2.5 boot reconciliation)
//
// The seeder runs on every boot, iterates all existing HubApps, and for each app
// ensures the canonical `hub.app.<code>.access` IamPermission and its IamBoundedContext
// (name=code) exist via the writer ports. Two paths per app:
//   1. Canonical `hub.app.<code>.access` exists → skip entirely (no BC write, no attach).
//   2. Permission missing → resolve or create BC (idempotent), create permission with
//      canonical name, and attach to the bootstrap Administrator role.
//
// Gate: only runs when bootstrapSeederIsEnabled() returns true.
// Registration: OnApplicationBootstrap provider in HubModule.
//
// Mock the generated @api/graphql barrel (4000+ lines) so this unit test does not
// pay the cost of loading its full generated surface.

vi.mock('@api/graphql.js', () => ({}));
vi.mock('@app/iam/shared/index.js', () => ({
  BOOTSTRAP_ADMIN_ROLE_ID: 'a0000000-0000-4000-8000-000000000003',
}));
vi.mock('@app/hub/app/index.js', () => ({
  HubGetAppsService: class HubGetAppsService {},
}));
vi.mock('@aurorajs.dev/core-back', () => ({ WithSystemContext: () => () => undefined }));
vi.mock('@bridges/iam/permission/index.js', () => ({
  IAM_PERMISSION_WRITER: 'IAM_PERMISSION_WRITER',
}));
vi.mock('@bridges/iam/bounded-context/index.js', () => ({
  IAM_BOUNDED_CONTEXT_WRITER: 'IAM_BOUNDED_CONTEXT_WRITER',
}));
vi.mock('@app/hub/app/domain/index.js', () => ({
  hubAppAccessPermissionName: (code: string) => `hub.app.${code}.access`,
}));
vi.mock('@aurora/services/bootstrap-gate.js', () => ({
  bootstrapSeederIsEnabled: vi.fn().mockReturnValue(true),
}));

import { HubGetAppsService } from '@app/hub/app/index.js';
import { bootstrapSeederIsEnabled } from '@aurora/services/index.js';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/index.js';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { HubPerAppPermissionSeeder } from './hub-per-app-permission.seeder.js';

// ─── helpers ────────────────────────────────────────────────────────────────

function makeApp(code: string, id: string = `app-${code}-uuid`) {
  return { id, code, name: `App ${code}`, isActive: true };
}

// ─── suite ──────────────────────────────────────────────────────────────────

describe('HubPerAppPermissionSeeder', () => {
  let seeder: HubPerAppPermissionSeeder;

  const getAppsService = { main: vi.fn() };
  const permissionWriter = {
    createForBoundedContext: vi.fn(),
    findIdByName: vi.fn(),
    deleteByName: vi.fn(),
    attachToRole: vi.fn(),
  };
  const boundedContextWriter = {
    createForApp: vi.fn(),
    findIdByName: vi.fn(),
    deleteByName: vi.fn(),
  };

  const mockBootstrapSeederIsEnabled = bootstrapSeederIsEnabled as Mock;

  beforeEach(async () => {
    vi.clearAllMocks();
    mockBootstrapSeederIsEnabled.mockReturnValue(true);
    getAppsService.main.mockResolvedValue([]);
    permissionWriter.findIdByName.mockResolvedValue(null);
    permissionWriter.createForBoundedContext.mockResolvedValue(undefined);
    permissionWriter.attachToRole.mockResolvedValue(undefined);
    boundedContextWriter.findIdByName.mockResolvedValue(null);
    boundedContextWriter.createForApp.mockResolvedValue(undefined);

    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        HubPerAppPermissionSeeder,
        { provide: HubGetAppsService, useValue: getAppsService },
        { provide: IAM_PERMISSION_WRITER, useValue: permissionWriter },
        { provide: IAM_BOUNDED_CONTEXT_WRITER, useValue: boundedContextWriter },
      ],
    }).compile();

    seeder = moduleRef.get(HubPerAppPermissionSeeder);
  });

  // ── gate ─────────────────────────────────────────────────────────────────

  it('(gate) does NOT run when bootstrapSeederIsEnabled returns false', async () => {
    mockBootstrapSeederIsEnabled.mockReturnValue(false);

    await seeder.onApplicationBootstrap();

    expect(getAppsService.main).not.toHaveBeenCalled();
    expect(boundedContextWriter.createForApp).not.toHaveBeenCalled();
    expect(permissionWriter.createForBoundedContext).not.toHaveBeenCalled();
  });

  it('(gate) runs when bootstrapSeederIsEnabled returns true', async () => {
    getAppsService.main.mockResolvedValue([makeApp('portal')]);
    boundedContextWriter.findIdByName.mockResolvedValue(null);
    permissionWriter.findIdByName.mockResolvedValue(null);

    await seeder.onApplicationBootstrap();

    expect(getAppsService.main).toHaveBeenCalledTimes(1);
  });

  // ── no apps ───────────────────────────────────────────────────────────────

  it('(noop) does nothing when no HubApps exist', async () => {
    getAppsService.main.mockResolvedValue([]);

    await seeder.onApplicationBootstrap();

    expect(boundedContextWriter.createForApp).not.toHaveBeenCalled();
    expect(permissionWriter.createForBoundedContext).not.toHaveBeenCalled();
  });

  // ── creation ──────────────────────────────────────────────────────────────

  it('(create) creates BC and permission for each app that has no existing IAM rows', async () => {
    getAppsService.main.mockResolvedValue([makeApp('portal'), makeApp('crm')]);
    boundedContextWriter.findIdByName.mockResolvedValue(null);
    permissionWriter.findIdByName.mockResolvedValue(null);

    await seeder.onApplicationBootstrap();

    expect(boundedContextWriter.createForApp).toHaveBeenCalledTimes(2);
    expect(permissionWriter.createForBoundedContext).toHaveBeenCalledTimes(2);
  });

  it('(create) creates BC with name=code and permission with name=hub.app.<code>.access', async () => {
    getAppsService.main.mockResolvedValue([makeApp('portal')]);
    boundedContextWriter.findIdByName.mockResolvedValue(null);
    permissionWriter.findIdByName.mockResolvedValue(null);

    await seeder.onApplicationBootstrap();

    expect(boundedContextWriter.createForApp).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'portal' }),
      expect.anything(),
    );
    expect(permissionWriter.createForBoundedContext).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'hub.app.portal.access' }),
      expect.anything(),
    );
  });

  // ── idempotency ───────────────────────────────────────────────────────────

  it('(idempotent) skips BC creation when BC already exists, BUT still checks permission if it is missing', async () => {
    getAppsService.main.mockResolvedValue([makeApp('portal')]);
    // BC already exists but permission is missing (half-converged state)
    boundedContextWriter.findIdByName.mockResolvedValue('existing-bc-uuid');
    permissionWriter.findIdByName.mockResolvedValue(null);

    await seeder.onApplicationBootstrap();

    // BC creation skipped (already exists)
    expect(boundedContextWriter.createForApp).not.toHaveBeenCalled();
    // Permission MUST be created with the new name using the existing BC id
    expect(permissionWriter.createForBoundedContext).toHaveBeenCalledTimes(1);
    expect(permissionWriter.createForBoundedContext).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'hub.app.portal.access',
        boundedContextId: 'existing-bc-uuid',
      }),
      expect.anything(),
    );
    // Admin attach must also fire
    expect(permissionWriter.attachToRole).toHaveBeenCalledTimes(1);
  });

  it('(idempotent) skips entirely when canonical permission already exists — BC is never touched', async () => {
    getAppsService.main.mockResolvedValue([makeApp('portal')]);
    boundedContextWriter.findIdByName.mockResolvedValue(null);
    // Canonical name already exists → path 1: skip entirely
    permissionWriter.findIdByName.mockResolvedValue('existing-perm-uuid');

    await seeder.onApplicationBootstrap();

    // Path 1 skips before BC check — no BC writes, no permission writes, no attach
    expect(boundedContextWriter.createForApp).not.toHaveBeenCalled();
    expect(permissionWriter.createForBoundedContext).not.toHaveBeenCalled();
    expect(permissionWriter.attachToRole).not.toHaveBeenCalled();
  });

  // ── admin attach ──────────────────────────────────────────────────────────

  it('(admin) calls attachToRole for each newly-created permission', async () => {
    getAppsService.main.mockResolvedValue([makeApp('portal'), makeApp('crm')]);
    boundedContextWriter.findIdByName.mockResolvedValue(null);
    permissionWriter.findIdByName.mockResolvedValue(null);

    await seeder.onApplicationBootstrap();

    expect(permissionWriter.attachToRole).toHaveBeenCalledTimes(2);
  });

  it('(admin) does NOT call attachToRole when permission already existed (canonical format)', async () => {
    getAppsService.main.mockResolvedValue([makeApp('portal')]);
    boundedContextWriter.findIdByName.mockResolvedValue(null);
    permissionWriter.findIdByName.mockResolvedValue('existing-perm-uuid');

    await seeder.onApplicationBootstrap();

    expect(permissionWriter.attachToRole).not.toHaveBeenCalled();
  });

  // ── error resilience ──────────────────────────────────────────────────────

  it('(error) does not throw when an error occurs — seeder failure is non-fatal', async () => {
    getAppsService.main.mockRejectedValue(new Error('DB connection error'));

    await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();
  });
});
