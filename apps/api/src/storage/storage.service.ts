import { createHash, createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';

function sha256Hex(data: string): string {
  return createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac('sha256', key).update(data).digest();
}

@Injectable()
export class StorageService {
  private readonly signingSecret =
    process.env.STORAGE_SIGNING_SECRET ?? 'dev-kyc-signing-secret';
  private readonly bucket = process.env.STORAGE_BUCKET ?? 'icutz-kyc-private';
  private readonly s3Endpoint = process.env.S3_ENDPOINT;
  private readonly s3Region = process.env.S3_REGION ?? 'auto';
  private readonly s3AccessKey = process.env.S3_ACCESS_KEY_ID;
  private readonly s3SecretKey = process.env.S3_SECRET_ACCESS_KEY;

  private isS3Configured(): boolean {
    return Boolean(
      this.s3Endpoint &&
        this.s3AccessKey &&
        this.s3SecretKey &&
        !this.s3AccessKey.includes('replace'),
    );
  }

  /**
   * AWS SigV4 presigned URL (compatible with Cloudflare R2 and AWS S3) for encrypted KYC uploads/reads.
   */
  createPresignedObjectUrl(
    objectKey: string,
    method: 'GET' | 'PUT' = 'GET',
    ttlSeconds = 300,
  ): string {
    if (!this.isS3Configured()) {
      return this.createSignedKycUrl(objectKey, ttlSeconds);
    }

    const endpoint = new URL(this.s3Endpoint!);
    const now = new Date();
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
    const dateStamp = amzDate.slice(0, 8);
    const credentialScope = `${dateStamp}/${this.s3Region}/s3/aws4_request`;
    const encodedKey = objectKey.split('/').map(encodeURIComponent).join('/');
    const canonicalUri = `/${encodeURIComponent(this.bucket)}/${encodedKey}`;

    const queryParams = new URLSearchParams({
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
      'X-Amz-Credential': `${this.s3AccessKey}/${credentialScope}`,
      'X-Amz-Date': amzDate,
      'X-Amz-Expires': String(ttlSeconds),
      'X-Amz-SignedHeaders': 'host',
    });
    queryParams.sort();

    const canonicalRequest = [
      method,
      canonicalUri,
      queryParams.toString(),
      `host:${endpoint.host}\n`,
      'host',
      'UNSIGNED-PAYLOAD',
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const kDate = hmacSha256(`AWS4${this.s3SecretKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, this.s3Region);
    const kService = hmacSha256(kRegion, 's3');
    const kSigning = hmacSha256(kService, 'aws4_request');
    const signature = createHmac('sha256', kSigning).update(stringToSign).digest('hex');

    queryParams.set('X-Amz-Signature', signature);
    return `${endpoint.origin}${canonicalUri}?${queryParams.toString()}`;
  }

  /**
   * Generates a short-lived (5-minute) signed URL for Admin inspection of encrypted Barber IDs.
   */
  createSignedKycUrl(objectKey: string, ttlSeconds = 300): string {
    if (this.isS3Configured()) {
      return this.createPresignedObjectUrl(objectKey, 'GET', ttlSeconds);
    }
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload = `${this.bucket}:${objectKey}:${expiresAt}`;
    const sig = createHmac('sha256', this.signingSecret).update(payload).digest('hex');
    return `https://storage.icutz.internal/${this.bucket}/${encodeURIComponent(objectKey)}?expires=${expiresAt}&sig=${sig}`;
  }

  verifySignedKycUrl(objectKey: string, expires: number, sig: string): boolean {
    if (Math.floor(Date.now() / 1000) > expires) return false;
    const payload = `${this.bucket}:${objectKey}:${expires}`;
    const expected = createHmac('sha256', this.signingSecret).update(payload).digest('hex');
    return expected === sig;
  }
}
