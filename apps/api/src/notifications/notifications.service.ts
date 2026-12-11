import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async sendOtp(phoneE164: string, code: string, purpose: 'PHONE_VERIFY' | 'PASSWORD_RESET'): Promise<void> {
    if (process.env.TERMII_API_KEY && !process.env.TERMII_API_KEY.includes('replace')) {
      await fetch('https://api.ng.termii.com/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: phoneE164.replace('+', ''),
          from: process.env.TERMII_SENDER_ID ?? 'iCutz',
          sms:
            purpose === 'PHONE_VERIFY'
              ? `Your iCutz verification code is ${code}. Expires in 15 minutes.`
              : `Your iCutz password reset code is ${code}. Expires in 15 minutes.`,
          type: 'plain',
          channel: 'generic',
          api_key: process.env.TERMII_API_KEY,
        }),
      });
      return;
    }
    this.logger.log(`[DEV OTP:${purpose}] ${phoneE164} -> ${code}`);
  }

  async sendPaymentReceiptEmail(input: {
    toEmail: string;
    clientName: string;
    referenceCode: string;
    amountFormatted: string;
    barberName: string;
  }): Promise<void> {
    if (process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes('replace')) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: process.env.RESEND_FROM_EMAIL ?? 'iCutz Receipts <receipts@icutz.ng>',
          to: [input.toEmail],
          subject: `Payment Confirmation ${input.referenceCode} — iCutz`,
          text: `Hi ${input.clientName}, we confirmed your payment of ${input.amountFormatted} for ${input.barberName}.`,
        }),
      });
      return;
    }
    this.logger.log(`[DEV EMAIL RECEIPT] ${input.toEmail} (${input.referenceCode}) ${input.amountFormatted}`);
  }

  async sendPushNotification(input: {
    fcmToken?: string | null;
    userId: string;
    title: string;
    body: string;
    data?: Record<string, string>;
  }): Promise<void> {
    const projectId = process.env.FCM_PROJECT_ID;
    const accessToken = process.env.FCM_ACCESS_TOKEN;

    if (input.fcmToken && projectId && accessToken && !accessToken.includes('replace')) {
      await fetch(`https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            token: input.fcmToken,
            notification: { title: input.title, body: input.body },
            data: input.data ?? {},
          },
        }),
      });
      return;
    }

    this.logger.log(`[PUSH -> ${input.userId}] ${input.title}: ${input.body}`);
  }
}
