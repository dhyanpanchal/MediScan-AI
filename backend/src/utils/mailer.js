const nodemailer = require('nodemailer');

const maskEmail = (email = '') => {
  if (typeof email !== 'string' || !email.includes('@')) return '***';
  const [user, domain] = email.split('@');
  return user.length <= 2 ? '*@' + domain : user.slice(0, 2) + '***' + user.slice(-2) + '@' + domain;
};

// The SMTP account and the visible Gmail sender must always match.
function smtpConfig() {
  const user = (process.env.EMAIL_USER || process.env.SMTP_USER || '').trim();
  const host = (process.env.EMAIL_HOST || process.env.SMTP_HOST || 'smtp.gmail.com').trim();
  const port = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587);
  const gmail = host.toLowerCase() === 'smtp.gmail.com';
  const secret = process.env.EMAIL_PASS || process.env.SMTP_PASS || '';
  const pass = gmail ? secret.replace(/\s+/g, '') : secret;
  const configured = Boolean(user && pass && user !== 'your-email@gmail.com' &&
    !['your-smtp-app-password', 'your-16-character-app-password'].includes(pass));
  const from = (!gmail && process.env.EMAIL_FROM) || { name: 'MediScan AI Security', address: user };
  return { host, port, user, pass, from, configured };
}

function createTransporter({ host, port, user, pass, configured }) {
  if (!configured) throw new Error('Email service is not configured.');
  return nodemailer.createTransport({
    host, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000
  });
}

async function verifySmtpConnection() {
  const config = smtpConfig();
  const status = {
    configured: config.configured, connected: false,
    host: config.host, port: config.port, user: maskEmail(config.user)
  };
  if (!config.configured) return { ...status, error: 'Email service is not configured.' };
  try {
    await createTransporter(config).verify();
    return { ...status, connected: true, error: null };
  } catch {
    return { ...status, error: 'SMTP verification failed.' };
  }
}

async function deliver(message) {
  if (/[\s,;<>]/.test(message.to)) throw new Error('Invalid destination email.');
  const config = smtpConfig();
  const info = await createTransporter(config).sendMail({ ...message, from: config.from });
  if (!info.accepted?.length || info.rejected?.length) throw new Error('SMTP delivery rejected.');
  return { success: true, messageId: info.messageId };
}

/**
 * Send 6-digit OTP verification email to registered user.
 * Throws an error if sending fails so calling controllers can handle delivery failure accurately.
 * Never prints OTP code or credentials in logs.
 *
 * @param {string} email Destination email address
 * @param {string} otp 6-digit verification code
 * @returns {Promise<object>} Resolves after SMTP acceptance
 */
const sendOTPEmail = async (email, otp) => {
  if (!email) {
    throw new Error('Destination email is required to send security code.');
  }
  if (typeof otp !== 'string' || !/^\d{6}$/.test(otp)) {
    throw new Error('Valid 6-digit OTP is required.');
  }

  const mailOptions = {
    to: email.trim(),
    subject: 'MediScan AI - Email Verification Code',
    text: `MediScan AI Email Verification\n\nYour security code is: ${otp}\n\nThis code expires in 5 minutes. Do not share this code with anyone.\nIf you did not request this code, please secure your account.`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 10px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #121829; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
                <tr>
                  <td style="padding: 36px 36px 20px 36px; text-align: center;">
                    <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; background: linear-gradient(135deg, #8b5cf6, #06b6d4); border-radius: 12px; color: #ffffff; font-weight: 800; font-size: 22px; text-align: center; margin-bottom: 16px;">
                      M
                    </div>
                    <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0 0 8px 0; letter-spacing: -0.02em;">
                      Email Verification Code
                    </h1>
                    <p style="color: #94a3b8; font-size: 14px; margin: 0; line-height: 1.5;">
                      Use the 6-digit security code below to complete sign-in to your MediScan AI dashboard.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 36px 20px 36px; text-align: center;">
                    <div style="background: rgba(139, 92, 246, 0.08); border: 1px solid rgba(139, 92, 246, 0.25); border-radius: 12px; padding: 20px; text-align: center;">
                      <span style="font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #a78bfa; padding-left: 10px; display: inline-block;">
                        ${otp}
                      </span>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 36px 30px 36px;">
                    <p style="color: #cbd5e1; font-size: 13px; margin: 0 0 12px 0; line-height: 1.6;">
                      ⏱ This security code expires in <strong>5 minutes</strong>.
                    </p>
                    <p style="color: #64748b; font-size: 12px; margin: 0; line-height: 1.5;">
                      🔒 <strong>Security Notice:</strong> MediScan AI will never ask for your security code via phone, chat, or social media. If you did not attempt to log in, you can safely ignore this email.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 36px; background-color: rgba(255,255,255,0.02); border-top: 1px solid rgba(255,255,255,0.05); text-align: center;">
                    <p style="color: #475569; font-size: 11px; margin: 0;">
                      MediScan AI &bull; Clinical OCR & Diagnostics &bull; Automated Security Service
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  return deliver(mailOptions);
};

/**
 * Send Password Reset recovery email with security code.
 * Throws an error if sending fails.
 */
const sendPasswordResetEmail = async (email, resetCode) => {
  if (typeof resetCode !== 'string' || !/^\d{6}$/.test(resetCode)) {
    throw new Error('Valid 6-digit recovery code is required.');
  }
  if (!email) {
    throw new Error('Destination email is required for password recovery.');
  }

  const mailOptions = {
    to: email.trim(),
    subject: 'MediScan AI - Password Reset Request',
    text: `MediScan AI Password Reset\n\nA password reset request was made for your account.\nYour password recovery verification code is: ${resetCode}\n\nThis code expires in 15 minutes. If you did not request this, please ignore this email.`,
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #0b0f19; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="padding: 40px 10px;">
          <tr>
            <td align="center">
              <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 520px; background-color: #121829; border: 1px solid rgba(255,255,255,0.08); border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
                <tr>
                  <td style="padding: 36px 36px 20px 36px; text-align: center;">
                    <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; background: linear-gradient(135deg, #8b5cf6, #06b6d4); border-radius: 12px; color: #ffffff; font-weight: 800; font-size: 22px; text-align: center; margin-bottom: 16px;">
                      M
                    </div>
                    <h1 style="color: #ffffff; font-size: 22px; font-weight: 800; margin: 0 0 8px 0; letter-spacing: -0.02em;">
                      Password Recovery
                    </h1>
                    <p style="color: #94a3b8; font-size: 14px; margin: 0; line-height: 1.5;">
                      We received a request to reset the password for your MediScan AI account.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 10px 36px 20px 36px; text-align: center;">
                    <div style="background: rgba(139, 92, 246, 0.08); border: 1px solid rgba(139, 92, 246, 0.25); border-radius: 12px; padding: 20px; text-align: center;">
                      <span style="font-family: 'Courier New', Courier, monospace; font-size: 34px; font-weight: 800; letter-spacing: 10px; color: #a78bfa; padding-left: 10px; display: inline-block;">
                        ${resetCode}
                      </span>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 36px 30px 36px;">
                    <p style="color: #cbd5e1; font-size: 13px; margin: 0 0 12px 0; line-height: 1.6;">
                      ⏱ This recovery code is valid for <strong>15 minutes</strong>.
                    </p>
                    <p style="color: #64748b; font-size: 12px; margin: 0; line-height: 1.5;">
                      🔒 If you did not request a password reset, you can safely ignore this email or contact support if you suspect unauthorized access.
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 36px; background-color: rgba(255,255,255,0.02); border-top: 1px solid rgba(255,255,255,0.05); text-align: center;">
                    <p style="color: #475569; font-size: 11px; margin: 0;">
                      MediScan AI &bull; Clinical OCR & Diagnostics &bull; Automated Security Service
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `
  };

  return deliver(mailOptions);
};

module.exports = {
  sendOTPEmail,
  sendPasswordResetEmail,
  verifySmtpConnection,
  isSmtpConfigured: () => smtpConfig().configured,
  maskEmail
};
