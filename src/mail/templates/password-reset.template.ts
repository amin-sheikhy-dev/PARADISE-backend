export const passwordResetTemplate = (link: string, expiresInMinutes: number) => `
<div style="background: #f4f4f5; padding: 24px; font-family: Arial, Helvetica, sans-serif">
  <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 8px; padding: 32px">
    <h2 style="margin: 0 0 16px; color: #111827">Reset your password</h2>

    <p style="margin: 0 0 24px; color: #374151; line-height: 1.5">
      We received a request to reset your password. Click the button below to choose a new one. This link expires in ${expiresInMinutes} minutes.
    </p>

    <a
      href="${link}"
      style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold;"
    >
      Reset password
    </a>

    <p style="margin: 24px 0 8px; color: #6b7280; font-size: 13px; line-height: 1.5">
      If the button doesn't work, copy and paste this link into your browser:
    </p>

    <p style="margin: 0; color: #2563eb; font-size: 13px; word-break: break-all">${link}</p>

    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0" />

    <p style="margin: 0; color: #9ca3af; font-size: 12px">If you didn't request this, you can safely ignore this email.</p>
  </div>
</div>
`;
