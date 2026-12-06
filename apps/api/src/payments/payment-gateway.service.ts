import { createHmac } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type { PaymentGateway } from '@icutz/shared';

@Injectable()
export class PaymentGatewayService {
  private readonly logger = new Logger(PaymentGatewayService.name);

  verifyPaystackSignature(rawBody: string, signature?: string): boolean {
    if (!signature) return false;
    const secret = process.env.PAYSTACK_SECRET_KEY ?? 'sk_test_replace';
    const digest = createHmac('sha512', secret).update(rawBody).digest('hex');
    return digest === signature;
  }

  verifyFlutterwaveHash(headerHash?: string): boolean {
    const expected = process.env.FLUTTERWAVE_WEBHOOK_HASH ?? 'replace-with-webhook-hash';
    return Boolean(headerHash && headerHash === expected);
  }

  async initializeCheckout(input: {
    gateway: PaymentGateway;
    email: string;
    amountKobo: number;
    reference: string;
  }): Promise<{ authorizationUrl: string; reference: string }> {
    if (input.gateway === 'PAYSTACK' && process.env.PAYSTACK_SECRET_KEY && !process.env.PAYSTACK_SECRET_KEY.includes('replace')) {
      const res = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: input.email,
          amount: input.amountKobo,
          reference: input.reference,
          channels: ['card', 'bank_transfer'],
        }),
      });
      const data = (await res.json()) as { status?: boolean; data?: { authorization_url: string } };
      if (data.status && data.data?.authorization_url) {
        return { authorizationUrl: data.data.authorization_url, reference: input.reference };
      }
    }

    this.logger.log(`[DEV CHECKOUT:${input.gateway}] ref=${input.reference} kobo=${input.amountKobo}`);
    return {
      authorizationUrl: `https://checkout.${input.gateway.toLowerCase()}.test/pay/${input.reference}`,
      reference: input.reference,
    };
  }

  async verifyTransactionStatus(
    gateway: PaymentGateway,
    reference: string,
  ): Promise<'SUCCEEDED' | 'FAILED' | 'PENDING'> {
    if (gateway === 'PAYSTACK' && process.env.PAYSTACK_SECRET_KEY && !process.env.PAYSTACK_SECRET_KEY.includes('replace')) {
      const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
      });
      const json = (await res.json()) as { data?: { status?: string } };
      if (json.data?.status === 'success') return 'SUCCEEDED';
      if (json.data?.status === 'failed' || json.data?.status === 'abandoned') return 'FAILED';
      return 'PENDING';
    }
    return 'PENDING';
  }

  async triggerRefund(input: {
    gateway: PaymentGateway;
    transactionReference: string;
    amountKobo: number;
    reason: string;
  }): Promise<{ refunded: boolean }> {
    this.logger.log(
      `[REFUND:${input.gateway}] ref=${input.transactionReference} kobo=${input.amountKobo} reason=${input.reason}`,
    );
    return { refunded: true };
  }

  async resolveLocalBankAccount(bankCode: string, accountNumber: string): Promise<{ accountName: string }> {
    if (process.env.PAYSTACK_SECRET_KEY && !process.env.PAYSTACK_SECRET_KEY.includes('replace')) {
      const res = await fetch(
        `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
        { headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` } },
      );
      const json = (await res.json()) as { status?: boolean; data?: { account_name?: string } };
      if (json.status && json.data?.account_name) {
        return { accountName: json.data.account_name };
      }
    }
    return { accountName: 'Verified Account Holder' };
  }
}
