export declare abstract class IQueryBus {
    abstract ask<T, R = any>(command: T): Promise<R>;
}
//# sourceMappingURL=query-bus.d.ts.map