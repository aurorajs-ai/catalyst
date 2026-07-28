export declare abstract class ICommandBus {
    abstract dispatch<T, R = any>(command: T): Promise<R>;
}
//# sourceMappingURL=command-bus.d.ts.map