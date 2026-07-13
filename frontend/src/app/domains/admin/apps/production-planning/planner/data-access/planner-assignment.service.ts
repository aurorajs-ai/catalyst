import { Injector, runInInjectionContext, Service, inject } from '@angular/core';
import { mutateCreate, mutateDeleteByKeys } from '@aurora';
import {
  createMutation,
  deleteByIdMutation,
} from '../../account-production-order-position/data-access/account-production-order-position.graphql';
import type { Observable } from 'rxjs';

/**
 * Thin wrapper over the `account-production-order-position` pivot mutations,
 * consumed by the planner's drag-and-drop handler. Not a generated
 * composable — the pivot has no list/detail UI (see `catalyst-cli` schema
 * lookup: pivot membership UX is disabled), so its create/delete are called
 * programmatically here, mirroring the legacy planner's direct service use.
 */
@Service()
export class PlannerAssignmentService {
  private readonly injector = inject(Injector);

  assign(accountId: string, productionOrderPositionId: string): Observable<unknown> {
    return runInInjectionContext(this.injector, () =>
      mutateCreate(createMutation, { accountId, productionOrderPositionId }),
    );
  }

  unassign(accountId: string, productionOrderPositionId: string): Observable<unknown> {
    return runInInjectionContext(this.injector, () =>
      mutateDeleteByKeys(deleteByIdMutation, { accountId, productionOrderPositionId }),
    );
  }
}
