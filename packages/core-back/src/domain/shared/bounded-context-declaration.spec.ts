import { BoundedContextDeclaration as BoundedContextDeclarationFromRoot } from '../../index.js';
import { SeederBoundedContext, SeederPermission } from '../types/index.js';
import { BoundedContextDeclaration } from './bounded-context-declaration.js';

describe('BoundedContextDeclaration', () => {
  const boundedContexts: SeederBoundedContext[] = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Tools',
      root: 'tools',
      sort: 1,
      isActive: true,
    },
  ];
  const permissions: SeederPermission[] = [
    {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'tools.keyValue.get',
      boundedContextId: boundedContexts[0].id,
    },
  ];

  it('exposes both lists by reference, not copies', () => {
    const declaration = new BoundedContextDeclaration(boundedContexts, permissions);

    expect(declaration.boundedContexts).toBe(boundedContexts);
    expect(declaration.permissions).toBe(permissions);
  });

  it('carries exactly boundedContexts and permissions', () => {
    const declaration = new BoundedContextDeclaration(boundedContexts, permissions);

    expect(Object.keys(declaration).sort()).toEqual(['boundedContexts', 'permissions']);
  });

  it('is the same class the package root exports', () => {
    expect(BoundedContextDeclarationFromRoot).toBe(BoundedContextDeclaration);
  });
});
