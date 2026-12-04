import { render } from '@react-email/render';
import { Resend } from 'resend';
import LoFlyerReceiptEmail from '@/emails/LoFlyerReceiptEmail';
import { PAGE_COST_DOLLARS, PROPERTY_PAGE_LIFE_DAYS, planMoney } from '@/lib/lo/editorPlan';

export const LO_RECEIPT_FROM = 'Dett <noreply@dett.io>';

/** Sends the $2 flyer receipt. Returns false when email is not configured or Resend rejects it. */
export async function sendFlyerReceipt(input: {
  to: string;
  address: string;
  apiKey: string | null;
  send?: (message: { from: string; to: string[]; subject: string; html: string }) => Promise<boolean>;
}): Promise<boolean> {
  const html = await render(
    LoFlyerReceiptEmail({ amount: planMoney(PAGE_COST_DOLLARS), address: input.address, days: PROPERTY_PAGE_LIFE_DAYS }),
  );
  const message = {
    from: LO_RECEIPT_FROM,
    to: [input.to],
    subject: 'Your Dett.io flyer receipt',
    html,
  };
  if (input.send) return input.send(message);
  if (!input.apiKey) return false;
  const resend = new Resend(input.apiKey);
  const { error } = await resend.emails.send(message);
  if (error) {
    console.error('LO flyer receipt failed');
    return false;
  }
  return true;
}
