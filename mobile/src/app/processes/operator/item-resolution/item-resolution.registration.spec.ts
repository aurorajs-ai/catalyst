import { projectProcesses, projectProviders, projectRoutes } from '../../project-processes';
import { ApolloItemResolutionApi } from './data-access/apollo-item-resolution.api';
import { ItemResolutionApi } from './data-access/item-resolution.api';
import { ITEM_RESOLUTION_PATH, itemResolutionProcess } from './item-resolution.process';

describe('the registration of the item-resolution process', () => {
  it('lists its descriptor among the processes of the project', () => {
    expect(projectProcesses).toContain(itemResolutionProcess);
  });

  it('mounts its routes behind the process guard, at the path of the descriptor', () => {
    const route = projectRoutes.find((candidate) => candidate.path === ITEM_RESOLUTION_PATH);

    expect(route?.canActivate).toHaveLength(1);
    expect(route?.loadChildren).toBeTypeOf('function');
  });

  it('binds the process API to its Apollo adapter', () => {
    expect(projectProviders).toContainEqual({
      provide: ItemResolutionApi,
      useClass: ApolloItemResolutionApi,
    });
  });
});
