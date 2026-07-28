import { ValueObject } from './value-object';
export declare abstract class BlobValueObject extends ValueObject<string | Buffer | null | undefined> {
    set value(value: string | Buffer);
    get value(): string | null | undefined;
    get buffer(): Buffer | null | undefined;
}
//# sourceMappingURL=blob.value-object.d.ts.map