import { CustomScalar } from '@nestjs/graphql';
export declare class UploadScalar implements CustomScalar<any, any> {
    description: string;
    parseValue(value: any): Promise<any>;
    serialize(value: any): Promise<any>;
    parseLiteral(ast: any): Promise<any>;
    private importGraphQLUpload;
}
//# sourceMappingURL=upload.scalar.d.ts.map