import nodemailer from "nodemailer";

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT ?? "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    console.warn("[email] SMTP not configured — emails will be logged to console only");
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  const from = process.env.EMAIL_FROM ?? "noreply@parkcommand.local";
  const transporter = createTransporter();

  const html = `
    <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
      <h2 style="color: #1a1a1a;">Password Reset Request</h2>
      <p>We received a request to reset the password for your LotLogic account.</p>
      <p>Click the button below to set a new password. This link expires in <strong>1 hour</strong>.</p>
      <p style="margin: 32px 0;">
        <a href="${resetUrl}"
           style="background:#2563eb;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;">
          Reset My Password
        </a>
      </p>
      <p style="color:#555;font-size:13px;">
        If you didn't request this, you can safely ignore this email — your password won't change.
      </p>
      <p style="color:#555;font-size:13px;">
        Or copy this link into your browser:<br/>
        <a href="${resetUrl}" style="color:#2563eb;">${resetUrl}</a>
      </p>
    </div>
  `;

  if (!transporter) {
    console.log(`[email] Password reset link for ${to}: ${resetUrl}`);
    return;
  }

  await transporter.sendMail({
    from,
    to,
    subject: "Reset your LotLogic password",
    html,
    text: `Reset your LotLogic password by visiting: ${resetUrl}\n\nThis link expires in 1 hour. If you didn't request this, ignore this email.`,
  });
}
