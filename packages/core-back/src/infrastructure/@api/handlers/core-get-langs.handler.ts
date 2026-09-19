import { Injectable } from '@nestjs/common';
import { CoreGetLangsService } from '../../../domain/index.js';

@Injectable()
export class CoreGetLangsHandler {
  constructor(private readonly coreGetLangsService: CoreGetLangsService) {}

  async main() {
    return await this.coreGetLangsService.get();
  }
}
