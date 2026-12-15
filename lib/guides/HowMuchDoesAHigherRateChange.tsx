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
import { formatCurrency, formatPercent } from '@/lib/format';
import { ClozableBlurb } from '@/components/mui/ClozableBlurb';
import { guideFaqs } from '@/lib/guides/guideFaqs';
import {
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_DOWN_PERCENT,
  EXAMPLE_ESTIMATED_HOME_PRICE,
  EXAMPLE_FULL_PCT_IMPACT,
  EXAMPLE_HALF_PCT_IMPACT,
  EXAMPLE_HOME_PRICE,
  EXAMPLE_HOUSING_LINE_PAYMENT,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_OTHER_DEBTS,
  EXAMPLE_QUARTER_PCT_IMPACT,
  EXAMPLE_RATE,
  EXAMPLE_RATE_AS_OF_LABEL,
  EXAMPLE_TAX_RATE,
  EXAMPLE_TERM_YEARS,
  EXAMPLE_TOTAL_DEBT_LINE_PAYMENT,
  HOUSING_SHARE_LINE,
  RATE_SENSITIVITY_EXAMPLE_DTI_HREF,
  RATE_SENSITIVITY_EXAMPLE_HREF,
  RATE_SENSITIVITY_EXAMPLE_ROWS,
  RATE_SENSITIVITY_GUIDE_REVIEWED_LABEL,
  RATE_SENSITIVITY_GUIDE_SLUG,
  RATE_SENSITIVITY_GUIDE_SOURCES,
  TOTAL_DEBT_SHARE_LINE,
  exampleRow,
  guideSource,
  type RateChange,
  type RateSensitivityExampleRow,
} from '@/lib/guides/rateSensitivityGuideExample';

const SLUG = RATE_SENSITIVITY_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];
const base = exampleRow(0);
const quarterUp = exampleRow(0.25);
const halfUp = exampleRow(0.5);
const fullUp = exampleRow(1);
const halfDown = exampleRow(-0.5);
const fullDown = exampleRow(-1);

function versusLabel(change: RateChange): string {
  if (change === 0) return 'Example default';
  const amount = Math.abs(change);
  const unit = amount === 1 ? 'point' : 'points';
  return `${amount} ${unit} ${change > 0 ? 'higher' : 'lower'}`;
}

function budgetLabel(row: RateSensitivityExampleRow): string {
  if (row.fitsBudget) return 'Within both lines';
  if (!row.fitsHousingLine && !row.fitsTotalDebtLine) return 'Over both lines';
  if (!row.fitsHousingLine) return 'Over the housing line';
  return 'Over the total-debt line';
}

function changeLabel(row: RateSensitivityExampleRow): string {
  if (row.paymentChange === 0) return 'Same payment';
  const gap = formatCurrency(Math.abs(row.paymentChange));
  return row.paymentChange > 0 ? `${gap} more` : `${gap} less`;
}

export function HowMuchDoesAHigherRateChange() {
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
          In this example, half a point higher adds {formatCurrency(halfUp.paymentChange)} a month, and a full point
          higher adds {formatCurrency(fullUp.paymentChange)}. Those payments are over the budget lines.
        </Typography>
        <Typography variant="body1" color="text.secondary">
          On a labeled {formatCurrency(EXAMPLE_HOME_PRICE)} home with {EXAMPLE_DOWN_PERCENT}% down, principal and
          interest is {formatCurrency(base.monthlyPI)} at the calculator&apos;s {EXAMPLE_RATE}% example rate. A rate{' '}
          {versusLabel(0.5)} is {formatCurrency(halfUp.monthlyPI)}. A rate {versusLabel(1)} is{' '}
          {formatCurrency(fullUp.monthlyPI)}. The {EXAMPLE_RATE}% housing payment is within the {HOUSING_SHARE_LINE}/
          {TOTAL_DEBT_SHARE_LINE} planning lines, with {formatCurrency(base.housingRoom)} of room on housing. A rate{' '}
          {versusLabel(0.25)} is over the housing line. The half-point and full-point higher payments are over both
          lines. This page does not treat a payment over those lines as a fit. Every dollar here is an example.
        </Typography>
      </Paper>

      <p>
        A higher interest rate raises the principal and interest on the same loan. It does not, by itself, change the
        property tax or the insurance premium. The question is how many dollars that rate gap adds, and whether the
        new payment still fits the income and the other monthly debts.
      </p>
      <p>
        This guide runs one labeled example through Dett&apos;s{' '}
        <Link href={RATE_SENSITIVITY_EXAMPLE_HREF}>interest sensitivity calculator</Link>. It compares the payments the
        calculator charts around its {EXAMPLE_RATE}% default, then checks each one against example income and example
        monthly debts. It does not promise a rate, a payment, or a loan, and it does not say where rates are headed.
      </p>
      <p>
        Replacing a loan you already have is a different question. Use the{' '}
        <Link href="/guides/should-i-refinance">refinance guide</Link> for break-even on closing costs. The rest of the
        monthly housing cost, beyond the tax and insurance this calculator already adds, is in the{' '}
        <Link href="/guides/true-monthly-mortgage-payment">true monthly mortgage payment guide</Link>.
      </p>

      <h2>What a higher rate changes</h2>
      <p>
        Principal and interest is the amortizing payment on the loan amount, the interest rate, and the term. The{' '}
        <a href={guideSource('cfpbToolkit')}>CFPB home loan toolkit</a> says that payment depends on the loan amount,
        the interest rate, and the number of years it takes to repay the loan. On a fixed-rate loan the rate in this
        math stays the same for the whole term. A higher rate means more of each payment is interest, so the scheduled
        payment is higher.
      </p>
      <p>
        The <a href={guideSource('cfpbDti')}>CFPB defines debt-to-income</a> as all monthly debt payments divided by
        gross monthly income. Gross income is pay before taxes. Different products and lenders use different limits. A
        share under a line in this example is not a decision on a loan.
      </p>

      <h2>
        Labeled example: a {formatCurrency(EXAMPLE_HOME_PRICE)} home, {EXAMPLE_DOWN_PERCENT}% down
      </h2>
      <p>
        Open <Link href={RATE_SENSITIVITY_EXAMPLE_HREF}>this labeled example</Link> in the interest sensitivity
        calculator. The <a href={guideSource('cfpbExploreRates')}>CFPB explore-rates examples</a> start from a{' '}
        {formatCurrency(EXAMPLE_HOME_PRICE)} house with {EXAMPLE_DOWN_PERCENT}% down. This page uses that same price and
        down payment. The payments below are Dett&apos;s calculator math. They are not a set of offered rates.
      </p>
      <ul>
        <li>Example home price: {formatCurrency(EXAMPLE_HOME_PRICE)}</li>
        <li>
          Example down payment: {EXAMPLE_DOWN_PERCENT}% ({formatCurrency(EXAMPLE_HOME_PRICE - EXAMPLE_LOAN_AMOUNT)}), so
          the example loan is {formatCurrency(EXAMPLE_LOAN_AMOUNT)} for {EXAMPLE_TERM_YEARS} years.
        </li>
        <li>
          Example rate: {EXAMPLE_RATE}% fixed. This is Dett&apos;s calculator default, the{' '}
          <a href={guideSource('freddiePmms')}>Freddie Mac PMMS</a> 30-year figure for the {EXAMPLE_RATE_AS_OF_LABEL}.
          It is an illustration. The link passes {EXAMPLE_RATE}% so the comparison stays on that default. It is not a
          rate you will be offered, and it is not a forecast.
        </li>
        <li>
          Example property tax: the calculator does not take a home price. It estimates the price as 1.25 times the
          loan, which is {formatCurrency(EXAMPLE_ESTIMATED_HOME_PRICE)} here, then applies {EXAMPLE_TAX_RATE}%. That is{' '}
          {formatCurrency(EXAMPLE_MONTHLY_TAX)} a month. A {EXAMPLE_TAX_RATE}% tax on the{' '}
          {formatCurrency(EXAMPLE_HOME_PRICE)} price itself would be $400 a month. The tables use{' '}
          {formatCurrency(EXAMPLE_MONTHLY_TAX)} so they match the prefilled link.
        </li>
        <li>
          Example insurance: {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a year ({formatCurrency(EXAMPLE_MONTHLY_INSURANCE)}{' '}
          a month). Tax and insurance stay the same at every rate below.
        </li>
        <li>
          Example income: {formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year ({formatCurrency(EXAMPLE_MONTHLY_INCOME)} a
          month, before taxes). Example other debts: {formatCurrency(EXAMPLE_OTHER_DEBTS)} a month.
        </li>
      </ul>
      <p>
        The <a href={guideSource('cfpbToolkit')}>CFPB toolkit</a> says a total monthly home payment includes principal
        and interest, mortgage insurance, property taxes, homeowner&apos;s insurance, and HOA fees when they apply. It
        also says a loan with less than a 20% down payment generally means you buy mortgage insurance. This example is{' '}
        {EXAMPLE_DOWN_PERCENT}% down, and the rate calculator does not add mortgage insurance or HOA dues. How that
        insurance is priced is in the <Link href="/guides/how-much-is-pmi">PMI guide</Link>. A row inside the lines
        below can still be tight once those costs are added.
      </p>

      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Example rate</th>
              <th>Versus {EXAMPLE_RATE}%</th>
              <th>Example monthly P&I</th>
              <th>Change in P&I</th>
              <th>Example interest over 30 years</th>
            </tr>
          </thead>
          <tbody>
            {RATE_SENSITIVITY_EXAMPLE_ROWS.map((row) => (
              <tr key={row.rateLabel}>
                <td>{row.rateLabel}</td>
                <td>{versusLabel(row.rateChange)}</td>
                <td>{formatCurrency(row.monthlyPI)}</td>
                <td>{changeLabel(row)}</td>
                <td>{formatCurrency(row.totalInterest)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        Interest over 30 years is the example interest if that rate stayed in place for the full term. The calculator
        also prints averaged impacts, because a move down is not the same dollar amount as a move up. In this example a
        rate 0.25 points higher adds {formatCurrency(quarterUp.paymentChange)}, and the ±0.25% card shows{' '}
        {formatCurrency(EXAMPLE_QUARTER_PCT_IMPACT)}. A rate 0.5 points higher adds {formatCurrency(halfUp.paymentChange)}, while a rate 0.5 points
        lower is {formatCurrency(Math.abs(halfDown.paymentChange))} less. The ±0.5% card
        averages those two moves and shows {formatCurrency(EXAMPLE_HALF_PCT_IMPACT)}. A rate 1 point higher adds{' '}
        {formatCurrency(fullUp.paymentChange)}, while a rate 1 point lower is{' '}
        {formatCurrency(Math.abs(fullDown.paymentChange))} less. The ±1% card averages those two moves and shows{' '}
        {formatCurrency(EXAMPLE_FULL_PCT_IMPACT)}. The higher-rate column is the one that answers the question.
      </p>

      <h2>Check each payment against income and monthly debts</h2>
      <p>
        The housing share is the example housing payment divided by the example gross income. Housing here is principal
        and interest plus {formatCurrency(EXAMPLE_MONTHLY_TAX)} of estimated tax and{' '}
        {formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} of insurance. The total share adds the{' '}
        {formatCurrency(EXAMPLE_OTHER_DEBTS)} of other debts first. The housing line in the table is the{' '}
        <a href={guideSource('cfpbToolkit')}>CFPB toolkit</a> rule of thumb: the monthly home payment at or below{' '}
        {HOUSING_SHARE_LINE}% of income before taxes. On this income that line is{' '}
        {formatCurrency(EXAMPLE_HOUSING_LINE_PAYMENT)} a month. Lenders may go higher or lower once they see the rest of
        the file.
      </p>
      <p>
        The total-debt line is {TOTAL_DEBT_SHARE_LINE}%. <a href={guideSource('fannieDti')}>Fannie Mae</a> sets a 36%
        maximum total debt-to-income ratio for manually underwritten loans. That maximum can go up to 45% when the
        credit score and reserve requirements in the Eligibility Matrix are met, and Desktop Underwriter allows up to
        50%. On this income the 36% line is {formatCurrency(EXAMPLE_TOTAL_DEBT_LINE_PAYMENT)} a month for housing plus
        the other debts. A share under a higher program maximum is not the same as the payment fitting the budget.
      </p>

      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Example rate</th>
              <th>Example housing</th>
              <th>Housing share of income</th>
              <th>Housing plus debts, share of income</th>
              <th>
                {HOUSING_SHARE_LINE}/{TOTAL_DEBT_SHARE_LINE} lines in this example
              </th>
            </tr>
          </thead>
          <tbody>
            {RATE_SENSITIVITY_EXAMPLE_ROWS.map((row) => (
              <tr key={row.rateLabel}>
                <td>{row.rateLabel}</td>
                <td>{formatCurrency(row.monthlyHousing)}</td>
                <td>{formatPercent(row.housingShare)}</td>
                <td>{formatPercent(row.totalDebtShare)}</td>
                <td>{budgetLabel(row)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>Every figure in both tables is an example from the assumptions above.</p>
      <ul>
        <li>
          <strong>{EXAMPLE_RATE}% in this example.</strong> Principal and interest is {formatCurrency(base.monthlyPI)}.
          Housing is {formatCurrency(base.monthlyHousing)}, which is {formatPercent(base.housingShare)} of income.
          Housing plus the other debts is {formatPercent(base.totalDebtShare)}. Both shares are within the planning
          lines. The room under the housing line is {formatCurrency(base.housingRoom)} a month. The room under the
          total-debt line is {formatCurrency(base.totalDebtRoom)} a month. That room is the rate cushion in this
          example. It is not a decision on a loan, and {EXAMPLE_RATE}% is not a rate you will be offered.
        </li>
        <li>
          <strong>0.25 points higher ({quarterUp.rateLabel}).</strong> Principal and interest rises by{' '}
          {formatCurrency(quarterUp.paymentChange)}, to {formatCurrency(quarterUp.monthlyPI)}. Housing is{' '}
          {formatCurrency(quarterUp.monthlyHousing)}, or {formatPercent(quarterUp.housingShare)} of income, which is{' '}
          {formatCurrency(Math.abs(quarterUp.housingRoom))} over the housing line. The total with other debts is{' '}
          {formatPercent(quarterUp.totalDebtShare)}, still {formatCurrency(quarterUp.totalDebtRoom)} under the
          total-debt line. A share under one line does not make this a fit. This page does not treat this payment as a
          fit for the example budget.
        </li>
        <li>
          <strong>0.5 points higher ({halfUp.rateLabel}).</strong> Principal and interest rises by{' '}
          {formatCurrency(halfUp.paymentChange)}, to {formatCurrency(halfUp.monthlyPI)}. That increase is larger than
          both the {formatCurrency(base.housingRoom)} housing room and the {formatCurrency(base.totalDebtRoom)}{' '}
          total-debt room. Housing is {formatPercent(halfUp.housingShare)} and the total with other debts is{' '}
          {formatPercent(halfUp.totalDebtShare)}. Both are over the lines, by{' '}
          {formatCurrency(Math.abs(halfUp.housingRoom))} on housing and{' '}
          {formatCurrency(Math.abs(halfUp.totalDebtRoom))} on the total. This page does not treat this payment as a fit.
        </li>
        <li>
          <strong>1 point higher ({fullUp.rateLabel}).</strong> Principal and interest rises by{' '}
          {formatCurrency(fullUp.paymentChange)}, to {formatCurrency(fullUp.monthlyPI)}. Housing is{' '}
          {formatPercent(fullUp.housingShare)} and the total with other debts is {formatPercent(fullUp.totalDebtShare)},
          over both lines. That total is still under the 45% and 50% program maximums in the{' '}
          <a href={guideSource('fannieDti')}>Fannie Mae Selling Guide</a>. Being under a program maximum is not the same
          as fitting this budget. This page does not treat this payment as a fit.
        </li>
      </ul>
      <p>
        The rows below {EXAMPLE_RATE}% also stay within both lines, because the payment is smaller. That is payment
        math on this example. It is not a suggestion to wait for a lower rate.
      </p>
      <p>
        The rate cushion in this example is less than 0.25 percentage points on the housing line, and less than 0.5
        percentage points on the total-debt line. A higher rate that crosses a line is not a fit here, even when the
        other line still has room, and even when a program maximum is higher.
      </p>
      <p>
        <Link href={RATE_SENSITIVITY_EXAMPLE_DTI_HREF}>Open the {EXAMPLE_RATE}% example in the DTI calculator</Link> to
        change the income or the other debts. The mortgage line is the example principal and interest (
        {formatCurrency(base.monthlyPI)}). The tax line is the calculator&apos;s estimated annual tax (
        {formatCurrency(EXAMPLE_MONTHLY_TAX * 12)}), and insurance is {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a year,
        so the housing total matches the {formatCurrency(base.monthlyHousing)} example payment.
      </p>

      <Alert severity="warning" sx={{ my: 3, borderRadius: '4px' }}>
        Planning lines are for education. They are not a promise that a payment will fit your budget, and they are not a
        decision on a loan. The example rate is an illustration from the {EXAMPLE_RATE_AS_OF_LABEL}, not a rate you will
        be offered. Change the loan amount, the rate you were quoted, taxes, insurance, income, and debts before you
        rely on this example.
      </Alert>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={RATE_SENSITIVITY_EXAMPLE_HREF}>labeled rate example</Link>, or start a fresh scenario in
          the <Link href="/calculators/interest-sensitivity">interest sensitivity calculator</Link> with your loan
          amount.
        </li>
        <li>
          Replace {EXAMPLE_RATE}% with the rate you were actually quoted. The default is an illustration from the{' '}
          {EXAMPLE_RATE_AS_OF_LABEL}, not a rate you will be offered.
        </li>
        <li>
          Read principal and interest at that rate, then at 0.5 and 1 percentage point higher. The change in housing is
          the change in principal and interest, as long as tax and insurance stay the same.
        </li>
        <li>
          Add the housing payment to your other monthly debts and divide by gross monthly income. If that share is over
          the line you can live with, the higher rate is not a fit for the budget.
        </li>
        <li>
          For mortgage insurance on a down payment under 20%, use the{' '}
          <Link href="/guides/how-much-is-pmi">PMI guide</Link>. For taxes, insurance, HOA dues, and the costs that sit
          outside the mortgage, use the{' '}
          <Link href="/guides/true-monthly-mortgage-payment">true monthly mortgage payment guide</Link>.
        </li>
        <li>
          If you already have a mortgage and you are comparing a new loan against it, use the{' '}
          <Link href="/guides/should-i-refinance">refinance guide</Link> instead of this page.
        </li>
        <li>
          See the full monthly payment at your rate, including taxes, insurance, and PMI, in the{' '}
          <Link href="/calculators/mortgage-cost">mortgage calculator</Link>.
        </li>
      </ol>

      <h2>Sources</h2>
      <ul>
        {RATE_SENSITIVITY_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={RATE_SENSITIVITY_EXAMPLE_HREF}>Dett interest sensitivity calculator</Link> (this example) and{' '}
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
        Last reviewed {RATE_SENSITIVITY_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a lender or
        broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
