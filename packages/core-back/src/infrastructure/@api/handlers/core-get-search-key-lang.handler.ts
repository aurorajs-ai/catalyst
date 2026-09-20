import { Injectable } from '@nestjs/common';
import { CoreGetSearchKeyLangService } from '../../../domain/index.js';

@Injectable()
export class CoreGetSearchKeyLangHandler {
  constructor(private readonly coreGetSearchKeyLangService: CoreGetSearchKeyLangService) {}

  main() {
    return this.coreGetSearchKeyLangService.get();
  }
}
