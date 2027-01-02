import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses';
import nodemailer from 'nodemailer';

const AWS_REGION = process.env.AWS_REGION || 'ap-south-2';
const SES_FROM_EMAIL = process.env.SES_FROM_EMAIL || '';
const SMTP_HOST = process.env.SMTP_HOST || 'smtpout.secureserver.net';
const SMTP_PORT = Number(process.env.SMTP_PORT || 465);
const SMTP_USER = (process.env.SMTP_USER || '').trim();
const SMTP_PASS = (process.env.SMTP_PASS || '').trim();
const APP_BASE_URL = (process.env.APP_BASE_URL || 'https://jod-six.vercel.app').replace(/\/+$/, '');
const LOGO_URL = `${APP_BASE_URL}/assets/jod-logo-horizontal.png`;

const smtpTransporter =
  SMTP_USER && SMTP_PASS
    ? nodemailer.createTransport({
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465,
        requireTLS: SMTP_PORT === 587,
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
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

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface BrandedEmailOptions {
  preheader?: string;
  badgeLabel?: string;
  heading: string;
  introText: string;
  code?: string;
  detailsNote?: string;
  ctaLabel?: string;
  ctaUrl?: string;
}

export function buildBrandedEmailHtml(opts: BrandedEmailOptions): string {
  const year = new Date().getFullYear();
  const safePreheader = escapeHtml(opts.preheader || opts.heading);
  const safeBadge = escapeHtml(opts.badgeLabel || 'SECURITY & VERIFICATION');
  const safeHeading = escapeHtml(opts.heading);
  const safeIntro = escapeHtml(opts.introText);
  const safeCode = opts.code ? escapeHtml(opts.code) : '';
  const safeDetails = escapeHtml(
    opts.detailsNote ||
      'This verification code is valid for 5 minutes. For your security, never share this code with anyone — JOD Meet staff will never ask for your OTP.'
  );
  const ctaHtml =
    opts.ctaLabel && opts.ctaUrl
      ? `<tr>
          <td align="center" style="padding: 8px 0 20px 0;">
            <a href="${escapeHtml(opts.ctaUrl)}" target="_blank" style="display:inline-block;padding:13px 30px;border-radius:999px;background:linear-gradient(90deg,#FF0F80 0%,#7200D7 100%);color:#ffffff;font-family:'Poppins',Arial,sans-serif;font-size:14px;font-weight:700;text-decoration:none;">
              ${escapeHtml(opts.ctaLabel)}
            </a>
          </td>
        </tr>`
      : '';

  const codeBlockHtml = safeCode
    ? `<tr>
        <td align="center" style="padding: 8px 0 20px 0;">
          <div style="display:inline-block;background:linear-gradient(135deg,#FFF2FA 0%,#F6ECFF 100%);border:2px dashed #E61E88;border-radius:18px;padding:18px 34px;">
            <div style="font-family:'Inter',Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#7200D7;margin-bottom:6px;">
              One-Time Verification Code
            </div>
            <div style="font-family:'Poppins','Courier New',monospace;font-size:34px;font-weight:800;letter-spacing:8px;color:#250842;line-height:1.1;">
              ${safeCode}
            </div>
          </div>
        </td>
      </tr>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeHeading}</title>
</head>
<body style="margin:0;padding:0;background-color:#FDF2FA;font-family:'Inter','Segoe UI',Arial,sans-serif;color:#301050;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${safePreheader}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FDF2FA;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#ffffff;border-radius:24px;overflow:hidden;border:1px solid #F0D6EE;box-shadow:0 12px 36px rgba(48,16,80,0.08);">
          <!-- Branded Gradient Header with Logo -->
          <tr>
            <td align="center" style="background:linear-gradient(135deg,#FF0F80 0%,#B400A8 52%,#5B00C8 100%);padding:26px 24px;">
              <div style="display:inline-block;background-color:#ffffff;border-radius:18px;padding:10px 22px;box-shadow:0 8px 22px rgba(37,8,66,0.2);">
                <img src="${LOGO_URL}" alt="JOD Meet" width="128" style="display:block;height:auto;max-width:128px;border:0;" />
              </div>
              <div style="margin-top:12px;font-size:12px;font-weight:600;letter-spacing:0.6px;color:#FFE6F4;">
                Real People &bull; Real Conversations
              </div>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:32px 28px 16px 28px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" style="padding-bottom:12px;">
                    <span style="display:inline-block;padding:5px 14px;border-radius:999px;background-color:#FCE5F4;color:#B4008D;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;">
                      ${safeBadge}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom:12px;">
                    <h1 style="margin:0;font-family:'Poppins','Segoe UI',Arial,sans-serif;font-size:24px;font-weight:800;color:#250842;line-height:1.25;">
                      ${safeHeading}
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding-bottom:20px;">
                    <p style="margin:0;font-size:14px;line-height:1.65;color:#5E4E70;max-width:440px;">
                      ${safeIntro}
                    </p>
                  </td>
                </tr>
                ${codeBlockHtml}
                ${ctaHtml}
                <tr>
                  <td style="padding:14px 16px;background-color:#FFF7FC;border:1px solid #F4DCF0;border-radius:14px;">
                    <p style="margin:0;font-size:12px;line-height:1.6;color:#6B5082;text-align:center;">
                      ${safeDetails}
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Company Footer -->
          <tr>
            <td style="padding:20px 28px 26px 28px;background-color:#FAF1FC;border-top:1px solid #F0D6EE;text-align:center;">
              <p style="margin:0 0 6px 0;font-family:'Poppins','Segoe UI',Arial,sans-serif;font-size:13px;font-weight:700;color:#301050;">
                JOD Meet
              </p>
              <p style="margin:0 0 10px 0;font-size:12px;color:#6B5082;line-height:1.5;">
                Need help? Contact us at
                <a href="mailto:support@jodmeet.com" style="color:#E61E88;font-weight:700;text-decoration:none;">support@jodmeet.com</a>
                &bull;
                <a href="${APP_BASE_URL}" target="_blank" style="color:#7200D7;font-weight:700;text-decoration:none;">Visit JOD Meet</a>
              </p>
              <p style="margin:0;font-size:11px;color:#8E76A3;line-height:1.5;">
                18+ Verified Social &amp; Creator Connection Platform.<br />
                &copy; ${year} JOD Meet. All rights reserved. This is an automated email; please do not reply.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendBrandedEmail(params: {
  toEmail: string;
  subject: string;
  text: string;
  template: BrandedEmailOptions;
}): Promise<boolean> {
  if (!params.toEmail) return false;
  const html = buildBrandedEmailHtml(params.template);

  if (smtpTransporter) {
    try {
      await smtpTransporter.sendMail({
        from: `JOD Meet <${SMTP_USER}>`,
        replyTo: SMTP_USER,
        to: params.toEmail,
        subject: params.subject,
        text: params.text,
        html,
      });
      return true;
    } catch (err) {
      console.error('[SMTP] Failed to send email:', err);
    }
  }

  if (!SES_FROM_EMAIL) {
    console.info(`[Email] Skipped sending "${params.subject}" to ${params.toEmail} (SMTP/SES not configured)`);
    return false;
  }

  try {
    await sesClient.send(
      new SendEmailCommand({
        Source: SES_FROM_EMAIL,
        Destination: { ToAddresses: [params.toEmail] },
        Message: {
          Subject: { Data: params.subject, Charset: 'UTF-8' },
          Body: {
            Text: { Data: params.text, Charset: 'UTF-8' },
            Html: { Data: html, Charset: 'UTF-8' },
          },
        },
      })
    );
    return true;
  } catch (err) {
    console.error('[SES] Failed to send email:', err);
    return false;
  }
}

export async function sendOtpEmail(
  toEmail: string,
  code: string,
  purpose: 'verification' | 'password_reset'
): Promise<boolean> {
  if (!toEmail) return false;

  const isReset = purpose === 'password_reset';
  const subject = isReset
    ? 'JOD Meet — Password Reset Verification Code'
    : 'JOD Meet — Email Verification Code';

  const text = `Your JOD Meet verification code is: ${code}\n\nThis code expires in 5 minutes. Do not share it with anyone.\n\nNeed help? Contact support@jodmeet.com`;

  return sendBrandedEmail({
    toEmail,
    subject,
    text,
    template: {
      preheader: `Your JOD Meet verification code is ${code}. Expires in 5 minutes.`,
      badgeLabel: isReset ? 'Password Reset' : 'Email Verification',
      heading: isReset ? 'Reset your password' : 'Verify your email address',
      introText: isReset
        ? 'We received a request to reset your JOD Meet account password. Enter the 6-digit verification code below to continue.'
        : 'Welcome to JOD Meet! Enter the 6-digit verification code below to confirm your email address and activate your account.',
      code,
      detailsNote:
        'This verification code expires in 5 minutes. For your security, never share this code with anyone — JOD Meet support will never ask for your OTP.',
    },
  });
}
