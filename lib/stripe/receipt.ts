import { render } from '@react-email/render';
import { Resend } from 'resend';
import LoCreditReceiptEmail from '@/emails/LoCreditReceiptEmail';
import { TOP_UP_AMOUNT_DOLLARS, planMoney } from '@/lib/lo/editorPlan';

export const LO_RECEIPT_FROM = 'Dett <noreply@dett.io>';

/** Sends the auto top-up receipt. Returns false when email is not configured or Resend rejects it. */
export async function sendCreditTopUpReceipt(input: {
  to: string;
  apiKey: string | null;
  send?: (message: { from: string; to: string[]; subject: string; html: string }) => Promise<boolean>;
}): Promise<boolean> {
  const amount = planMoney(TOP_UP_AMOUNT_DOLLARS);
  const html = await render(LoCreditReceiptEmail({ amount }));
  const message = {
    from: LO_RECEIPT_FROM,
    to: [input.to],
    subject: 'Your Dett.io credit receipt',
    html,
  };
  if (input.send) return input.send(message);
  if (!input.apiKey) return false;
  const resend = new Resend(input.apiKey);
  const { error } = await resend.emails.send(message);
  if (error) {
    console.error('LO credit receipt failed');
    return false;
  }
  return true;
}
