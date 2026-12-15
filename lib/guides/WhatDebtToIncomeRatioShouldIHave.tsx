'use client';

import Link from 'next/link';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { formatCurrency } from '@/lib/format';
import { ClozableBlurb } from '@/components/mui/ClozableBlurb';
import { guideFaqs } from '@/lib/guides/guideFaqs';
import {
  DEBTS_ONLY_AMOUNT,
  DEBTS_ONLY_SHARE,
  DTI_BEFORE_BUYING_GUIDE_REVIEWED_LABEL,
  DTI_BEFORE_BUYING_GUIDE_SLUG,
  DTI_BEFORE_BUYING_GUIDE_SOURCES,
  DTI_SCENARIOS,
  DTI_TARGET_HREF,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_CARD_MINIMUM,
  EXAMPLE_CARD_MINIMUM_LOWERED,
  EXAMPLE_CAR_PAYMENT,
  EXAMPLE_HIGHER_MORTGAGE_PAYMENT,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_MORTGAGE_PAYMENT,
  EXAMPLE_PROPERTY_TAX_ANNUAL,
  EXAMPLE_STUDENT_LOAN,
  FANNIE_DU_MAXIMUM,
  FANNIE_MANUAL_HIGHER_BAND,
  FHA_EEH_HOUSING,
  FHA_EEH_TOTAL,
  FHA_MANUAL_HOUSING,
  FHA_MANUAL_TOTAL,
  FHA_ONE_FACTOR_HOUSING,
  FHA_ONE_FACTOR_TOTAL,
  FHA_TWO_FACTOR_HOUSING,
  FHA_TWO_FACTOR_TOTAL,
  HOUSING_SHARE_LINE,
  TOTAL_DEBT_SHARE_LINE,
  VA_DTI_STANDARD,
  VA_RESIDUAL_CUSHION_PERCENT,
  dtiScenario,
  formatShare,
  guideSource,
  type DtiScenario,
} from '@/lib/guides/dtiBeforeBuyingGuideExample';

const SLUG = DTI_BEFORE_BUYING_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];
const target = dtiScenario('target');
const carPaidOff = dtiScenario('carPaidOff');
const cardsLowered = dtiScenario('cardsLowered');
const higherPayment = dtiScenario('higherPayment');

function lineLabel(row: DtiScenario): string {
  if (row.fitsBudget) return 'Within both lines';
  if (!row.fitsHousingLine && !row.fitsTotalDebtLine) return 'Over both lines';
  if (!row.fitsHousingLine) return 'Over the housing line';
  return 'Over the total-debt line';
}

export function WhatDebtToIncomeRatioShouldIHave() {
  return (
    <>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, md: 3 },
          mb: 4,
          borderRadius: '10px',
          bgcolor: '#F0FDF4',
          border: '1px solid #bbf7d0',
        }}
      >
        <Typography variant="overline" sx={{ fontWeight: 700, color: '#15803D', letterSpacing: 1 }}>
          The short answer
        </Typography>
        <Typography variant="h5" component="p" sx={{ fontWeight: 700, my: 1 }}>
          Aim for housing at or below {HOUSING_SHARE_LINE}% of gross income, and for all monthly debts at or below{' '}
          {TOTAL_DEBT_SHARE_LINE}%, and keep only a house payment that still fits
        </Typography>
        <Typography variant="body1" color="text.secondary">
          In the labeled example, the target house payment is {formatShare(target.frontEnd)} of income, inside the
          housing line, and the total with the car payment, student loan, and card minimums is{' '}
          {formatShare(target.backEnd)}, over the total-debt line. Removing the car payment brings the total to{' '}
          {formatShare(carPaidOff.backEnd)}, inside both lines. Cutting the card minimum from{' '}
          {formatCurrency(EXAMPLE_CARD_MINIMUM)} to {formatCurrency(EXAMPLE_CARD_MINIMUM_LOWERED)} leaves the total at{' '}
          {formatShare(cardsLowered.backEnd)}, still over the line. A higher house payment is over both lines. This page
          does not treat a row over either line as the payment to use. Every figure is an example.
        </Typography>
      </Paper>

      <p>
        The <a href={guideSource('cfpbDti')}>Consumer Financial Protection Bureau (CFPB)</a> defines a debt-to-income
        ratio as all monthly debt payments divided by gross monthly income. Gross income is pay before taxes. The same
        page says different loan products and lenders use different limits. A ratio under a published figure is a
        readiness check, not a decision on a loan.
      </p>
      <p>
        Front-end is the housing payment divided by gross income. Back-end adds the other monthly debts first. The{' '}
        <Link href="/learn/dti">debt-to-income glossary</Link> defines both terms. This guide does not repeat that page.
        It walks one labeled household through Dett&apos;s <Link href={DTI_TARGET_HREF}>DTI calculator</Link> with a
        target house payment, then changes one debt at a time.
      </p>

      <h2>What to aim for</h2>
      <p>
        The <a href={guideSource('cfpbToolkit')}>CFPB home loan toolkit</a> describes a mortgage lending rule of thumb:
        the total monthly home payment stays at or below {HOUSING_SHARE_LINE}% of total monthly income before taxes. A
        lender may go higher or lower once the rest of the file is in view. This page uses {HOUSING_SHARE_LINE}% as the
        housing planning line.
      </p>
      <p>
        <a href={guideSource('fannieDti')}>Fannie Mae Selling Guide B3-6-02</a>, dated April 2, 2025 on that page, sets a{' '}
        {TOTAL_DEBT_SHARE_LINE}% maximum total debt-to-income ratio for manually underwritten loans. That maximum can go
        up to {FANNIE_MANUAL_HIGHER_BAND}% when the credit score and reserve requirements in the Eligibility Matrix are
        met. For loan casefiles underwritten through Desktop Underwriter, the maximum is {FANNIE_DU_MAXIMUM}%. The same
        page lists transactions where the maximum is lower. This page uses {TOTAL_DEBT_SHARE_LINE}% as the total-debt
        planning line. The higher figures are context. A share under one of them is not the same as the payment fitting
        the budget.
      </p>
      <p>
        <a href={guideSource('hudHandbook')}>HUD Handbook 4000.1</a> lists manual ratios in the{' '}
        <a href={guideSource('hudHandbookPdf')}>August 13, 2025 handbook</a>. For a credit score of 580 or above, that
        matrix lists {FHA_MANUAL_HOUSING}% housing and {FHA_MANUAL_TOTAL}% total when no compensating factors are
        required. It lists {FHA_ONE_FACTOR_HOUSING}/{FHA_ONE_FACTOR_TOTAL} when one named factor is documented, and{' '}
        {FHA_TWO_FACTOR_HOUSING}/{FHA_TWO_FACTOR_TOTAL} when two are documented. Scores below 580, or no score, stay at{' '}
        {FHA_MANUAL_HOUSING}/{FHA_MANUAL_TOTAL} in that matrix, aside from an energy-efficient home stretch of{' '}
        {FHA_EEH_HOUSING}/{FHA_EEH_TOTAL}. The handbook home is where to check for an edition later than August 13, 2025. These bands are
        not a promise that a payment fits.
      </p>
      <p>
        <a href={guideSource('vaDti')}>38 CFR 36.4340</a> states a debt-to-income standard of {VA_DTI_STANDARD}% or less.
        Residual income is the other standard in that section. A ratio above {VA_DTI_STANDARD}% does not by itself
        decide the loan. Closer review applies unless residual income exceeds the guideline by at least{' '}
        {VA_RESIDUAL_CUSHION_PERCENT}%. Meeting the standard is not the same as the payment fitting your budget.
      </p>

      <h2>Labeled example household</h2>
      <p>
        Open <Link href={DTI_TARGET_HREF}>this labeled example</Link> in the DTI calculator. The link sets every field
        the calculator reads. The calculator page still opens on its own starting numbers when there is no link. This
        page does not change those starting numbers.
      </p>
      <ul>
        <li>
          Example gross income: {formatCurrency(EXAMPLE_MONTHLY_INCOME)} a month ({formatCurrency(EXAMPLE_ANNUAL_INCOME)}{' '}
          a year), before taxes.
        </li>
        <li>Example car payment: {formatCurrency(EXAMPLE_CAR_PAYMENT)} a month.</li>
        <li>Example student loan: {formatCurrency(EXAMPLE_STUDENT_LOAN)} a month.</li>
        <li>Example credit card minimums: {formatCurrency(EXAMPLE_CARD_MINIMUM)} a month. The balance is not used.</li>
        <li>
          Example target house payment: {formatCurrency(EXAMPLE_MORTGAGE_PAYMENT)} principal and interest,{' '}
          {formatCurrency(EXAMPLE_PROPERTY_TAX_ANNUAL)} a year of property tax ({formatCurrency(EXAMPLE_MONTHLY_TAX)} a
          month), and {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a year of insurance (
          {formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} a month). HOA is {formatCurrency(0)}.
        </li>
        <li>
          Personal loans, child support, and other debts are {formatCurrency(0)} on the link, so the calculator&apos;s
          own starting debts are not added on top.
        </li>
      </ul>
      <p>
        The calculator does not take a rate. The {formatCurrency(EXAMPLE_MORTGAGE_PAYMENT)} figure is an example
        principal-and-interest payment, not a payment from a rate quote. Before any house payment, the three debts are{' '}
        {formatCurrency(DEBTS_ONLY_AMOUNT)} a month, which is {formatShare(DEBTS_ONLY_SHARE)} of this income. Adding the
        target house payment is what the rows below measure. Housing in the calculator is principal and interest, plus
        monthly tax, insurance, and HOA.
      </p>

      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Example row</th>
              <th>Housing payment</th>
              <th>Front-end</th>
              <th>Other debts</th>
              <th>Back-end</th>
              <th>
                {HOUSING_SHARE_LINE}/{TOTAL_DEBT_SHARE_LINE} lines
              </th>
            </tr>
          </thead>
          <tbody>
            {DTI_SCENARIOS.map((row) => (
              <tr key={row.id}>
                <td>{row.label}</td>
                <td>{formatCurrency(row.housingCosts)}</td>
                <td>{formatShare(row.frontEnd)}</td>
                <td>{formatCurrency(row.nonHousingDebts)}</td>
                <td>{formatShare(row.backEnd)}</td>
                <td>{lineLabel(row)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>Every figure in the table is an example from the assumptions above.</p>

      <h2>How one debt changes the ratios</h2>
      <ul>
        <li>
          <strong>Target house payment in this example.</strong> Housing is {formatCurrency(target.housingCosts)} a
          month, {formatShare(target.frontEnd)} of income, inside the {HOUSING_SHARE_LINE}% line. The other debts are{' '}
          {formatCurrency(target.nonHousingDebts)}. The total is {formatCurrency(target.totalMonthlyDebts)},{' '}
          {formatShare(target.backEnd)} of income, over the {TOTAL_DEBT_SHARE_LINE}% line. After those payments,{' '}
          {formatCurrency(target.remainingIncome)} of gross income is left. The housing share fits. The total does not,
          so this page does not treat the current mix as ready on both lines. The total is also under the higher program
          figures cited above. Being under those figures does not move this row inside the planning line.
        </li>
        <li>
          <strong>Car payment removed.</strong> The house payment stays {formatCurrency(carPaidOff.housingCosts)} and
          the front-end stays {formatShare(carPaidOff.frontEnd)}. Other debts fall to{' '}
          {formatCurrency(carPaidOff.nonHousingDebts)}, and the total falls to{' '}
          {formatCurrency(carPaidOff.totalMonthlyDebts)}, {formatShare(carPaidOff.backEnd)} of income. Both
          planning lines are met, and {formatCurrency(carPaidOff.remainingIncome)} of gross income is left. This is the
          only row in the table that meets both lines. Paying off the {formatCurrency(EXAMPLE_CAR_PAYMENT)} payment uses
          cash. That cash check is not in this table. See the{' '}
          <Link href="/guides/car-student-loans-house-affordability">car and student loan guide</Link> for how these
          debts change a price range, and the{' '}
          <Link href="/guides/how-much-should-i-put-down-on-a-house">down payment guide</Link> for the cash cushion.
          Meeting both lines here is not a decision on a loan.
        </li>
        <li>
          <strong>Card minimum lowered.</strong> The house payment is unchanged. The card minimum goes from{' '}
          {formatCurrency(EXAMPLE_CARD_MINIMUM)} to {formatCurrency(EXAMPLE_CARD_MINIMUM_LOWERED)}. The total moves from{' '}
          {formatShare(target.backEnd)} to {formatShare(cardsLowered.backEnd)}. That is still over the{' '}
          {TOTAL_DEBT_SHARE_LINE}% line, so this page does not treat that change as enough.{' '}
          <Link href={cardsLowered.href}>Open this row in the calculator</Link> to try a different minimum.
        </li>
        <li>
          <strong>Higher house payment.</strong> Principal and interest rises to{' '}
          {formatCurrency(EXAMPLE_HIGHER_MORTGAGE_PAYMENT)}, with the same tax, insurance, and current debts. Housing is{' '}
          {formatCurrency(higherPayment.housingCosts)}, {formatShare(higherPayment.frontEnd)} of income. The total is{' '}
          {formatShare(higherPayment.backEnd)}. Both are over the planning lines, so this page does not treat the higher payment as the one to use. Housing is under the {FHA_MANUAL_HOUSING}% figure in the FHA manual matrix, and the
          total is under the {VA_DTI_STANDARD}% VA standard, the {FHA_MANUAL_TOTAL}% FHA manual figure, and the{' '}
          {FANNIE_MANUAL_HIGHER_BAND}% Fannie Mae manual band. Sitting under those figures does not make the payment a
          fit when it misses the planning lines. <Link href={higherPayment.href}>Open this row</Link> only to see the
          gap.
        </li>
      </ul>
      <p>
        <Link href={carPaidOff.href}>Open the car-payment-removed row</Link> next to the{' '}
        <Link href={target.href}>target row</Link>. Change the income or any debt and read both ratios again. The
        glossary definitions stay on <Link href="/learn/dti">/learn/dti</Link>.
      </p>

      <Alert severity="warning" sx={{ my: 3, borderRadius: '4px' }}>
        Planning lines are for education. They are not a promise that a payment will fit your budget, and they are not a
        decision on a loan. Published program figures are context from the sources below. Change the income, the house
        payment, taxes, insurance, and every debt before you rely on this example.
      </Alert>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Add the monthly debts you pay now, before any house payment. In this example those three debts are{' '}
          {formatCurrency(DEBTS_ONLY_AMOUNT)}, or {formatShare(DEBTS_ONLY_SHARE)} of income.
        </li>
        <li>
          Open the <Link href={DTI_TARGET_HREF}>labeled DTI example</Link>, or start a fresh scenario in the{' '}
          <Link href="/calculators/dti">DTI calculator</Link>. Replace the income, the principal-and-interest payment,
          taxes, insurance, and each debt. Enter card minimums, not the balances.
        </li>
        <li>
          Read the front-end ratio against the {HOUSING_SHARE_LINE}% housing line, then the back-end ratio against the{' '}
          {TOTAL_DEBT_SHARE_LINE}% total-debt line. If either share is over the line you can live with, that payment is
          not the one to use, even when it sits under a higher program figure.
        </li>
        <li>
          If the total is over the line, remove or lower one debt and run it again. In this example, removing the car
          payment crosses under the line, and lowering the card minimum does not. A higher house payment moves both
          ratios the wrong way.
        </li>
        <li>
          If you would pay a debt off with cash you also need for the down payment, check that tradeoff in the{' '}
          <Link href="/guides/car-student-loans-house-affordability">car and student loan guide</Link> and the{' '}
          <Link href="/guides/how-much-should-i-put-down-on-a-house">down payment guide</Link>. This page does not repeat
          those comparisons.
        </li>
        <li>
          Use the{' '}
          <Link href="/calculators/mortgage-cost">mortgage calculator</Link> to get the full housing payment (PITI plus PMI and HOA) that lenders count in your DTI.
        </li>
      </ol>

      <h2>Sources</h2>
      <ul>
        {DTI_BEFORE_BUYING_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={DTI_TARGET_HREF}>Dett DTI calculator</Link> (this example) and{' '}
          <Link href="/methodology">methodology</Link>
        </li>
      </ul>

      <h2>FAQs</h2>
      <Stack spacing={1}>
        {faqs.map((faq) => (
          <Accordion
            key={faq.question}
            disableGutters
            elevation={0}
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: '10px', '&:before': { display: 'none' } }}
          >
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Typography fontWeight={600}>{faq.question}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography color="text.secondary">{faq.answer}</Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Stack>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', my: 3, lineHeight: 1.7 }}>
        Last reviewed {DTI_BEFORE_BUYING_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a lender or
        broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
