import type { FlyerNumbersEmailProps } from '@/emails/FlyerNumbersEmail';
import { equalHousingLabel } from '@/lib/lo/compliance';
import type { PublicLoProfile } from '@/lib/lo/display';
import type { FlyerData } from '@/lib/lo/flyer';
import { normalizeScenario, scenarioToSearch, type FlyerScenario, type FlyerScenarioResult } from '@/lib/lo/flyerPayment';
import { formatCurrency } from '@/lib/format';
import { brandColorTokens } from '@/lib/theme/contrast';

const EMAIL_PATTERN = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]+$/;
const SCENARIO_KEYS: (keyof FlyerScenario)[] = [
  'downPercent',
  'rate',
  'termYears',
  'creditScore',
  'propertyTaxAnnual',
  'insuranceAnnual',
  'hoaMonthly',
];

export interface FlyerEmailRequest {
  slug: string;
  email: string;
  scenario: FlyerScenario;
}

/** Reads {slug, email, scenario} from the buyer's request, or null when anything is missing. */
export function parseFlyerEmailRequest(body: Record<string, unknown>): FlyerEmailRequest | null {
  const slug = typeof body.slug === 'string' ? body.slug : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!slug || email.length > 254 || !EMAIL_PATTERN.test(email)) return null;
  const raw = body.scenario;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const values = raw as Record<string, unknown>;
  const scenario = {} as Record<keyof FlyerScenario, number>;
  for (const key of SCENARIO_KEYS) {
    const value = values[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    scenario[key] = value;
  }
  return { slug, email, scenario: normalizeScenario(scenario as FlyerScenario) };
}

function money(value: number): string {
  return formatCurrency(Math.round(value));
}

/** The loan officer's brand and sign-off lines, shared by every email a flyer sends. */
export function flyerLoBrand(profile: PublicLoProfile) {
  const tokens = brandColorTokens(profile.primaryColor);
  return {
    brandColor: tokens.color,
    brandOn: tokens.on,
    logoUrl: profile.logoUrl,
    loName: profile.fullName,
    loLine: [profile.companyLine || profile.companyLegalName, `NMLS #${profile.nmlsId}`].filter(Boolean).join(' · '),
    loContact: [profile.phone, profile.email].filter(Boolean).join(' · '),
    complianceLine: `${profile.companyLegalName}${profile.companyNmlsId ? `, NMLS #${profile.companyNmlsId}` : ''}. ${equalHousingLabel(profile.equalHousingVariant)}.`,
  };
}

export function flyerEmailProps(args: {
  flyer: FlyerData;
  profile: PublicLoProfile;
  scenario: FlyerScenario;
  result: FlyerScenarioResult;
  pageUrl: string;
}): FlyerNumbersEmailProps {
  const { flyer, profile, scenario, result } = args;
  const brand = flyerLoBrand(profile);
  const rows = [
    { label: `Down payment (${scenario.downPercent}%)`, value: money(result.downPayment) },
    { label: 'Loan amount', value: money(result.loanAmount) },
    { label: 'Principal & interest', value: money(result.principalAndInterest) },
    { label: 'Property tax', value: `${money(result.propertyTax)} / mo` },
    { label: 'Homeowners insurance', value: `${money(result.insurance)} / mo` },
    ...(result.hoa > 0 ? [{ label: 'HOA', value: `${money(result.hoa)} / mo` }] : []),
    ...(result.pmi > 0 ? [{ label: 'Estimated PMI', value: `${money(result.pmi)} / mo` }] : []),
    { label: 'Estimated closing costs', value: money(result.closingCosts) },
    { label: 'Cash to close', value: money(result.cashToClose) },
    { label: 'Income to qualify', value: `about ${money(result.incomeToQualify)} / yr` },
  ];
  const realtor = flyer.realtor;
  return {
    address: flyer.address,
    priceLine: `List price ${money(result.price)}`,
    monthlyLine: `${money(result.monthlyTotal)} / mo`,
    rows,
    assumptions: `Your inputs: ${scenario.termYears}-year fixed at ${scenario.rate}%, ${scenario.downPercent}% down, credit score about ${scenario.creditScore}. Income to qualify assumes housing at 28% of gross income.`,
    reopenUrl: `${args.pageUrl}?${scenarioToSearch(scenario)}`,
    brandColor: brand.brandColor,
    brandOn: brand.brandOn,
    logoUrl: brand.logoUrl,
    loName: brand.loName,
    loLine: brand.loLine,
    loContact: brand.loContact,
    agentName: realtor?.name ?? null,
    agentLine: realtor ? [realtor.brokerage, realtor.phone, realtor.email].filter(Boolean).join(' · ') || null : null,
    complianceLine: brand.complianceLine,
  };
}
