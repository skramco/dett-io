import { render } from '@react-email/render';
import { Resend } from 'resend';
import LoFlyerReceiptEmail from '@/emails/LoFlyerReceiptEmail';
import { TECHNOLOGY_LINE } from '@/lib/lo/compliance';
import { PAGE_COST_DOLLARS, PROPERTY_PAGE_LIFE_DAYS, SOLO_PLAN_NAME, planMoney } from '@/lib/lo/editorPlan';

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

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char);
}

/**
 * Confirmation after a paid plan starts. Repeats the automatic renewal terms
 * and how to cancel (Cal. Bus. & Prof. Code 17602(a)(3); ROSCA 15 USC 8403).
 */
export function subscriptionConfirmationEmail(terms: string): { subject: string; html: string; text: string } {
  const cancel = 'To cancel, open your dashboard at https://dett.io/lo/dashboard, go to Plan, and choose Cancel. One click, no call needed.';
  const lines = [
    `Thanks for choosing the ${SOLO_PLAN_NAME} plan on Dett.io.`,
    terms,
    cancel,
    TECHNOLOGY_LINE,
  ];
  return {
    subject: `Your Dett.io ${SOLO_PLAN_NAME} plan: renewal terms`,
    html: lines.map((line) => `<p>${escapeHtml(line)}</p>`).join(''),
    text: lines.join('\n\n'),
  };
}

export async function sendSubscriptionConfirmation(input: {
  to: string;
  terms: string;
  apiKey: string | null;
  send?: (message: { from: string; to: string[]; subject: string; html: string; text: string }) => Promise<boolean>;
}): Promise<boolean> {
  const email = subscriptionConfirmationEmail(input.terms);
  const message = { from: LO_RECEIPT_FROM, to: [input.to], ...email };
  if (input.send) return input.send(message);
  if (!input.apiKey) return false;
  const resend = new Resend(input.apiKey);
  const { error } = await resend.emails.send(message);
  if (error) {
    console.error('LO subscription confirmation failed');
    return false;
  }
  return true;
}
