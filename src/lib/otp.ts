export const GENERIC_OTP_MESSAGE =
  "If this email is registered and active, a verification code has been sent.";

export type OtpResult = { ok: boolean; message: string };

// Keeps the email in memory instead of the URL, so it doesn't appear in
// browser history.
let pendingEmail = "";

export function setPendingEmail(email: string) {
  pendingEmail = email;
}

export function getPendingEmail() {
  return pendingEmail;
}

// Shows only the first two characters of the name, e.g. so••••@dict.gov.ph
export function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  const visible = name.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(3, name.length - 2))}@${domain}`;
}

// Placeholder. Task 2.3 replaces this with the request-otp Edge Function.
export async function requestOtp(email: string): Promise<OtpResult> {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return { ok: true, message: GENERIC_OTP_MESSAGE };
}

// Placeholder. Task 3.3 replaces this with server-side verification.
// No code is accepted here, because OTP values must never be hardcoded.
export async function verifyOtp(
  email: string,
  code: string,
): Promise<OtpResult> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return {
    ok: false,
    message: "Verification is not connected to the server yet.",
  };
}