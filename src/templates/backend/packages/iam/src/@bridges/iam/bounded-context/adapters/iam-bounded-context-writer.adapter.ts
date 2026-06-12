/**
 * Supplier-side adapter for the IIamBoundedContextWriter port.
 *
 * Implements per-row create/find/delete operations for IAM bounded contexts,
 * as needed by the Hub registration and deprovisioning transactions.
 *
 * Zero-leak variant: registered in IamModule.providers (not BridgesModule),
 * so internal IAM services never need to be exported. BridgesModule maps the
 * port token via `useExisting` from the exported adapter.
 *
 * See: openspec/changes/add-hub-per-app-access-permission/design.md — D2b
 */
import {
  IamCreateBoundedContextsService,
  IamDeleteBoundedContextByIdService,
  IamFindBoundedContextService,
} from '@app/iam/bounded-context';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Operator } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';
import type { IamBoundedContextWriterInput, IIamBoundedContextWriter } from '../ports';

@Injectable()
export class IamBoundedContextWriterAdapter implements IIamBoundedContextWriter {
  constructor(
    private readonly createService: IamCreateBoundedContextsService,
    private readonly findService: IamFindBoundedContextService,
    private readonly deleteByIdService: IamDeleteBoundedContextByIdService,
  ) {}

  async createForApp(
    input: IamBoundedContextWriterInput,
    options: RepositoryOptions,
  ): Promise<void> {
    await this.createService.main(
      [
        {
          id: input.id,
          name: input.name,
          root: input.root,
          sort: input.sort,
          isActive: input.isActive,
        },
      ],
      {
        timezone: process.env.TZ,
        repositoryOptions: options,
      },
    );
  }

  async findIdByName(name: string, options?: RepositoryOptions): Promise<string | null> {
    const bc = await this.findService.main(
      { where: { name: { [Operator.eq]: name } } },
      undefined,
      {
        timezone: process.env.TZ,
        repositoryOptions: options ?? {},
      },
    );
    return bc?.id ?? null;
  }

  async deleteByName(name: string, options: RepositoryOptions): Promise<void> {
    const handlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: options,
    };

    const bc = await this.findService.main(
      { where: { name: { [Operator.eq]: name } } },
      undefined,
      handlerMeta,
    );

    if (!bc?.id) return;

    await this.deleteByIdService.main(bc.id, undefined, handlerMeta);
  }
}
