/**
 * @aurora-catalyst-generated
 * @source cliter/biller/device.aurora.yaml
 */
import { BillerDevice, BillerUpdateDeviceByIdInput } from '@api/graphql';
import { BillerFindDeviceByIdService } from '@app/biller/device/application/find/biller-find-device-by-id.service';
import { BillerUpdateDeviceByIdService } from '@app/biller/device/application/update/biller-update-device-by-id.service';
import { BillerDeviceFieldSchema } from '@app/biller/device/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BillerUpdateDeviceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BillerUpdateDeviceByIdService,
    private readonly findByIdService: BillerFindDeviceByIdService,
  ) {}

  @EmitEvent('biller.device.updated')
  @ApplySchema({ schema: BillerDeviceFieldSchema, operation: 'update' })
  async main(
    payload: BillerUpdateDeviceByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BillerDevice> {
    const device = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!device) {
      throw new NotFoundException(`BillerDevice with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, device);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
