import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';

const AWS_REGION = process.env.AWS_REGION || 'ap-south-2';
const SES_FROM_EMAIL = process.env.SES_FROM_EMAIL || '';

const sesClient = new SESClient({
  region: AWS_REGION,
  credentials:
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
      ? {
          accessKeyId: process.env.AWS_ACCESS_KEY_ID,
          secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        }
      : undefined,
});

export async function sendOtpEmail(toEmail: string, code: string, purpose: 'verification' | 'password_reset'): Promise<boolean> {
  if (!SES_FROM_EMAIL || !toEmail) {
    console.info(`[OTP:${purpose}] Generated 6-digit code for ${toEmail}`);
    return false;
  }

  const subject =
    purpose === 'password_reset'
      ? 'JOD — Password Reset Verification Code'
      : 'JOD — Email Verification Code';

  const bodyText = `Your JOD verification code is: ${code}\n\nThis code expires in 5 minutes. Do not share it with anyone.`;

  try {
    await sesClient.send(
      new SendEmailCommand({
        Source: SES_FROM_EMAIL,
        Destination: { ToAddresses: [toEmail] },
        Message: {
          Subject: { Data: subject, Charset: 'UTF-8' },
          Body: { Text: { Data: bodyText, Charset: 'UTF-8' } },
        },
      })
    );
    return true;
  } catch (err) {
    console.error('[SES] Failed to send OTP email:', err);
    return false;
  }
}
