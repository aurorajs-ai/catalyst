import { computed, inject, Injectable } from '@angular/core';
import { CurrentAccount } from '../account';
import { availableProcesses } from './process-descriptor';
import { PROCESSES } from './processes.tokens';

/** The processes the signed-in account may use, from its permissions. */
@Injectable({ providedIn: 'root' })
export class ProcessAccess {
  private readonly descriptors = inject(PROCESSES);
  private readonly account = inject(CurrentAccount);

  readonly available = computed(() =>
    availableProcesses(this.descriptors, this.account.permissions()),
  );
}
