import { OnApplicationBootstrap } from '@nestjs/common';
export declare abstract class CoreGetLangsService implements OnApplicationBootstrap {
    abstract get<T = any>(): Promise<T[]>;
    abstract init(): Promise<void>;
    abstract onApplicationBootstrap(): void;
}
//# sourceMappingURL=core-get-langs.service.d.ts.map