import { keyValues, permissions } from './tools.seed.js';

describe('tools seed permissions', () => {
  it('declares tools.tableView.share as the only table-view permission', () => {
    const tableViewNames = permissions
      .map((permission) => permission.name)
      .filter((name) => name.startsWith('tools.tableView.'));

    expect(tableViewNames).toEqual(['tools.tableView.share']);
  });
});

describe('tools seed permissions of the agent manager', () => {
  const agentPermissionNames = permissions
    .map((permission) => permission.name)
    .filter((name) => name.startsWith('tools.agent'));

  it('declares one permission per operation that an agent resolver checks', () => {
    expect(agentPermissionNames.filter((name) => !name.endsWith('.access')).sort()).toEqual([
      'tools.agent.get',
      'tools.agent.update',
      'tools.agentActivation.get',
      'tools.agentBatteryResult.get',
      'tools.agentBatteryRun.get',
      'tools.agentBatteryRun.start',
      'tools.agentCase.delete',
      'tools.agentCase.get',
      'tools.agentCase.load',
      'tools.agentCorrection.get',
      'tools.agentCorrection.review',
      'tools.agentMajor.checkState',
      'tools.agentMajor.get',
      'tools.agentRun.get',
      'tools.agentVersion.activate',
      'tools.agentVersion.delete',
      'tools.agentVersion.editDraft',
      'tools.agentVersion.export',
      'tools.agentVersion.get',
      'tools.agentVersion.import',
    ]);
  });

  it('gives no agent permission to any role', () => {
    const granted = permissions.filter(
      (permission) => permission.name.startsWith('tools.agent') && permission.roleIds.length > 0,
    );

    expect(granted).toEqual([]);
  });

  it('repeats no permission name or id', () => {
    const names = permissions.map((permission) => permission.name);
    const ids = permissions.map((permission) => permission.id);

    expect(new Set(names).size).toBe(names.length);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('tools seed keys of the assistant', () => {
  // The model and the limit of the assistant belong to its agent, not to a key.
  it('declares the keys the assistant reads', () => {
    const names = keyValues
      .map(({ key }) => key)
      .filter((key) => key.startsWith('tools.assistant.'));

    expect(names.sort()).toEqual([
      'tools.assistant.conversationRetentionDays',
      'tools.assistant.isEnabled',
      'tools.assistant.isHandsFreeEnabled',
      'tools.assistant.isPushToTalkEnabled',
      'tools.assistant.maxQuestionLength',
      'tools.assistant.models',
      'tools.assistant.voiceId',
    ]);
  });
});
