import { CustomScalar, Scalar } from '@nestjs/graphql';

@Scalar('Upload', (_type) => UploadScalar)
export class UploadScalar implements CustomScalar<any, any> {
  description = 'Upload custom scalar type';

  async parseValue(value: any): Promise<any> {
    const GraphQLUpload = await this.importGraphQLUpload();
    return GraphQLUpload.parseValue(value);
  }

  async serialize(value: any): Promise<any> {
    const GraphQLUpload = await this.importGraphQLUpload();
    return GraphQLUpload.serialize(value);
  }

  async parseLiteral(ast: any): Promise<any> {
    const GraphQLUpload = await this.importGraphQLUpload();
    return GraphQLUpload.parseLiteral(ast, null);
  }

  private async importGraphQLUpload(): Promise<any> {
    const mod = (await import('graphql-upload/GraphQLUpload.mjs')) as unknown as {
      default: any;
    };
    return mod.default;
  }
}
