import { createHmac } from 'node:crypto';
import { Injectable } from '@nestjs/common';

@Injectable()
export class StorageService {
  private readonly signingSecret =
    process.env.STORAGE_SIGNING_SECRET ?? 'dev-kyc-signing-secret';
  private readonly bucket = process.env.STORAGE_BUCKET ?? 'icutz-kyc-private';

  /**
   * Generates a short-lived (5-minute) signed URL for Admin inspection of encrypted Barber IDs.
   */
  createSignedKycUrl(objectKey: string, ttlSeconds = 300): string {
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
