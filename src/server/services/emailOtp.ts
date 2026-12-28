import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import nodemailer from 'nodemailer';

const AWS_REGION = process.env.AWS_REGION || 'ap-south-2';
const SES_FROM_EMAIL = process.env.SES_FROM_EMAIL || '';
const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

const smtpTransporter =
  SMTP_USER && SMTP_PASS
    ? nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465,
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
      })
    : null;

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
  if (!toEmail) return false;

  const subject =
    purpose === 'password_reset'
      ? 'JOD — Password Reset Verification Code'
      : 'JOD — Email Verification Code';

  const bodyText = `Your JOD verification code is: ${code}\n\nThis code expires in 5 minutes. Do not share it with anyone.`;

  if (smtpTransporter) {
    try {
      await smtpTransporter.sendMail({
        from: `JOD App <${SMTP_USER}>`,
        to: toEmail,
        subject,
        text: bodyText,
      });
      return true;
    } catch (err) {
      console.error('[SMTP] Failed to send OTP email:', err);
    }
  }

  if (!SES_FROM_EMAIL) {
    console.info(`[OTP:${purpose}] Generated 6-digit code for ${toEmail}`);
    return false;
  }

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
