export declare class Crypt {
    static encrypt(plaintext: string, recipientPublicPem: string): string;
    static encryptWithAuroraPublicKey(plaintext: string): string;
    static decrypt(payload: string, recipientPrivatePem: string): string;
    static decryptWithAuroraPrivateKey(payload: string): string | null;
    static sign(message: string, senderPrivatePem: string): string;
    static verifySignature(message: string, signatureB64: string, senderPublicPem: string): boolean;
    static sha1(data: string): string;
    static hash(password: string, saltRounds?: number): string;
    static signature(secret: string, payload: string): string;
}
//# sourceMappingURL=crypt.d.ts.map