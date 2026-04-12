import nodemailer from 'nodemailer';
import { resolveCategoryLabel, resolveProductTypeLabel } from '@/data/product-tree';

const SMTP_HOST = process.env.SMTP_HOST || '127.0.0.1';
const SMTP_PORT = Number(process.env.SMTP_PORT || 1025);
const SMTP_USER = process.env.SMTP_USER || '';
const SMTP_PASS = process.env.SMTP_PASS || '';
const FROM_EMAIL = process.env.SMTP_FROM_EMAIL || 'giftfit@localhost.dev';
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'SecretGiver';
const SITE_CLAIM = process.env.NEXT_PUBLIC_SITE_CLAIM || 'Niespodzianka w idealnym rozmiarze';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
const LOGO_URL = process.env.NEXT_PUBLIC_LOGO_URL || `${SITE_URL}/logo.svg`;

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: SMTP_PORT,
  secure: false,
  auth: SMTP_USER
    ? {
        user: SMTP_USER,
        pass: SMTP_PASS,
      }
    : undefined,
});

function formatProductLabel(category: string, productType?: string): string {
  const categoryLabel = resolveCategoryLabel(category);
  if (productType) {
    const productTypeLabel = resolveProductTypeLabel(category, productType);
    return productTypeLabel ? `${categoryLabel} - ${productTypeLabel}` : categoryLabel;
  }
  return categoryLabel;
}

/**
 * Send Secret Giver request to recipient
 */
export type SGRequestEmailPayload = {
  to: string;
  category: string;
  productType?: string;
  senderName?: string; // undefined if anonymous
  isFromCircleMember: boolean;
  isAnonymous: boolean;
  token: string; // for public access link
  hasAccount: boolean; // true if recipient already has account
};

export async function sendSecretGiverRequestEmail(payload: SGRequestEmailPayload) {
  const categoryLabel = formatProductLabel(payload.category, payload.productType);
  const respondUrl = payload.hasAccount
    ? `${SITE_URL}/dashboard?sg_request=${payload.token}`
    : `${SITE_URL}/public/secret-giver/${payload.token}`;

  // Determine message content based on conditions
  let greeting = 'Cześć!';
  let messageBody = '';

  if (payload.isAnonymous) {
    messageBody = `Ktoś z Twoich znajomych chce kupić Ci prezent-niespodziankę. Potrzebuje Twojego <strong>${categoryLabel}</strong>.`;
  } else if (payload.senderName) {
    messageBody = `<strong>${payload.senderName}</strong> chce kupić Ci idealny prezent. Potrzebuje Twojego <strong>${categoryLabel}</strong>.`;
  }

  const subject = payload.isAnonymous
    ? `🎁 Ktoś chce kupić Ci prezent! Podaj ${categoryLabel}`
    : `🎁 ${payload.senderName} prosi o ${categoryLabel}`;

  const html = `
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#061423;padding:40px 0;font-family:'DM Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#0B1E33;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#061423;padding:36px 32px;text-align:center;border-bottom:1px solid rgba(155,126,200,0.12);">
              <p style="margin:0 0 6px 0;color:#D4A843;font-size:11px;font-weight:500;letter-spacing:0.15em;text-transform:uppercase;">${SITE_NAME}</p>
              <h1 style="margin:0;color:#E8E2F0;font-size:26px;font-weight:300;letter-spacing:0.01em;font-family:'Cormorant Garamond','Georgia',serif;">Prośba o rozmiar</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;color:#C8C2D4;font-size:15px;line-height:1.7;">
              <p style="margin-top:0;color:#E8E2F0;">${greeting}</p>
              <p>${messageBody}</p>
              <p style="text-align:center;margin:32px 0;">
                <a href="${respondUrl}" style="display:inline-block;padding:14px 36px;border-radius:14px;background:#9B7EC8;color:#ffffff;text-decoration:none;font-weight:500;font-size:14px;">
                  Podaj rozmiar
                </a>
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#112840;border-radius:12px;margin:24px 0;">
                <tr>
                  <td style="padding:16px 20px;color:#9B95A8;font-size:13px;line-height:1.5;">
                    <span style="color:#D4A843;">Uwaga:</span> Nadawca będzie miał dostęp do Twojego rozmiaru przez 48 godzin.
                  </td>
                </tr>
              </table>
              ${!payload.hasAccount ? `
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-top:1px solid rgba(155,126,200,0.12);margin-top:24px;">
                <tr>
                  <td style="padding-top:24px;color:#9B95A8;font-size:13px;line-height:1.6;">
                    <strong style="color:#E8E2F0;">Nie masz jeszcze konta?</strong><br/>
                    Zapisz wszystkie swoje rozmiary w jednym miejscu. Otrzymaj <strong style="color:#E8E2F0;">2 darmowe pytania</strong> o rozmiar po rejestracji.
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:16px;text-align:center;">
                    <a href="${SITE_URL}/auth/register" style="display:inline-block;padding:12px 28px;border-radius:14px;border:1px solid rgba(155,126,200,0.3);color:#9B7EC8;text-decoration:none;font-weight:500;font-size:13px;">
                      Stwórz konto ${SITE_NAME}
                    </a>
                  </td>
                </tr>
              </table>
              ` : ''}
              <p style="margin-bottom:0;margin-top:28px;color:#9B95A8;font-size:13px;">Do zobaczenia,<br/><span style="color:#E8E2F0;">Zespół ${SITE_NAME}</span></p>
            </td>
          </tr>
          <tr>
            <td style="background:rgba(6,20,35,0.6);padding:20px 32px;text-align:center;color:#6B6580;font-size:11px;line-height:1.5;">
              Otrzymałeś tę wiadomość, ponieważ ktoś wpisał Twój adres e-mail w ${SITE_NAME}. Jeśli to pomyłka, zignoruj tę wiadomość.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  `;

  await transporter.sendMail({
    from: FROM_EMAIL,
    to: payload.to,
    subject,
    html,
  });
}

/**
 * Send notification to sender when request is approved
 */
export type SGApprovedEmailPayload = {
  to: string;
  recipientIdentifier: string;
  category: string;
  productType?: string;
  expiresAt: Date;
};

export async function sendSecretGiverApprovedEmail(payload: SGApprovedEmailPayload) {
  const categoryLabel = formatProductLabel(payload.category, payload.productType);
  const expiresIn = Math.round((payload.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60)); // hours
  const dashboardUrl = `${SITE_URL}/dashboard?tab=secret-giver`;

  const subject = `✅ Rozmiar udostępniony! Otrzymałeś dostęp do ${categoryLabel}`;

  const html = `
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#061423;padding:40px 0;font-family:'DM Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#0B1E33;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#061423;padding:36px 32px;text-align:center;border-bottom:1px solid rgba(155,126,200,0.12);">
              <p style="margin:0 0 6px 0;color:#D4A843;font-size:11px;font-weight:500;letter-spacing:0.15em;text-transform:uppercase;">${SITE_NAME}</p>
              <h1 style="margin:0;color:#E8E2F0;font-size:26px;font-weight:300;letter-spacing:0.01em;font-family:'Cormorant Garamond','Georgia',serif;">Rozmiar udostępniony</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;color:#C8C2D4;font-size:15px;line-height:1.7;">
              <p style="margin-top:0;color:#E8E2F0;">Świetna wiadomość</p>
              <p><strong style="color:#E8E2F0;">${payload.recipientIdentifier}</strong> udostępnił Ci rozmiar.</p>
              <p>Twoja prośba o <strong style="color:#E8E2F0;">${categoryLabel}</strong> została zaakceptowana. Masz dostęp przez <strong style="color:#D4A843;">${expiresIn} godzin</strong>.</p>
              <p style="text-align:center;margin:32px 0;">
                <a href="${dashboardUrl}" style="display:inline-block;padding:14px 36px;border-radius:14px;background:#9B7EC8;color:#ffffff;text-decoration:none;font-weight:500;font-size:14px;">
                  Zobacz rozmiar
                </a>
              </p>
              <p style="margin-bottom:0;margin-top:28px;color:#9B95A8;font-size:13px;">Powodzenia w zakupach,<br/><span style="color:#E8E2F0;">Zespół ${SITE_NAME}</span></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  `;

  await transporter.sendMail({
    from: FROM_EMAIL,
    to: payload.to,
    subject,
    html,
  });
}

/**
 * Send notification to sender when request is rejected
 */
export type SGRejectedEmailPayload = {
  to: string;
  recipientIdentifier: string;
  category: string;
  productType?: string;
};

export async function sendSecretGiverRejectedEmail(payload: SGRejectedEmailPayload) {
  const categoryLabel = formatProductLabel(payload.category, payload.productType);

  const subject = `❌ Prośba odrzucona - ${categoryLabel}`;

  const html = `
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#061423;padding:40px 0;font-family:'DM Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#0B1E33;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#061423;padding:36px 32px;text-align:center;border-bottom:1px solid rgba(155,126,200,0.12);">
              <p style="margin:0 0 6px 0;color:#D4A843;font-size:11px;font-weight:500;letter-spacing:0.15em;text-transform:uppercase;">${SITE_NAME}</p>
              <h1 style="margin:0;color:#E8E2F0;font-size:26px;font-weight:300;letter-spacing:0.01em;font-family:'Cormorant Garamond','Georgia',serif;">Prośba odrzucona</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;color:#C8C2D4;font-size:15px;line-height:1.7;">
              <p style="margin-top:0;color:#9B95A8;">Niestety</p>
              <p><strong style="color:#E8E2F0;">${payload.recipientIdentifier}</strong> odrzucił Twoją prośbę o <strong style="color:#E8E2F0;">${categoryLabel}</strong>.</p>
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#112840;border-radius:12px;margin:20px 0;">
                <tr>
                  <td style="padding:16px 20px;color:#9B95A8;font-size:13px;">
                    Wykorzystana pula Secret Giver nie została zwrócona.
                  </td>
                </tr>
              </table>
              <p style="margin-bottom:0;color:#9B95A8;font-size:13px;"><span style="color:#E8E2F0;">Zespół ${SITE_NAME}</span></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  `;

  await transporter.sendMail({
    from: FROM_EMAIL,
    to: payload.to,
    subject,
    html,
  });
}

/**
 * Send notification when request expires
 */
export type SGExpiredEmailPayload = {
  to: string;
  recipientIdentifier: string;
  category: string;
  productType?: string;
  reason: 'timeout' | 'access_expired';
};

export async function sendSecretGiverExpiredEmail(payload: SGExpiredEmailPayload) {
  const categoryLabel = formatProductLabel(payload.category, payload.productType);

  const subject = payload.reason === 'timeout' 
    ? `⏰ Prośba wygasła - ${categoryLabel}`
    : `⏰ Dostęp wygasł - ${categoryLabel}`;

  const message = payload.reason === 'timeout'
    ? `Użytkownik <strong>${payload.recipientIdentifier}</strong> nie odpowiedział na Twoją prośbę o <strong>${categoryLabel}</strong> w czasie 72 godzin.`
    : `Twój czasowy dostęp do <strong>${categoryLabel}</strong> od <strong>${payload.recipientIdentifier}</strong> wygasł po 48 godzinach.`;

  const html = `
  <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#061423;padding:40px 0;font-family:'DM Sans','Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="background:#0B1E33;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background:#061423;padding:36px 32px;text-align:center;border-bottom:1px solid rgba(155,126,200,0.12);">
              <p style="margin:0 0 6px 0;color:#D4A843;font-size:11px;font-weight:500;letter-spacing:0.15em;text-transform:uppercase;">${SITE_NAME}</p>
              <h1 style="margin:0;color:#E8E2F0;font-size:26px;font-weight:300;letter-spacing:0.01em;font-family:'Cormorant Garamond','Georgia',serif;">Prośba wygasła</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;color:#C8C2D4;font-size:15px;line-height:1.7;">
              <p style="margin-top:0;color:#9B95A8;">Niestety</p>
              <p>${message}</p>
              <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#112840;border-radius:12px;margin:20px 0;">
                <tr>
                  <td style="padding:16px 20px;color:#9B95A8;font-size:13px;">
                    Wykorzystana pula Secret Giver nie została zwrócona.
                  </td>
                </tr>
              </table>
              <p style="margin-bottom:0;color:#9B95A8;font-size:13px;"><span style="color:#E8E2F0;">Zespół ${SITE_NAME}</span></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
  `;

  await transporter.sendMail({
    from: FROM_EMAIL,
    to: payload.to,
    subject,
    html,
  });
}

