import { render } from '@react-email/render';
import { Resend } from 'resend';
import LoSignInCodeEmail from '@/emails/LoSignInCodeEmail';
import {
  isSixDigitCode,
  type EmailCodeIssuer,
  type EmailCodeMailer,
  type EmailCodeRequestDeps,
  type EmailCodeVerifier,
  type EmailCodeVerifyDeps,
} from '@/lib/lo/auth/emailCode';
import { createEmailCodeDirectory } from '@/lib/lo/auth/emailCodeStore';
import { createServiceRoleClient } from '@/lib/supabase/serviceRole';
import { createLoServerClient } from '@/lib/supabase/server';

export const LO_SIGN_IN_FROM = 'Dett <noreply@dett.io>';

/**
 * Supabase Auth issues the code (auth.admin.generateLink). Resend delivers it.
 * RESEND_API_KEY is read from the environment only.
 * Google client secrets are not used here. They belong in Supabase Auth settings.
 * See the "Loan officer sign-in" section of the README.
 */
function createIssuer(): EmailCodeIssuer | null {
  const admin = createServiceRoleClient();
  if (!admin) return null;
  return {
    async issue(email) {
      const { data, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
      const code = data?.properties?.email_otp;
      if (error || !code || !isSixDigitCode(code)) return { ok: false };
      return { ok: true, code };
    },
    async burn(email) {
      const { error } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
      if (error) throw new Error('email code could not be retired');
    },
  };
}

function createMailer(): EmailCodeMailer | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return null;
  return {
    async send(email, code) {
      const resend = new Resend(apiKey);
      const html = await render(LoSignInCodeEmail({ code }));
      const { error } = await resend.emails.send({
        from: LO_SIGN_IN_FROM,
        to: [email],
        subject: 'Your Dett sign-in code',
        html,
      });
      if (error) {
        console.error('LO sign-in email failed');
        return false;
      }
      return true;
    },
  };
}

export function buildEmailCodeRequestDeps(): EmailCodeRequestDeps | null {
  const admin = createServiceRoleClient();
  const issuer = createIssuer();
  const mailer = createMailer();
  if (!admin || !issuer || !mailer) return null;
  return { directory: createEmailCodeDirectory(admin), issuer, mailer };
}

export async function buildEmailCodeVerifyDeps(): Promise<EmailCodeVerifyDeps | null> {
  const admin = createServiceRoleClient();
  const issuer = createIssuer();
  const supabase = await createLoServerClient();
  if (!admin || !issuer || !supabase) return null;
  const verifier: EmailCodeVerifier = {
    async verify(email, code) {
      const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
      if (error) return 'invalid';
      if (!data.session) return 'unavailable';
      return 'valid';
    },
  };
  return { directory: createEmailCodeDirectory(admin), issuer, verifier };
}
