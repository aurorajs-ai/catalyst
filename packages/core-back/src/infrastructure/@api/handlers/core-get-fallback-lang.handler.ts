import { Injectable } from '@nestjs/common';
import { CoreGetFallbackLangService } from '../../../domain/index.js';

@Injectable()
export class CoreGetFallbackLangHandler {
  constructor(private readonly coreGetFallbackLangService: CoreGetFallbackLangService) {}

  async main() {
    return await this.coreGetFallbackLangService.get();
  }
}
