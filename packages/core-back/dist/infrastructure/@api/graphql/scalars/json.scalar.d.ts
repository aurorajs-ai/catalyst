import { CustomScalar } from '@nestjs/graphql';
import { ValueNode } from 'graphql';
export declare class JsonScalar implements CustomScalar<any, any> {
    description: string;
    serialize(value: any): object;
    parseValue(value: any): object;
    parseLiteral(ast: ValueNode): object;
}
//# sourceMappingURL=json.scalar.d.ts.map