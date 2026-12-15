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
  CROSSOVER_PAYMENT,
  EXAMPLE_AMORTIZATION_HREF,
  EXAMPLE_ANNUAL_INCOME,
  EXAMPLE_ANNUAL_TAX,
  EXAMPLE_DOWN_PAYMENT,
  EXAMPLE_DOWN_PERCENT,
  EXAMPLE_DTI_HREF,
  EXAMPLE_EXTRA_MONTHLY,
  EXAMPLE_HOME_PRICE,
  EXAMPLE_HOUSING_SHARE,
  EXAMPLE_INSURANCE_ANNUAL,
  EXAMPLE_LOAN_AMOUNT,
  EXAMPLE_MONTHLY_HOUSING,
  EXAMPLE_MONTHLY_INCOME,
  EXAMPLE_MONTHLY_INSURANCE,
  EXAMPLE_MONTHLY_PI,
  EXAMPLE_MONTHLY_TAX,
  EXAMPLE_OTHER_DEBTS,
  EXAMPLE_PAYMENT_COUNT,
  EXAMPLE_PAYMENTS,
  EXAMPLE_PI_SHARE,
  EXAMPLE_RATE,
  EXAMPLE_RATE_AS_OF_LABEL,
  EXAMPLE_TAX_RATE,
  EXAMPLE_TERM_YEARS,
  EXAMPLE_TOTAL_DEBT_SHARE,
  EXAMPLE_TOTAL_INTEREST,
  EXAMPLE_YEARS,
  FITS_BUDGET,
  FIRST_PAYMENT,
  HOUSING_SHARE_LINE,
  INTEREST_IS_LARGER_BEFORE_CROSSOVER,
  MORTGAGE_INTEREST_GUIDE_REVIEWED_LABEL,
  MORTGAGE_INTEREST_GUIDE_SLUG,
  MORTGAGE_INTEREST_GUIDE_SOURCES,
  PAYMENT_BEFORE_CROSSOVER,
  PRINCIPAL_STAYS_LARGER_AFTER_CROSSOVER,
  TOTAL_DEBT_SHARE_LINE,
  YEAR_10,
  YEAR_5,
  YEAR_5_PAYMENT,
  formatShare,
  guideSource,
} from '@/lib/guides/mortgageInterestGuideExample';

const SLUG = MORTGAGE_INTEREST_GUIDE_SLUG;
const faqs = guideFaqs[SLUG] ?? [];

export function WhyMostOfMyMortgagePaymentIsInterest() {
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
          Early payments are mostly interest because the balance is largest then. In this example, principal passes
          interest on payment {CROSSOVER_PAYMENT.month}.
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Payment 1 on the labeled loan sends {formatCurrency(FIRST_PAYMENT.interest)} to interest and{' '}
          {formatCurrency(FIRST_PAYMENT.principal)} to principal. Interest is still the larger part at the end of year 5
          and year 10. Example interest over the {EXAMPLE_PAYMENT_COUNT} payments is{' '}
          {formatCurrency(EXAMPLE_TOTAL_INTEREST)}. The example household&apos;s full housing payment, with taxes,
          insurance, and {formatCurrency(EXAMPLE_OTHER_DEBTS)} of other debts,{' '}
          {FITS_BUDGET
            ? `is inside the ${HOUSING_SHARE_LINE}/${TOTAL_DEBT_SHARE_LINE} planning lines.`
            : `is over a ${HOUSING_SHARE_LINE}/${TOTAL_DEBT_SHARE_LINE} planning line, so this page does not treat it as a payment to take.`}{' '}
          Every dollar on this page is an example.
        </Typography>
      </Paper>

      <p>
        The <a href={guideSource('cfpbPaydown')}>Consumer Financial Protection Bureau (CFPB)</a> explains that, at the
        beginning of a mortgage, you owe more interest because the loan balance is still high. Most of the monthly
        payment is applied to that interest, and the remainder is applied to principal. As the balance falls, the
        interest due each month falls with it, so more of the same payment goes to principal. Near the end of the loan,
        most of the payment pays off the last of the principal. The CFPB calls that process amortization.
      </p>
      <p>
        This guide walks one labeled example through Dett&apos;s{' '}
        <Link href={EXAMPLE_AMORTIZATION_HREF}>amortization calculator</Link>. It then checks that payment against
        example income and example monthly debts. It does not promise a rate, a payment, or a loan.
      </p>

      <h2>Labeled example: a {formatCurrency(EXAMPLE_LOAN_AMOUNT)} loan</h2>
      <p>
        Open <Link href={EXAMPLE_AMORTIZATION_HREF}>this labeled example</Link> in the amortization calculator. The link
        sets the loan, the rate, the term, and an extra payment of {formatCurrency(EXAMPLE_EXTRA_MONTHLY)}. Those are
        the fields the calculator reads from the address bar.
      </p>
      <ul>
        <li>
          Example home price: {formatCurrency(EXAMPLE_HOME_PRICE)}. Example down payment:{' '}
          {formatCurrency(EXAMPLE_DOWN_PAYMENT)} ({EXAMPLE_DOWN_PERCENT}%). Example loan:{' '}
          {formatCurrency(EXAMPLE_LOAN_AMOUNT)}, which is the calculator&apos;s starting loan amount.
        </li>
        <li>
          Example rate: {EXAMPLE_RATE}% fixed for {EXAMPLE_TERM_YEARS} years. This is Dett&apos;s calculator default, the{' '}
          <a href={guideSource('freddiePmms')}>Freddie Mac PMMS</a> 30-year figure for the {EXAMPLE_RATE_AS_OF_LABEL}. It
          is an illustration. The link passes {EXAMPLE_RATE}% so the schedule stays on that default.
        </li>
        <li>
          Example extra principal: {formatCurrency(EXAMPLE_EXTRA_MONTHLY)} a month. The schedule below is the regular
          payment only.
        </li>
        <li>
          Example property tax: {EXAMPLE_TAX_RATE}% of the price ({formatCurrency(EXAMPLE_ANNUAL_TAX)} a year,{' '}
          {formatCurrency(EXAMPLE_MONTHLY_TAX)} a month). Example insurance: {formatCurrency(EXAMPLE_INSURANCE_ANNUAL)} a
          year ({formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} a month). The amortization calculator does not include these.
          They are used only in the budget check below.
        </li>
        <li>
          The <a href={guideSource('cfpbPmi')}>CFPB</a> says conventional private mortgage insurance is usually required
          when the down payment is under 20%. This example uses {EXAMPLE_DOWN_PERCENT}% down, so the housing figure has
          no PMI line. How that premium works is in the <Link href="/guides/how-much-is-pmi">PMI guide</Link>.
        </li>
      </ul>

      <h2>Why payment 1 is mostly interest</h2>
      <p>
        The <a href={guideSource('cfpbPaydown')}>CFPB</a> says lenders use a standard formula so the principal and
        interest together pay the loan off at the end of the term. On a typical fixed-rate loan, that combined payment
        stays the same, and the split inside it changes. In this example the payment is {formatCurrency(EXAMPLE_MONTHLY_PI)}{' '}
        for all {EXAMPLE_PAYMENT_COUNT} months.
      </p>
      <p>
        Each month, interest is the remaining balance times the monthly rate. The calculator turns {EXAMPLE_RATE}% a
        year into a monthly rate by dividing by 12. On payment 1 the balance is still {formatCurrency(EXAMPLE_LOAN_AMOUNT)},
        so interest is {formatCurrency(FIRST_PAYMENT.interest)} and principal is {formatCurrency(FIRST_PAYMENT.principal)}.
        Interest is {formatShare(FIRST_PAYMENT.interestShare)} of that payment. The interest dollars do not reduce the
        balance. The <a href={guideSource('cfpbPaydown')}>CFPB</a> makes the same point: only the principal part builds
        equity.
      </p>

      <h2>The split at year 5, year 10, and the month it flips</h2>
      <p>
        The figures below are the same rows the amortization calculator builds for this example. Dollar amounts are
        rounded to the nearest dollar, which is how that calculator shows them.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Payment in this example</th>
              <th>Example principal</th>
              <th>Example interest</th>
              <th>Share that is interest</th>
              <th>Example balance after</th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_PAYMENTS.map((row) => (
              <tr key={row.id}>
                <td>{row.label}</td>
                <td>{formatCurrency(row.split.principal)}</td>
                <td>{formatCurrency(row.split.interest)}</td>
                <td>{formatShare(row.split.interestShare)}</td>
                <td>{formatCurrency(row.split.balance)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>
        A single payment is not the whole year. The calculator also totals each year. In year 5 the twelve payments send{' '}
        {formatCurrency(YEAR_5.totalPrincipal)} to principal and {formatCurrency(YEAR_5.totalInterest)} to interest, so
        interest is still {formatShare(YEAR_5.interestShare)} of that year. In year 10 they send{' '}
        {formatCurrency(YEAR_10.totalPrincipal)} to principal and {formatCurrency(YEAR_10.totalInterest)} to interest,
        and interest is {formatShare(YEAR_10.interestShare)} of the year. The balance at the end of year 5 is{' '}
        {formatCurrency(YEAR_5.endingBalance)}, the same balance payment {YEAR_5_PAYMENT.month} leaves. The balance at
        the end of year 10 is {formatCurrency(YEAR_10.endingBalance)}.
      </p>
      <Box sx={{ overflowX: 'auto' }}>
        <Box component="table">
          <thead>
            <tr>
              <th>Year in this example</th>
              <th>Example principal</th>
              <th>Example interest</th>
              <th>Share that is interest</th>
              <th>Example balance at year end</th>
            </tr>
          </thead>
          <tbody>
            {EXAMPLE_YEARS.map((year) => (
              <tr key={year.year}>
                <td>Year {year.year}</td>
                <td>{formatCurrency(year.totalPrincipal)}</td>
                <td>{formatCurrency(year.totalInterest)}</td>
                <td>{formatShare(year.interestShare)}</td>
                <td>{formatCurrency(year.endingBalance)}</td>
              </tr>
            ))}
          </tbody>
        </Box>
      </Box>
      <p>Every figure in both tables is an example from the assumptions above.</p>
      <p>
        Principal passes interest on payment {CROSSOVER_PAYMENT.month}, which is payment {CROSSOVER_PAYMENT.monthOfYear}{' '}
        of year {CROSSOVER_PAYMENT.year}. Payment {PAYMENT_BEFORE_CROSSOVER.month} still has more interest (
        {formatCurrency(PAYMENT_BEFORE_CROSSOVER.interest)}) than principal (
        {formatCurrency(PAYMENT_BEFORE_CROSSOVER.principal)}). Payment {CROSSOVER_PAYMENT.month} sends{' '}
        {formatCurrency(CROSSOVER_PAYMENT.principal)} to principal and {formatCurrency(CROSSOVER_PAYMENT.interest)} to
        interest.
        {INTEREST_IS_LARGER_BEFORE_CROSSOVER
          ? ' On every earlier payment in this example, interest is larger than principal.'
          : ''}
        {PRINCIPAL_STAYS_LARGER_AFTER_CROSSOVER
          ? ' On every later payment in this example, principal stays larger than interest.'
          : ''}{' '}
        That month is a fact about this schedule. A different rate or term moves it.
      </p>
      <p>
        The calculator reports {formatCurrency(EXAMPLE_TOTAL_INTEREST)} of interest over the{' '}
        {EXAMPLE_PAYMENT_COUNT} payments in this example, on a {formatCurrency(EXAMPLE_LOAN_AMOUNT)} loan. The{' '}
        <a href={guideSource('cfpbPaydown')}>CFPB</a> notes that interest does not reduce the balance, which is why the
        interest total can be larger than the amount borrowed even while the payment stays {formatCurrency(EXAMPLE_MONTHLY_PI)}.
        Taxes, insurance, a different rate, or extra principal would change that total. This page does not say you will
        pay this amount.
      </p>

      <h2>Check the payment against income and monthly debts</h2>
      <p>
        The schedule above is principal and interest only. The{' '}
        <a href={guideSource('cfpbPaymentParts')}>CFPB</a> says the total monthly payment usually also includes
        homeowners insurance, taxes, and mortgage insurance when the loan has it. Many people look only at principal and
        interest. This example checks the full housing figure before it treats the schedule as a payment the household
        can carry.
      </p>
      <ul>
        <li>
          Example income: {formatCurrency(EXAMPLE_ANNUAL_INCOME)} a year ({formatCurrency(EXAMPLE_MONTHLY_INCOME)} a
          month, before taxes). Example other debts: {formatCurrency(EXAMPLE_OTHER_DEBTS)} a month.
        </li>
        <li>
          Example principal and interest: {formatCurrency(EXAMPLE_MONTHLY_PI)}. That is {formatShare(EXAMPLE_PI_SHARE)} of
          the example gross income, before taxes and insurance.
        </li>
        <li>
          Example housing payment: {formatCurrency(EXAMPLE_MONTHLY_HOUSING)}. That is principal and interest, plus{' '}
          {formatCurrency(EXAMPLE_MONTHLY_TAX)} of tax and {formatCurrency(EXAMPLE_MONTHLY_INSURANCE)} of insurance.
        </li>
        <li>
          Housing share: {formatShare(EXAMPLE_HOUSING_SHARE)} of gross income. Housing plus the other debts:{' '}
          {formatShare(EXAMPLE_TOTAL_DEBT_SHARE)}.
        </li>
      </ul>
      <p>
        The <a href={guideSource('cfpbDti')}>CFPB defines debt-to-income</a> as monthly debt payments divided by gross
        monthly income. The <a href={guideSource('cfpbToolkit')}>CFPB home loan toolkit</a> describes a mortgage rule of
        thumb that the monthly housing payment stay at or below {HOUSING_SHARE_LINE}% of gross income. Lenders may use a
        higher or lower line once they see the rest of the file.{' '}
        <a href={guideSource('fannieDti')}>Fannie Mae</a> sets a {TOTAL_DEBT_SHARE_LINE}% maximum total debt-to-income
        ratio for manually underwritten loans. That maximum can go up to 45% when the credit score and reserve
        requirements in the Eligibility Matrix are met, and Desktop Underwriter allows up to 50%.
      </p>
      <p>
        {FITS_BUDGET ? (
          <>
            In this example, housing at {formatShare(EXAMPLE_HOUSING_SHARE)} and the total with other debts at{' '}
            {formatShare(EXAMPLE_TOTAL_DEBT_SHARE)} are both inside those planning lines. The schedule above is a payment
            this example household can carry. It is still an example. A share under a line is not a decision on a loan.
            Principal and interest alone, at {formatShare(EXAMPLE_PI_SHARE)}, would make the payment look further inside
            the housing line than the full {formatCurrency(EXAMPLE_MONTHLY_HOUSING)} figure is.
          </>
        ) : (
          <>
            In this example, at least one of those shares is over the planning line. This page does not treat the
            schedule as a payment to take, even though the interest story is the same. A share under a program maximum
            is not the same as a payment the household can carry, and it is not a decision on a loan.
          </>
        )}
      </p>
      <p>
        <Link href={EXAMPLE_DTI_HREF}>Open this household in the DTI calculator</Link> to change the income or the other
        debts. The mortgage line is principal and interest ({formatCurrency(EXAMPLE_MONTHLY_PI)}). Taxes and insurance
        are on their own lines, so the housing total matches the {formatCurrency(EXAMPLE_MONTHLY_HOUSING)} example. The
        other debt fields are set to zero except {formatCurrency(EXAMPLE_OTHER_DEBTS)} of other monthly debts, so the
        calculator&apos;s own starting debts do not get added on top.
      </p>

      <Alert severity="warning" sx={{ my: 3, borderRadius: '4px' }}>
        Planning lines are for education. They are not a promise that a payment will fit your budget, and they are not a
        decision on a loan. Change the loan amount, the rate you were quoted, taxes, insurance, income, and debts before
        you rely on this example.
      </Alert>

      <h2>Comparisons this page does not repeat</h2>
      <p>
        A 15-year term, a biweekly schedule, or an extra principal payment changes how fast the balance falls, and each
        one raises the amount you send. This page does not rank those choices, and it does not call a higher payment a
        better fit. A higher payment belongs in the plan only when it still fits the same income and the same monthly
        debts. The worked comparisons are already here:
      </p>
      <ul>
        <li>
          <Link href="/compare/15-vs-30-year">15-year and 30-year terms</Link>
        </li>
        <li>
          <Link href="/compare/biweekly-vs-extra-payments">Biweekly payments and extra principal</Link>
        </li>
        <li>
          <Link href="/guides/pay-extra-mortgage-or-invest">Paying extra on the mortgage or investing the cash</Link>
        </li>
        <li>
          <Link href="/learn/amortization">The amortization definition</Link>, without this budget check
        </li>
        <li>
          <Link href="/guides/how-much-should-i-put-down-on-a-house">How much to put down</Link>, if the housing share is
          the problem and the down payment is the lever you are comparing
        </li>
      </ul>
      <p>
        {FITS_BUDGET
          ? 'Because the example payment is inside the planning lines, the schedule is worth reading for this household. That does not make a larger payment a fit.'
          : 'Because the example payment misses a planning line, this page does not point the household at a larger payment either.'}{' '}
        What is included beyond principal and interest is covered in the{' '}
        <Link href="/guides/true-monthly-mortgage-payment">true monthly payment guide</Link>.
      </p>

      <h2>How to run your numbers</h2>
      <ol>
        <li>
          Open the <Link href={EXAMPLE_AMORTIZATION_HREF}>labeled amortization example</Link>, or start a fresh schedule
          in the <Link href="/calculators/amortization">amortization calculator</Link> with your loan amount.
        </li>
        <li>
          Replace {EXAMPLE_RATE}% with the rate on the written estimate you were given. The default is an illustration
          from the {EXAMPLE_RATE_AS_OF_LABEL}, not a rate you will be offered.
        </li>
        <li>
          Read payment 1, the year 5 and year 10 rows, and the first month principal is larger than interest. In this
          example that month is payment {CROSSOVER_PAYMENT.month}.
        </li>
        <li>
          Add your property tax, insurance, and other monthly debts. Use the{' '}
          <Link href={EXAMPLE_DTI_HREF}>labeled DTI example</Link> and replace the income and the debts. If the full
          housing payment is over the line you can live with, this schedule is not a payment to take.
        </li>
        <li>
          If you want a shorter term or an extra principal payment, check that higher amount against the same income and
          debts first. The <Link href="/compare/15-vs-30-year">term comparison</Link>, the{' '}
          <Link href="/compare/biweekly-vs-extra-payments">biweekly comparison</Link>, and the{' '}
          <Link href="/guides/pay-extra-mortgage-or-invest">extra-payment guide</Link> cover those choices.
        </li>
        <li>
          To see how interest fits into the whole monthly payment with taxes and insurance, use the{' '}
          <Link href="/calculators/mortgage-cost">mortgage calculator</Link>.
        </li>
      </ol>

      <h2>Sources</h2>
      <ul>
        {MORTGAGE_INTEREST_GUIDE_SOURCES.map((source) => (
          <li key={source.id}>
            <a href={source.href}>{source.label}</a>
          </li>
        ))}
        <li>
          <Link href={EXAMPLE_AMORTIZATION_HREF}>Dett amortization calculator</Link> (this example) and{' '}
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
        Last reviewed {MORTGAGE_INTEREST_GUIDE_REVIEWED_LABEL}. Educational estimates only. Dett.io is not a lender or
        broker.
      </Typography>

      <Box sx={{ mt: 4 }}>
        <ClozableBlurb placement="guide" calculatorSlug={SLUG} align="left" />
      </Box>
    </>
  );
}
