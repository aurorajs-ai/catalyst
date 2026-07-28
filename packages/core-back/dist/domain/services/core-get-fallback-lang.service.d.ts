import { OnApplicationBootstrap } from '@nestjs/common';
export declare abstract class CoreGetFallbackLangService implements OnApplicationBootstrap {
    abstract get<T = any>(): Promise<T>;
    abstract init(): Promise<void>;
    abstract onApplicationBootstrap(): void;
}
//# sourceMappingURL=core-get-fallback-lang.service.d.ts.map