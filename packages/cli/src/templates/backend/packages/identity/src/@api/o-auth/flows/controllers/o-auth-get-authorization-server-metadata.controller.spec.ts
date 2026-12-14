import {
  type OAuthAuthorizationServerMetadata,
  OAuthGetAuthorizationServerMetadataHandler,
} from '@app/o-auth/flows/index.js';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { OAuthGetAuthorizationServerMetadataController } from './o-auth-get-authorization-server-metadata.controller.js';

describe('OAuthGetAuthorizationServerMetadataController (transport — pure delegation)', () => {
  let controller: OAuthGetAuthorizationServerMetadataController;
  let handler: { main: Mock };

  beforeEach(async () => {
    handler = { main: vi.fn() };
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OAuthGetAuthorizationServerMetadataController],
      providers: [{ provide: OAuthGetAuthorizationServerMetadataHandler, useValue: handler }],
    }).compile();
    controller = module.get(OAuthGetAuthorizationServerMetadataController);
  });

  it('returns the document exactly as the handler produces it', () => {
    const document = { issuer: 'https://erp.example' } as OAuthAuthorizationServerMetadata;
    handler.main.mockReturnValue(document);

    expect(controller.main()).toBe(document);
  });

  it('lets the handler 404 propagate', () => {
    handler.main.mockImplementation(() => {
      throw new NotFoundException();
    });

    expect(() => controller.main()).toThrow(NotFoundException);
  });
});
