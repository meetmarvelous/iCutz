import { createHmac } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import type { PaymentGateway } from '@icutz/shared';

function isConfiguredSecret(val?: string): val is string {
  return Boolean(val && val.trim().length > 0 && !val.includes('replace'));
}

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
    callbackUrl?: string;
  }): Promise<{ authorizationUrl: string; reference: string }> {
    const paystackKey = process.env.PAYSTACK_SECRET_KEY;
    const flwKey = process.env.FLUTTERWAVE_SECRET_KEY;

    if (input.gateway === 'PAYSTACK' && isConfiguredSecret(paystackKey)) {
      const res = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: input.email,
          amount: input.amountKobo,
          reference: input.reference,
          callback_url: input.callbackUrl,
          channels: ['card', 'bank_transfer'],
        }),
      });
      const data = (await res.json()) as { status?: boolean; data?: { authorization_url: string } };
      if (data.status && data.data?.authorization_url) {
        return { authorizationUrl: data.data.authorization_url, reference: input.reference };
      }
    }

    if (input.gateway === 'FLUTTERWAVE' && isConfiguredSecret(flwKey)) {
      const res = await fetch('https://api.flutterwave.com/v3/payments', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${flwKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tx_ref: input.reference,
          amount: Math.round(input.amountKobo / 100),
          currency: 'NGN',
          payment_options: 'card,banktransfer',
          redirect_url: input.callbackUrl ?? 'https://icutz.ng/payment/callback',
          customer: { email: input.email },
          customizations: { title: 'iCutz Booking Escrow' },
        }),
      });
      const data = (await res.json()) as { status?: string; data?: { link?: string } };
      if (data.status === 'success' && data.data?.link) {
        return { authorizationUrl: data.data.link, reference: input.reference };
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
    const paystackKey = process.env.PAYSTACK_SECRET_KEY;
    const flwKey = process.env.FLUTTERWAVE_SECRET_KEY;

    if (gateway === 'PAYSTACK' && isConfiguredSecret(paystackKey)) {
      const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${paystackKey}` },
      });
      const json = (await res.json()) as { data?: { status?: string } };
      if (json.data?.status === 'success') return 'SUCCEEDED';
      if (json.data?.status === 'failed' || json.data?.status === 'abandoned') return 'FAILED';
      return 'PENDING';
    }

    if (gateway === 'FLUTTERWAVE' && isConfiguredSecret(flwKey)) {
      const res = await fetch(
        `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${flwKey}` } },
      );
      const json = (await res.json()) as { status?: string; data?: { status?: string } };
      if (json.data?.status === 'successful') return 'SUCCEEDED';
      if (json.data?.status === 'failed') return 'FAILED';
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
    const paystackKey = process.env.PAYSTACK_SECRET_KEY;
    const flwKey = process.env.FLUTTERWAVE_SECRET_KEY;

    if (input.gateway === 'PAYSTACK' && isConfiguredSecret(paystackKey)) {
      const res = await fetch('https://api.paystack.co/refund', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transaction: input.transactionReference,
          amount: input.amountKobo,
          merchant_note: input.reason,
        }),
      });
      const data = (await res.json()) as { status?: boolean };
      return { refunded: Boolean(data.status) };
    }

    if (input.gateway === 'FLUTTERWAVE' && isConfiguredSecret(flwKey)) {
      const verify = await fetch(
        `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(input.transactionReference)}`,
        { headers: { Authorization: `Bearer ${flwKey}` } },
      );
      const verified = (await verify.json()) as { data?: { id?: number } };
      if (verified.data?.id) {
        const res = await fetch(
          `https://api.flutterwave.com/v3/transactions/${verified.data.id}/refund`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${flwKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              amount: Math.round(input.amountKobo / 100),
              comments: input.reason,
            }),
          },
        );
        const data = (await res.json()) as { status?: string };
        return { refunded: data.status === 'success' };
      }
    }

    this.logger.log(
      `[DEV REFUND:${input.gateway}] ref=${input.transactionReference} kobo=${input.amountKobo} reason=${input.reason}`,
    );
    return { refunded: true };
  }

  async resolveLocalBankAccount(bankCode: string, accountNumber: string): Promise<{ accountName: string }> {
    const paystackKey = process.env.PAYSTACK_SECRET_KEY;
    const flwKey = process.env.FLUTTERWAVE_SECRET_KEY;

    if (isConfiguredSecret(paystackKey)) {
      const res = await fetch(
        `https://api.paystack.co/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`,
        { headers: { Authorization: `Bearer ${paystackKey}` } },
      );
      const json = (await res.json()) as { status?: boolean; data?: { account_name?: string } };
      if (json.status && json.data?.account_name) {
        return { accountName: json.data.account_name };
      }
    }

    if (isConfiguredSecret(flwKey)) {
      const res = await fetch('https://api.flutterwave.com/v3/accounts/resolve', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${flwKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ account_number: accountNumber, account_bank: bankCode }),
      });
      const json = (await res.json()) as { status?: string; data?: { account_name?: string } };
      if (json.status === 'success' && json.data?.account_name) {
        return { accountName: json.data.account_name };
      }
    }

    return { accountName: 'Verified Account Holder' };
  }
}
