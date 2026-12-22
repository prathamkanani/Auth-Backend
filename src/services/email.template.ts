export function verificationEmailTemplate(
    verificationUrl: string
): string {
    return `
    <h2>Verify your email address</h2>

    <p>Thanks for registering.</p>

    <p>Click the link below to verify your email:</p>

    <a href="${verificationUrl}">
      Verify email address
    </a>

    <p>This link expires in 24 hours.</p>

    <p>If you did not create this account,
       you can ignore this email.</p>
  `;
}

export function passwordResetEmailTemplate(
    resetUrl: string
): string {
    return `
    <h2>Reset your password</h2>

    <p>We received a request to reset your password.</p>

    <a href="${resetUrl}">
      Reset password
    </a>

    <p>This link expires in 15 minutes.</p>

    <p>If you did not request this change,
       you can ignore this email.</p>
  `;
}