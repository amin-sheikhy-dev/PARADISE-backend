export const otpTemplate = (code: string, expiresInMinutes: number) => `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Your verification code</title>
  </head>
  <body style="margin: 0; padding: 0; background: #f3f4f6; font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background: #f3f4f6">
      <tr>
        <td align="center" style="padding: 24px 12px">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 460px; background: #ffffff; border-top: 4px solid #4f46e5; border-radius: 12px">
            <tr>
              <td align="center" style="padding: 32px 20px 24px; color: #111827">
                <p style="margin: 0 0 20px; font-size: 13px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #4f46e5">
                  Nest Application
                </p>
                <h1 style="margin: 0 0 8px; font-size: 22px; line-height: 1.3">Verify your email</h1>
                <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.6; color: #6b7280">
                  Enter this code to confirm your email address.
                </p>

                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                  <tr>
                    <td align="center" bgcolor="#f5f3ff" style="background: #f5f3ff; border-radius: 10px; padding: 14px 20px; color: #4f46e5; font-size: 30px; font-weight: 700; letter-spacing: 6px; line-height: 1;">
                      ${code}
                    </td>
                  </tr>
                </table>

                <p style="margin: 24px 0 0; font-size: 13px; color: #6b7280">Expires in <strong>${expiresInMinutes} minutes</strong></p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding: 16px 20px; border-top: 1px solid #f3f4f6; font-size: 12px; color: #9ca3af">
                Didn't request this? You can safely ignore this email.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;
